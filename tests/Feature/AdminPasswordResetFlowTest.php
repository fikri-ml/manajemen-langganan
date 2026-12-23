<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\Administrator\Notifications\AdminResetPasswordNotification;
use Tests\TestCase;

class AdminPasswordResetFlowTest extends TestCase
{
    use DatabaseTransactions;

    protected function createAdminUser(string $password = 'adminold123'): User
    {
        $role = Role::query()->where('is_superadmin', true)->first();
        if (! $role) {
            $role = Role::query()->create([
                'name' => 'Test Superadmin ' . Str::random(6),
                'description' => 'Test superadmin role',
                'is_superadmin' => true,
            ]);
        }

        $admin = User::query()->create([
            'name' => 'Admin Test',
            'email' => 'admin-reset-' . Str::random(8) . '@subsengine.id',
            'password' => Hash::make($password),
            'role' => 'Superadmin',
            'status' => 'Active',
        ]);

        $admin->roles()->syncWithoutDetaching([$role->id]);

        return $admin;
    }

    public function test_admin_forgot_and_reset_password_pages_render(): void
    {
        $this->get('/dns-admin/forgot-password')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Admin/Auth/ForgotPassword'));

        $this->get('/dns-admin/reset-password/sample-token?email=admin@subsengine.id')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Auth/ResetPassword')
                ->where('token', 'sample-token')
                ->where('email', 'admin@subsengine.id')
            );
    }

    public function test_forgot_password_dispatches_notification_for_active_admin_and_is_non_enumerating_for_non_admins(): void
    {
        Notification::fake();

        $admin = $this->createAdminUser();
        $member = User::query()->create([
            'name' => 'Regular Member',
            'email' => 'member-' . Str::random(8) . '@example.test',
            'password' => Hash::make('memberpass123'),
            'role' => 'Member',
            'status' => 'Active',
        ]);
        $unknownEmail = 'unknown-' . Str::random(8) . '@subsengine.id';

        $expectedMessage = 'Jika email terdaftar sebagai akun administrator aktif, tautan reset password telah dikirim.';

        // Active admin receives notification and gets token in admin_password_reset_tokens only
        $this->from('/dns-admin/forgot-password')
            ->post('/dns-admin/forgot-password', ['email' => $admin->email])
            ->assertRedirect('/dns-admin/forgot-password')
            ->assertSessionHas('success', $expectedMessage);

        Notification::assertSentTo($admin, AdminResetPasswordNotification::class);
        $this->assertDatabaseHas('admin_password_reset_tokens', ['email' => $admin->email]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $admin->email]);

        // Non-admin member gets same generic message, NO notification, NO token
        $this->from('/dns-admin/forgot-password')
            ->post('/dns-admin/forgot-password', ['email' => $member->email])
            ->assertRedirect('/dns-admin/forgot-password')
            ->assertSessionHas('success', $expectedMessage);

        Notification::assertNotSentTo($member, AdminResetPasswordNotification::class);
        $this->assertDatabaseMissing('admin_password_reset_tokens', ['email' => $member->email]);

        // Unknown email gets same generic message
        $this->from('/dns-admin/forgot-password')
            ->post('/dns-admin/forgot-password', ['email' => $unknownEmail])
            ->assertRedirect('/dns-admin/forgot-password')
            ->assertSessionHas('success', $expectedMessage);
    }

    public function test_client_password_reset_token_cannot_reset_admin_password(): void
    {
        $admin = $this->createAdminUser('adminold123');
        $clientToken = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $admin->email],
            [
                'token' => Hash::make($clientToken),
                'created_at' => now(),
            ]
        );

        $response = $this->from('/dns-admin/reset-password/' . $clientToken)
            ->post('/dns-admin/reset-password', [
                'token' => $clientToken,
                'email' => $admin->email,
                'password' => 'adminnew123',
                'password_confirmation' => 'adminnew123',
            ]);

        $response->assertSessionHasErrors('email');
        $this->assertTrue(Hash::check('adminold123', $admin->fresh()->password));
    }

    public function test_admin_reset_password_flow_updates_password_and_preserves_active_client_session(): void
    {
        Notification::fake();

        $admin = $this->createAdminUser('adminold123');
        $client = User::query()->create([
            'name' => 'Active Client',
            'email' => 'client-active-' . Str::random(8) . '@example.test',
            'password' => Hash::make('clientpass123'),
            'role' => 'Member',
            'status' => 'Active',
        ]);

        // Active client session in the same browser
        $this->actingAs($client, 'web');

        $token = Password::broker('admins')->createToken($admin);

        $resetResponse = $this->post('/dns-admin/reset-password', [
            'token' => $token,
            'email' => $admin->email,
            'password' => 'adminnew123',
            'password_confirmation' => 'adminnew123',
        ]);

        $resetResponse->assertRedirect(route('login'));
        $resetResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('admin_password_reset_tokens', ['email' => $admin->email]);

        // Token is single-use: reusing must fail
        $this->post('/dns-admin/reset-password', [
            'token' => $token,
            'email' => $admin->email,
            'password' => 'adminanother123',
            'password_confirmation' => 'adminanother123',
        ])->assertSessionHasErrors('email');

        // Admin can login with new password, while client session stays authenticated
        $loginResponse = $this->post('/dns-admin/login', [
            'email' => $admin->email,
            'password' => 'adminnew123',
        ]);

        $loginResponse->assertRedirect(route('admin.dashboard'));
        $this->assertAuthenticatedAs($admin->fresh(), 'admin');
        $this->assertAuthenticatedAs($client, 'web');
    }
}
