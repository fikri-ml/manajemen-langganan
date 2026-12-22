<?php

namespace Tests\Feature;

use App\Models\Affiliate;
use App\Models\AffiliatePayout;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Client\AffiliateService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class ClientAffiliatePayoutTest extends TestCase
{
    use DatabaseTransactions;

    public function test_guest_and_admin_only_sessions_cannot_access_member_payout_endpoints(): void
    {
        $this->get('/billing/affiliate/payouts')->assertRedirect('/client/login');
        $this->getJson('/billing/affiliate/payouts')->assertStatus(401);
        $this->postJson('/billing/affiliate/payouts', [])->assertStatus(401);

        $admin = User::where('email', 'superadmin@subsengine.id')->first();
        if ($admin) {
            $this->actingAs($admin, 'admin')
                ->getJson('/billing/affiliate/payouts')
                ->assertStatus(401);
        }
    }

    public function test_commission_lifecycle_moves_pending_balance_to_available_balance(): void
    {
        $referrer = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $buyer = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $affiliate = Affiliate::create([
            'user_id' => $referrer->id,
            'referral_code' => 'AFF-' . strtoupper(Str::random(6)),
            'is_active' => true,
        ]);

        $method = PaymentMethod::where('is_active', true)->firstOrFail();

        $transaction = Transaction::create([
            'transaction_number' => 'INV-TEST-' . strtoupper(Str::random(6)),
            'donor_id' => $buyer->id,
            'affiliate_id' => $affiliate->id,
            'referral_code_used' => $affiliate->referral_code,
            'payment_method_id' => $method->id,
            'payment_provider_id' => $method->payment_provider_id,
            'donor_name' => $buyer->name,
            'donor_email' => $buyer->email,
            'amount' => 1000000,
            'unique_code' => 0,
            'fee_amount' => 0,
            'total_amount' => 1000000,
            'payment_status' => 'PENDING',
        ]);

        $service = app(AffiliateService::class);
        $service->recordCommissionForTransaction($transaction, $affiliate, $buyer);

        $affiliate->refresh();
        $this->assertEqualsWithDelta(100000.0, (float) $affiliate->pending_balance, 0.01);
        $this->assertEqualsWithDelta(0.0, (float) $affiliate->available_balance, 0.01);

        $service->approveCommissionForTransaction($transaction);

        $affiliate->refresh();
        $this->assertEqualsWithDelta(0.0, (float) $affiliate->pending_balance, 0.01);
        $this->assertEqualsWithDelta(100000.0, (float) $affiliate->available_balance, 0.01);
    }

    public function test_member_payout_enforces_minimum_and_prevents_double_submit_overdraw(): void
    {
        $member = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $affiliate = Affiliate::create([
            'user_id' => $member->id,
            'referral_code' => 'AFF-' . strtoupper(Str::random(6)),
            'is_active' => true,
            'pending_balance' => 25000,
            'available_balance' => 150000,
            'held_balance' => 0,
            'total_paid_out' => 0,
        ]);

        // Below minimum payout (50.000) -> 422
        $this->actingAs($member, 'web')
            ->postJson('/billing/affiliate/payouts', [
                'amount' => 20000,
                'bank_name' => 'BCA',
                'account_number' => '1234567890',
                'account_holder' => $member->name,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        // Exceeds available balance -> 422
        $this->actingAs($member, 'web')
            ->postJson('/billing/affiliate/payouts', [
                'amount' => 200000,
                'bank_name' => 'BCA',
                'account_number' => '1234567890',
                'account_holder' => $member->name,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        // Valid payout of 100.000 -> 201 Created, deducts available_balance to 50.000 and holds 100.000
        $res = $this->actingAs($member, 'web')
            ->postJson('/billing/affiliate/payouts', [
                'amount' => 100000,
                'bank_name' => 'BCA',
                'account_number' => '1234567890',
                'account_holder' => $member->name,
                'notes' => 'Pencairan pertama',
            ])
            ->assertCreated();

        $payoutNumber = $res->json('payout.payout_number');
        $this->assertNotEmpty($payoutNumber);
        $this->assertSame(AffiliatePayout::STATUS_PENDING, $res->json('payout.status'));

        $affiliate->refresh();
        $this->assertEqualsWithDelta(50000.0, (float) $affiliate->available_balance, 0.01);
        $this->assertEqualsWithDelta(100000.0, (float) $affiliate->held_balance, 0.01);

        // Duplicate second submit for 100.000 must fail (cannot overdraw)
        $this->actingAs($member, 'web')
            ->postJson('/billing/affiliate/payouts', [
                'amount' => 100000,
                'bank_name' => 'BCA',
                'account_number' => '1234567890',
                'account_holder' => $member->name,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['amount']);

        // Payout history endpoint reflects updated balance and 1 payout row
        $historyRes = $this->actingAs($member, 'web')
            ->getJson('/billing/affiliate/payouts')
            ->assertOk();

        $this->assertEqualsWithDelta(50000.0, (float) $historyRes->json('balance.available_balance'), 0.01);
        $this->assertEqualsWithDelta(100000.0, (float) $historyRes->json('balance.held_balance'), 0.01);
        $this->assertCount(1, $historyRes->json('payouts'));
        $this->assertSame($payoutNumber, $historyRes->json('payouts.0.payout_number'));
    }
}
