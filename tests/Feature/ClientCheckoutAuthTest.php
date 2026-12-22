<?php

namespace Tests\Feature;

use App\Models\ClientSubscription;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\PaymentSeeder;
use Database\Seeders\SubscriptionProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientCheckoutAuthTest extends TestCase
{
    use RefreshDatabase;

    protected SubscriptionProduct $product;

    protected PaymentMethod $paymentMethod;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            PaymentSeeder::class,
            SubscriptionProductSeeder::class,
        ]);

        $this->product = SubscriptionProduct::where('is_active', true)->firstOrFail();
        $this->paymentMethod = PaymentMethod::where('is_active', true)->firstOrFail();
    }

    public function test_guest_get_checkout_redirects_to_client_login_with_intended_url(): void
    {
        $checkoutUrl = route('client.billing.checkout', [
            'duration' => 12,
            'product' => $this->product->slug,
        ]);

        $response = $this->get($checkoutUrl);

        $response->assertRedirect('/client/login');
        $this->assertEquals($checkoutUrl, session('url.intended'));
    }

    public function test_guest_post_checkout_is_rejected_and_creates_no_records(): void
    {
        $payload = [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 12,
            'client_name' => 'PT Tamu Tanpa Login',
            'billing_email' => 'guest@example.com',
            'target_domain' => 'guest.example.com',
            'payment_method_id' => $this->paymentMethod->id,
            'auto_renew' => false,
        ];

        $webResponse = $this->post('/billing/checkout', $payload);
        $webResponse->assertRedirect('/client/login');

        $jsonResponse = $this->postJson('/billing/checkout', $payload);
        $jsonResponse->assertStatus(401);

        $this->assertSame(0, ClientSubscription::count());
        $this->assertSame(0, Transaction::count());
    }

    public function test_guest_is_returned_to_intended_checkout_after_login(): void
    {
        $user = User::factory()->create([
            'email' => 'member@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $checkoutUrl = route('client.billing.checkout', [
            'duration' => 12,
            'product' => $this->product->slug,
        ]);

        $this->get($checkoutUrl)->assertRedirect('/client/login');

        $loginResponse = $this->post('/client/login', [
            'email' => $user->email,
            'password' => 'secret1234',
        ]);

        $loginResponse->assertRedirect($checkoutUrl);

        $this->get($checkoutUrl)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Billing/Checkout')
                ->where('cart.items.0.product_slug', $this->product->slug)
                ->where('cart.items.0.duration_months', 12)
            );
    }

    public function test_authenticated_member_can_login_with_redirect_intent_and_complete_checkout(): void
    {
        $user = User::factory()->create([
            'email' => 'client@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $checkoutUrl = "/billing/checkout?product={$this->product->slug}&duration=6";

        $loginResponse = $this->post('/client/login', [
            'email' => $user->email,
            'password' => 'secret1234',
            'redirect' => $checkoutUrl,
        ]);

        $loginResponse->assertRedirect($checkoutUrl);

        $this->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 6,
            'qty' => 1,
        ])->assertRedirect();

        $storeResponse = $this->post('/billing/checkout', [
            'client_name' => 'PT Klien Terverifikasi',
            'billing_email' => $user->email,
            'target_domain' => 'app.klienterverify.id',
            'payment_method_id' => $this->paymentMethod->id,
            'auto_renew' => true,
        ]);

        $transaction = Transaction::firstOrFail();
        $subscription = ClientSubscription::firstOrFail();

        $storeResponse->assertRedirect(route('client.billing.status', [
            'invoice' => $transaction->transaction_number,
        ]));

        $this->assertSame($user->id, $subscription->user_id);
        $this->assertSame($user->id, $transaction->donor_id);
        $this->assertSame(6, $subscription->duration_months);
    }

    public function test_member_cannot_view_another_members_invoice_status(): void
    {
        $owner = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $otherUser = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $this->actingAs($owner)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $this->actingAs($owner)->post('/billing/checkout', [
            'client_name' => 'Owner Corp',
            'billing_email' => $owner->email,
            'target_domain' => 'owner.example.id',
            'payment_method_id' => $this->paymentMethod->id,
        ])->assertRedirect();

        $transaction = Transaction::firstOrFail();

        $this->actingAs($otherUser)
            ->get("/billing/status/{$transaction->transaction_number}")
            ->assertStatus(403);
    }
}
