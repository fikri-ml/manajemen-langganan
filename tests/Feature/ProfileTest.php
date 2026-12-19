<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RbacSeeder::class);
        Storage::fake('public');
    }

    /**
     * Test profile overview page is accessible for logged-in user.
     */
    public function test_profile_page_can_be_rendered(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get('/dns-admin/profile');

        $response->assertStatus(200);
    }

    /**
     * Test profile information can be updated via MVCRS.
     */
    public function test_profile_information_can_be_updated(): void
    {
        $user = User::factory()->create([
            'name' => 'Original Name',
            'email' => 'original@example.com',
            'phone' => '081234567890',
        ]);

        $response = $this->actingAs($user)->put('/dns-admin/profile', [
            'name' => 'Updated Name',
            'email' => 'updated@example.com',
            'phone' => '089876543210',
        ]);

        $response->assertSessionHas('success');
        $user->refresh();

        $this->assertSame('Updated Name', $user->name);
        $this->assertSame('updated@example.com', $user->email);
        $this->assertSame('089876543210', $user->phone);
    }

    /**
     * Test profile avatar can be updated and saved.
     */
    public function test_profile_avatar_can_be_uploaded(): void
    {
        $user = User::factory()->create();

        $file = UploadedFile::fake()->image('avatar.jpg', 300, 300);

        $response = $this->actingAs($user)->put('/dns-admin/profile', [
            'name' => 'User With Avatar',
            'email' => $user->email,
            'avatar' => $file,
        ]);

        $response->assertSessionHas('success');
        $user->refresh();

        $this->assertNotNull($user->avatar);
    }

    /**
     * Test user password can be updated via MVCRS.
     */
    public function test_password_can_be_updated(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('old-password'),
        ]);

        $response = $this->actingAs($user)->put('/dns-admin/profile/password', [
            'current_password' => 'old-password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response->assertSessionHas('success');
        $user->refresh();

        $this->assertTrue(Hash::check('new-password-123', $user->password));
    }

    /**
     * Test password update fails with incorrect current password.
     */
    public function test_password_cannot_be_updated_with_wrong_current_password(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('correct-password'),
        ]);

        $response = $this->actingAs($user)->put('/dns-admin/profile/password', [
            'current_password' => 'wrong-password',
            'password' => 'new-password-123',
            'password_confirmation' => 'new-password-123',
        ]);

        $response->assertRedirect('/dns-admin/profile?tab=security');
        $response->assertSessionHasErrors('current_password');
        $user->refresh();

        $this->assertTrue(Hash::check('correct-password', $user->password));
    }
}
