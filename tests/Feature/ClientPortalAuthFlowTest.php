<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientPortalAuthFlowTest extends TestCase
{
    use DatabaseTransactions;

    public function test_client_can_login_with_email(): void
    {
        $email = 'member-' . Str::random(8) . '@example.test';
        $user = User::query()->create([
            'name' => 'Member Email',
            'email' => $email,
            'phone' => '0852' . random_int(10000000, 99999999),
            'password' => Hash::make('secret1234'),
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $response = $this->post('/client/login', [
            'login' => $email,
            'password' => 'secret1234',
        ]);

        $response->assertRedirect('/billing/portal');
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertGuest('admin');
    }

    public function test_client_can_login_with_phone_in_multiple_formats(): void
    {
        $suffix = (string) random_int(10000000, 99999999);
        $user = User::query()->create([
            'name' => 'Member Phone',
            'email' => 'phone-' . Str::random(8) . '@example.test',
            'phone' => '0852' . $suffix,
            'password' => Hash::make('secret1234'),
            'role' => 'Member',
            'status' => 'Active',
        ]);

        foreach (['0852' . $suffix, '62852' . $suffix, '+62 852-' . substr($suffix, 0, 4) . '-' . substr($suffix, 4)] as $format) {
            auth('web')->logout();

            $response = $this->post('/client/login', [
                'login' => $format,
                'password' => 'secret1234',
            ]);

            $response->assertRedirect('/billing/portal');
            $this->assertAuthenticatedAs($user, 'web');
        }
    }

    public function test_demo_login_is_completely_removed(): void
    {
        $this->get('/client/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Auth/Login')
                ->where('canRegister', true)
                ->missing('canDemoLogin')
            );

        $response = $this->post('/client/demo-login');
        $this->assertTrue(in_array($response->getStatusCode(), [404, 405], true));
    }

    public function test_forgot_password_returns_generic_non_enumerating_response(): void
    {
        $existingEmail = 'reset-' . Str::random(8) . '@example.test';
        User::query()->create([
            'name' => 'Reset User',
            'email' => $existingEmail,
            'phone' => '0853' . random_int(10000000, 99999999),
            'password' => Hash::make('oldpass123'),
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $missingEmail = 'missing-' . Str::random(8) . '@example.test';

        $resExisting = $this->post('/client/forgot-password', [
            'login' => $existingEmail,
            'channel' => 'email',
        ]);
        $resExisting->assertRedirect(route('client.password.reset', ['login' => $existingEmail]));
        $resExisting->assertSessionHas('success', 'Jika akun ditemukan, kode verifikasi reset password telah dikirim.');

        $resMissing = $this->post('/client/forgot-password', [
            'login' => $missingEmail,
            'channel' => 'email',
        ]);
        $resMissing->assertRedirect(route('client.password.reset', ['login' => $missingEmail]));
        $resMissing->assertSessionHas('success', 'Jika akun ditemukan, kode verifikasi reset password telah dikirim.');
    }

    public function test_reset_password_flow_updates_password_single_use_and_preserves_admin_session(): void
    {
        $admin = User::query()->create([
            'name' => 'Admin Guard User',
            'email' => 'admin-' . Str::random(8) . '@example.test',
            'password' => Hash::make('adminpass123'),
            'role' => 'Superadmin',
            'status' => 'Active',
        ]);

        $memberEmail = 'member-reset-' . Str::random(8) . '@example.test';
        $member = User::query()->create([
            'name' => 'Member Reset',
            'email' => $memberEmail,
            'phone' => '0857' . random_int(10000000, 99999999),
            'password' => Hash::make('oldpassword123'),
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $this->actingAs($admin, 'admin');

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $memberEmail],
            [
                'token' => Hash::make('654321'),
                'created_at' => now(),
            ]
        );

        $resetResponse = $this->post('/client/reset-password', [
            'login' => $memberEmail,
            'code' => '654321',
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ]);

        $resetResponse->assertRedirect(route('client.login'));
        $resetResponse->assertSessionHas('success');

        // Token must be deleted after single use
        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => $memberEmail,
        ]);

        // Reusing the same code must fail
        $reuseResponse = $this->post('/client/reset-password', [
            'login' => $memberEmail,
            'code' => '654321',
            'password' => 'anotherpass123',
            'password_confirmation' => 'anotherpass123',
        ]);
        $reuseResponse->assertSessionHasErrors('code');

        // Login with new password succeeds while admin session stays intact
        $loginResponse = $this->post('/client/login', [
            'login' => $memberEmail,
            'password' => 'newpassword123',
        ]);

        $loginResponse->assertRedirect('/billing/portal');
        $this->assertAuthenticatedAs($member->fresh(), 'web');
        $this->assertAuthenticatedAs($admin, 'admin');
    }
}
