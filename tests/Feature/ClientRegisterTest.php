<?php

namespace Tests\Feature;

use App\Models\Affiliate;
use App\Models\RegistrationOtp;
use App\Models\SubscriptionProduct;
use App\Models\User;
use Database\Seeders\PaymentSeeder;
use Database\Seeders\RbacSeeder;
use Database\Seeders\SubscriptionProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\Administrator\Database\Seeders\AdminUserSeeder;
use Tests\TestCase;

class ClientRegisterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            RbacSeeder::class,
            AdminUserSeeder::class,
            PaymentSeeder::class,
            SubscriptionProductSeeder::class,
        ]);
    }

    public function test_client_login_exposes_can_register_and_register_page_renders(): void
    {
        $this->get('/client/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Auth/Login')
                ->where('canRegister', true)
            );

        $this->get('/client/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Auth/Register')
            );
    }

    public function test_otp_registration_activates_member_merges_cart_creates_affiliate_and_respects_guard_isolation(): void
    {
        Mail::fake();

        // Add guest cart item first
        $product = SubscriptionProduct::where('is_active', true)->firstOrFail();
        $cartRes = $this->post('/cart/items', [
            'subscription_product_id' => $product->id,
            'duration_months' => 3,
            'qty' => 1,
        ])->assertRedirect();

        $cookieName = config('session.cookie');
        $cookieVal = $cartRes->getCookie($cookieName, false)?->getValue();

        // Step 1: request OTP requires valid phone & email
        $this->withUnencryptedCookie($cookieName, $cookieVal)
            ->postJson('/client/register/request-otp', [
                'name' => 'PT Klien Baru',
                'email' => 'klien.baru@subsengine.test',
                'phone' => '',
                'password' => 'secret1234',
                'password_confirmation' => 'secret1234',
                'channel' => 'email',
            ])->assertStatus(422)->assertJsonValidationErrors(['phone']);

        $otpResponse = $this->withUnencryptedCookie($cookieName, $cookieVal)
            ->postJson('/client/register/request-otp', [
                'name' => 'PT Klien Baru',
                'email' => 'klien.baru@subsengine.test',
                'phone' => '+6281234500999',
                'password' => 'secret1234',
                'password_confirmation' => 'secret1234',
                'channel' => 'email',
                'redirect' => '/billing/checkout',
            ])->assertOk();

        $otpId = $otpResponse->json('otp_id');
        $debugOtp = $otpResponse->json('debug_otp');

        $this->assertNotEmpty($otpId);
        $this->assertSame(6, strlen((string) $debugOtp));
        $this->assertSame(0, User::where('email', 'klien.baru@subsengine.test')->count());

        // Cooldown prevents immediate resend
        $this->postJson('/client/register/resend-otp', [
            'otp_id' => $otpId,
        ])->assertStatus(422)->assertJsonValidationErrors(['otp_code']);

        // Wrong OTP code increments attempts and rejects
        $this->post('/client/register/verify-otp', [
            'otp_id' => $otpId,
            'otp_code' => '000000',
        ])->assertSessionHasErrors('otp_code');
        $this->assertSame(1, RegistrationOtp::findOrFail($otpId)->attempts);

        // Step 2: valid OTP creates user, logs in web guard only, merges cart, creates affiliate
        $verifyResponse = $this->withUnencryptedCookie($cookieName, $cookieVal)
            ->post('/client/register/verify-otp', [
                'otp_id' => $otpId,
                'otp_code' => $debugOtp,
            ]);

        $verifyResponse->assertRedirect('/billing/checkout');

        $user = User::where('email', 'klien.baru@subsengine.test')->firstOrFail();
        $this->assertSame('Member', $user->role);
        $this->assertSame('+6281234500999', $user->phone);
        $this->assertNotNull($user->email_verified_at);
        $this->assertTrue(Hash::check('secret1234', $user->password));

        $this->assertTrue(Auth::guard('web')->check());
        $this->assertFalse(Auth::guard('admin')->check());

        $affiliate = Affiliate::where('user_id', $user->id)->first();
        $this->assertNotNull($affiliate);
        $this->assertStringStartsWith('AFF-', $affiliate->referral_code);

        $mergedCart = $this->actingAs($user, 'web')->getJson('/cart')->assertOk()->json('cart');
        $this->assertSame(1, $mergedCart['items_count']);
    }

    public function test_expired_otp_is_rejected_and_direct_register_cannot_bypass_otp(): void
    {
        $this->post('/client/register', [
            'name' => 'Bypass User',
            'email' => 'bypass@subsengine.test',
            'phone' => '+6281234567890',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
        ])->assertSessionHasErrors('otp_code');

        $otpRes = $this->postJson('/client/register/request-otp', [
            'name' => 'Expired User',
            'email' => 'expired@subsengine.test',
            'phone' => '+6281234567891',
            'password' => 'secret1234',
            'password_confirmation' => 'secret1234',
            'channel' => 'whatsapp',
        ])->assertOk();

        $otpId = $otpRes->json('otp_id');
        $debugOtp = $otpRes->json('debug_otp');

        RegistrationOtp::where('id', $otpId)->update([
            'expires_at' => now()->subMinute(),
        ]);

        $this->post('/client/register/verify-otp', [
            'otp_id' => $otpId,
            'otp_code' => $debugOtp,
        ])->assertSessionHasErrors('otp_code');

        $this->assertSame(0, User::where('email', 'expired@subsengine.test')->count());
    }

    public function test_logged_in_admin_can_open_client_register_without_guard_conflict(): void
    {
        $admin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();

        $this->actingAs($admin, 'admin')
            ->get('/client/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Auth/Register')
            );
    }
}
