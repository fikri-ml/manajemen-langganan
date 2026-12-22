<?php

namespace Tests\Feature;

use App\Models\CartItem;
use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Database\Seeders\PaymentSeeder;
use Database\Seeders\SubscriptionProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientCartCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected SubscriptionProduct $productA;

    protected SubscriptionProduct $productB;

    protected PaymentMethod $paymentMethod;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            PaymentSeeder::class,
            SubscriptionProductSeeder::class,
        ]);

        $products = SubscriptionProduct::where('is_active', true)->orderBy('created_at')->take(2)->get();
        $this->productA = $products[0];
        $this->productB = $products[1];
        $this->paymentMethod = PaymentMethod::where('is_active', true)
            ->where('fee_bearer', '!=', 'DONOR')
            ->first() ?? PaymentMethod::where('is_active', true)->firstOrFail();
    }

    public function test_guest_cart_merges_into_member_cart_after_login(): void
    {
        $user = User::factory()->create([
            'email' => 'buyer@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $res1 = $this->post('/cart/items', [
            'subscription_product_id' => $this->productA->id,
            'duration_months' => 1,
            'qty' => 2,
        ])->assertRedirect();

        $sessionCookieName = config('session.cookie');
        $sessionCookieValue = $res1->getCookie($sessionCookieName)?->getValue();

        $this->withCookie($sessionCookieName, $sessionCookieValue)
            ->post('/cart/items', [
                'subscription_product_id' => $this->productB->id,
                'duration_months' => 12,
                'qty' => 1,
            ])->assertRedirect();

        $this->withCookie($sessionCookieName, $sessionCookieValue)
            ->post('/client/login', [
                'email' => $user->email,
                'password' => 'secret1234',
            ])->assertRedirect(route('client.billing.portal'));

        $cartResponse = $this->actingAs($user)->getJson('/cart')->assertOk();
        $cart = $cartResponse->json('cart');

        $this->assertSame(2, $cart['items_count']);
        $this->assertSame(3, $cart['total_qty']);

        $expectedSubtotal =
            ((float) $this->productA->price_1_month + (float) $this->productA->setup_fee) * 2
            + ((float) $this->productB->price_12_months + (float) $this->productB->setup_fee) * 1;

        $this->assertEqualsWithDelta($expectedSubtotal, (float) $cart['subtotal_amount'], 0.01);
    }

    public function test_member_can_update_qty_duration_and_remove_cart_item(): void
    {
        $user = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $resA = $this->actingAs($user)->postJson('/cart/items', [
            'subscription_product_id' => $this->productA->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertCreated();

        $resB = $this->actingAs($user)->postJson('/cart/items', [
            'subscription_product_id' => $this->productB->id,
            'duration_months' => 3,
            'qty' => 1,
        ])->assertCreated();

        $itemAId = $resA->json('item_id');
        $itemBId = $resB->json('item_id');

        $updateRes = $this->actingAs($user)->patchJson("/cart/items/{$itemAId}", [
            'qty' => 3,
            'duration_months' => 12,
        ])->assertOk();

        $expectedA = ((float) $this->productA->price_12_months + (float) $this->productA->setup_fee) * 3;
        $expectedB = ((float) $this->productB->price_3_months + (float) $this->productB->setup_fee) * 1;

        $this->assertEqualsWithDelta($expectedA + $expectedB, (float) $updateRes->json('cart.subtotal_amount'), 0.01);

        $deleteRes = $this->actingAs($user)->deleteJson("/cart/items/{$itemBId}")->assertOk();
        $this->assertSame(1, $deleteRes->json('cart.items_count'));
        $this->assertEqualsWithDelta($expectedA, (float) $deleteRes->json('cart.subtotal_amount'), 0.01);
    }

    public function test_checkout_uses_authoritative_db_cart_items_and_clears_cart_on_success(): void
    {
        $user = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $this->actingAs($user)->postJson('/cart/items', [
            'subscription_product_id' => $this->productA->id,
            'duration_months' => 1,
            'qty' => 2,
        ])->assertCreated();

        $this->actingAs($user)->postJson('/cart/items', [
            'subscription_product_id' => $this->productB->id,
            'duration_months' => 6,
            'qty' => 1,
        ])->assertCreated();

        // Attempt to spoof total_amount/amount from frontend; server must ignore it
        $response = $this->actingAs($user)->post('/billing/checkout', [
            'client_name' => 'PT Multi Item Sukses',
            'billing_email' => $user->email,
            'target_domain' => 'multi.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'auto_renew' => true,
            'amount' => 1,
            'total_amount' => 1,
        ]);

        $transaction = Transaction::with('items')->firstOrFail();
        $response->assertRedirect(route('client.billing.status', [
            'invoice' => $transaction->transaction_number,
        ]));

        $expectedBase =
            ((float) $this->productA->price_1_month + (float) $this->productA->setup_fee) * 2
            + ((float) $this->productB->price_6_months + (float) $this->productB->setup_fee) * 1;

        $expectedFee = 0.0;
        if ($this->paymentMethod->fee_bearer === 'DONOR') {
            $expectedFee = (float) $this->paymentMethod->fee_flat
                + round($expectedBase * ((float) $this->paymentMethod->fee_percent / 100), 2);
        }

        $this->assertEqualsWithDelta($expectedBase, (float) $transaction->amount, 0.01);
        $this->assertEqualsWithDelta($expectedBase + $expectedFee, (float) $transaction->total_amount, 0.01);
        $this->assertSame(2, $transaction->items->count());
        $this->assertSame(2, TransactionItem::count());
        $this->assertSame(2, ClientSubscription::count());

        // Cart must be emptied after successful checkout
        $this->assertSame(0, CartItem::count());

        // Simulating paid must activate all subscriptions & issue a license for each
        $this->actingAs($user)
            ->post("/billing/status/{$transaction->transaction_number}/simulate-paid")
            ->assertRedirect();

        $this->assertSame(2, ClientSubscription::where('status', ClientSubscription::STATUS_ACTIVE)->count());
        $this->assertSame(2, ClientLicense::where('status', ClientLicense::STATUS_ACTIVE)->count());
    }

    public function test_checkout_with_empty_cart_fails_validation(): void
    {
        $user = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $response = $this->actingAs($user)->post('/billing/checkout', [
            'client_name' => 'PT Kosong',
            'billing_email' => $user->email,
            'target_domain' => 'kosong.example.id',
            'payment_method_id' => $this->paymentMethod->id,
        ]);

        $response->assertSessionHasErrors('cart');
        $this->assertSame(0, Transaction::count());
        $this->assertSame(0, ClientSubscription::count());
    }
}
