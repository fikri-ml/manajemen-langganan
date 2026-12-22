<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Modules\Administrator\Database\Seeders\AdminUserSeeder;
use Tests\TestCase;

class AdminUserUpdatePasswordTest extends TestCase
{
    use RefreshDatabase;

    protected User $superadmin;

    protected User $targetUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            RbacSeeder::class,
            AdminUserSeeder::class,
        ]);

        $this->superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();
        $this->targetUser = User::where('email', 'admin@subsengine.id')->firstOrFail();
    }

    public function test_updating_user_with_blank_password_keeps_existing_password_hash(): void
    {
        $originalHash = $this->targetUser->password;

        $response = $this->actingAs($this->superadmin, 'admin')
            ->put("/dns-admin/users/{$this->targetUser->id}", [
                'id' => $this->targetUser->id,
                'name' => 'Admin Updated Name',
                'email' => $this->targetUser->email,
                'password' => '',
                'role' => 'Admin',
                'phone' => '+6281987654321',
                'status' => 'Active',
            ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $fresh = $this->targetUser->fresh();
        $this->assertSame('Admin Updated Name', $fresh->name);
        $this->assertSame($originalHash, $fresh->password);
        $this->assertTrue(Hash::check('password', $fresh->password));
    }

    public function test_updating_user_with_new_password_hashes_and_updates_password(): void
    {
        $response = $this->actingAs($this->superadmin, 'admin')
            ->put("/dns-admin/users/{$this->targetUser->id}", [
                'id' => $this->targetUser->id,
                'name' => $this->targetUser->name,
                'email' => $this->targetUser->email,
                'password' => 'NewSecurePass123',
                'role' => 'Admin',
                'phone' => $this->targetUser->phone,
                'status' => 'Active',
            ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $fresh = $this->targetUser->fresh();
        $this->assertTrue(Hash::check('NewSecurePass123', $fresh->password));
    }

    public function test_updating_user_with_short_password_fails_validation_without_overwriting(): void
    {
        $originalHash = $this->targetUser->password;

        $response = $this->actingAs($this->superadmin, 'admin')
            ->put("/dns-admin/users/{$this->targetUser->id}", [
                'id' => $this->targetUser->id,
                'name' => $this->targetUser->name,
                'email' => $this->targetUser->email,
                'password' => 'short',
                'role' => 'Admin',
                'phone' => $this->targetUser->phone,
                'status' => 'Active',
            ]);

        $response->assertSessionHasErrors('password');
        $this->assertSame($originalHash, $this->targetUser->fresh()->password);
    }
}
