<?php

namespace Tests\Feature;

use App\Models\Affiliate;
use App\Models\AffiliateCommission;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use Database\Seeders\PaymentSeeder;
use Database\Seeders\SubscriptionProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ClientAffiliateTest extends TestCase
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
        $this->paymentMethod = PaymentMethod::where('is_active', true)
            ->where('payment_provider_id', '!=', 'CASH_OFFLINE')
            ->first() ?? PaymentMethod::where('is_active', true)->firstOrFail();
    }

    public function test_guest_cannot_access_affiliate_endpoints(): void
    {
        $this->get('/billing/affiliate')->assertRedirect('/client/login');
        $this->getJson('/billing/affiliate')->assertStatus(401);
        $this->post('/billing/affiliate/generate')->assertRedirect('/client/login');
        $this->postJson('/billing/affiliate/generate')->assertStatus(401);
    }

    public function test_registered_member_gets_auto_generated_affiliate_link_on_portal(): void
    {
        $member = User::factory()->create([
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $response = $this->actingAs($member)->get('/billing/portal');

        $affiliate = Affiliate::where('user_id', $member->id)->first();
        $this->assertNotNull($affiliate);
        $this->assertStringStartsWith('AFF-', $affiliate->referral_code);

        $response->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Client/Billing/Portal')
            ->where('affiliate.referral_code', $affiliate->referral_code)
            ->where('affiliate.referral_link', url('/?ref=' . $affiliate->referral_code))
            ->where('affiliate.is_active', true)
            ->where('affiliate.clicks_count', 0)
        );
    }

    public function test_referral_link_captures_code_in_session_prefills_checkout_and_records_commission(): void
    {
        $referrer = User::factory()->create([
            'role' => 'Member',
            'status' => 'Active',
        ]);
        $affiliate = Affiliate::create([
            'user_id' => $referrer->id,
            'referral_code' => 'AFF-VALID1',
            'is_active' => true,
            'clicks_count' => 0,
        ]);

        // Guest clicks referral link
        $catalogResponse = $this->get('/?ref=aff-valid1')->assertOk();
        $catalogResponse->assertSessionHas('affiliate_ref', 'AFF-VALID1');
        $this->assertSame(1, $affiliate->fresh()->clicks_count);

        // Buyer logs in and opens checkout -> referral code prefilled
        $buyer = User::factory()->create([
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $this->actingAs($buyer)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $this->actingAs($buyer)
            ->withSession(['affiliate_ref' => 'AFF-VALID1'])
            ->get('/billing/checkout')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Billing/Checkout')
                ->where('affiliateRef', 'AFF-VALID1')
            );

        // Submit checkout with referral_code -> Transaction & pending commission saved
        $this->actingAs($buyer)->post('/billing/checkout', [
            'client_name' => 'PT Pembeli Referral',
            'billing_email' => $buyer->email,
            'target_domain' => 'referral.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'aff-valid1',
        ])->assertRedirect();

        $transaction = Transaction::firstOrFail();
        $this->assertSame($affiliate->id, $transaction->affiliate_id);
        $this->assertSame('AFF-VALID1', $transaction->referral_code_used);

        $commission = AffiliateCommission::where('transaction_id', $transaction->id)->first();
        $this->assertNotNull($commission);
        $this->assertSame('pending', $commission->status);
        $this->assertEqualsWithDelta((float) $transaction->amount * 0.10, (float) $commission->commission_amount, 0.01);

        // Paying the invoice approves the affiliate commission
        $this->actingAs($buyer)
            ->post("/billing/status/{$transaction->transaction_number}/simulate-paid")
            ->assertRedirect();

        $this->assertSame('approved', $commission->fresh()->status);
    }

    public function test_short_referral_link_redirects_and_tracks_click(): void
    {
        $referrer = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $affiliate = Affiliate::create([
            'user_id' => $referrer->id,
            'referral_code' => 'AFF-SHORT9',
            'is_active' => true,
            'clicks_count' => 0,
        ]);

        $response = $this->get('/r/AFF-SHORT9');
        $response->assertRedirect('/');
        $response->assertSessionHas('affiliate_ref', 'AFF-SHORT9');
        $this->assertSame(1, $affiliate->fresh()->clicks_count);
    }

    public function test_checkout_rejects_invalid_or_inactive_referral_code(): void
    {
        $inactiveOwner = User::factory()->create([
            'role' => 'Member',
            'status' => 'Suspended',
        ]);
        Affiliate::create([
            'user_id' => $inactiveOwner->id,
            'referral_code' => 'AFF-INACTV',
            'is_active' => true,
        ]);

        $buyer = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $this->actingAs($buyer)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $this->actingAs($buyer)->post('/billing/checkout', [
            'client_name' => 'PT Invalid Ref',
            'billing_email' => $buyer->email,
            'target_domain' => 'invalidref.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'AFF-TIDAKADA',
        ])->assertSessionHasErrors('referral_code');

        $this->actingAs($buyer)->post('/billing/checkout', [
            'client_name' => 'PT Inactive Ref',
            'billing_email' => $buyer->email,
            'target_domain' => 'inactiveref.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'AFF-INACTV',
        ])->assertSessionHasErrors('referral_code');

        $this->assertSame(0, Transaction::count());
    }

    public function test_logged_in_user_opening_own_referral_link_is_ignored_and_not_prefilled(): void
    {
        $userA = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $affiliateA = Affiliate::create([
            'user_id' => $userA->id,
            'referral_code' => 'AFF-SELF01',
            'is_active' => true,
            'clicks_count' => 0,
        ]);

        $this->actingAs($userA)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $catalogRes = $this->actingAs($userA)->get('/?ref=AFF-SELF01')->assertOk();
        $catalogRes->assertSessionMissing('affiliate_ref');
        $this->assertSame(0, $affiliateA->fresh()->clicks_count);

        $this->actingAs($userA)
            ->withSession(['affiliate_ref' => 'AFF-SELF01'])
            ->get('/billing/checkout')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Billing/Checkout')
                ->where('affiliateRef', '')
                ->where('ownReferralCode', 'AFF-SELF01')
                ->where('selfReferralNotice', 'Anda tidak dapat menggunakan link affiliate milik sendiri.')
            );
    }

    public function test_user_cannot_checkout_using_own_or_duplicate_phone_affiliate_code(): void
    {
        $userA = User::factory()->create([
            'role' => 'Member',
            'status' => 'Active',
            'phone' => '+62812-3456-7890',
        ]);
        Affiliate::create([
            'user_id' => $userA->id,
            'referral_code' => 'AFF-USERA1',
            'is_active' => true,
        ]);

        $this->actingAs($userA)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        // Web POST self-referral -> rejected
        $this->actingAs($userA)->post('/billing/checkout', [
            'client_name' => 'User A Self',
            'billing_email' => $userA->email,
            'target_domain' => 'self-a.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'AFF-USERA1',
        ])->assertSessionHasErrors([
            'referral_code' => 'Anda tidak dapat menggunakan link affiliate milik sendiri.',
        ]);

        // JSON/API POST self-referral -> 422
        $this->actingAs($userA)->postJson('/billing/checkout', [
            'client_name' => 'User A API',
            'billing_email' => $userA->email,
            'target_domain' => 'self-api.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'aff-usera1',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['referral_code']);

        // Duplicate account with matching phone number -> rejected
        $userADuplicatePhone = User::factory()->create([
            'role' => 'Member',
            'status' => 'Active',
            'phone' => '6281234567890',
        ]);
        $this->actingAs($userADuplicatePhone)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $this->actingAs($userADuplicatePhone)->postJson('/billing/checkout', [
            'client_name' => 'User A Dup Phone',
            'billing_email' => $userADuplicatePhone->email,
            'target_domain' => 'dupphone.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'AFF-USERA1',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['referral_code']);

        $this->assertSame(0, Transaction::count());
        $this->assertSame(0, AffiliateCommission::count());
    }

    public function test_user_a_can_checkout_using_user_b_affiliate_code(): void
    {
        $userA = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $userB = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $affiliateB = Affiliate::create([
            'user_id' => $userB->id,
            'referral_code' => 'AFF-USERB2',
            'is_active' => true,
        ]);

        $this->actingAs($userA)->post('/cart/items', [
            'subscription_product_id' => $this->product->id,
            'duration_months' => 1,
            'qty' => 1,
        ])->assertRedirect();

        $this->actingAs($userA)->post('/billing/checkout', [
            'client_name' => 'User A via User B',
            'billing_email' => $userA->email,
            'target_domain' => 'crossref.example.id',
            'payment_method_id' => $this->paymentMethod->id,
            'referral_code' => 'AFF-USERB2',
        ])->assertRedirect();

        $transaction = Transaction::firstOrFail();
        $this->assertSame($affiliateB->id, $transaction->affiliate_id);
        $this->assertSame('AFF-USERB2', $transaction->referral_code_used);
        $this->assertSame(1, AffiliateCommission::where('affiliate_id', $affiliateB->id)->count());
    }
}
