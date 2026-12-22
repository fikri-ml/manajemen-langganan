<?php

namespace Tests\Feature;

use App\Models\Affiliate;
use App\Models\AffiliatePayout;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminAffiliatePayoutTest extends TestCase
{
    use DatabaseTransactions;

    protected function createPendingPayout(float $amount = 100000, float $initialAvailable = 50000): array
    {
        $member = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $affiliate = Affiliate::create([
            'user_id' => $member->id,
            'referral_code' => 'AFF-' . strtoupper(Str::random(6)),
            'is_active' => true,
            'available_balance' => $initialAvailable,
            'held_balance' => $amount,
            'total_paid_out' => 0,
        ]);

        $payout = AffiliatePayout::create([
            'affiliate_id' => $affiliate->id,
            'user_id' => $member->id,
            'payout_number' => 'PAY-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6)),
            'amount' => $amount,
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_holder' => $member->name,
            'status' => AffiliatePayout::STATUS_PENDING,
        ]);

        return [$member, $affiliate, $payout];
    }

    public function test_superadmin_and_admin_can_view_and_filter_affiliate_payouts_without_403(): void
    {
        [$member, $affiliate, $payout] = $this->createPendingPayout();

        $superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();
        $admin = User::where('email', 'admin@subsengine.id')->firstOrFail();

        $this->actingAs($superadmin, 'admin')
            ->get('/dns-admin/affiliate-payouts')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/AffiliatePayouts/Index')
            );

        $this->actingAs($admin, 'admin')
            ->post('/dns-admin/affiliate-payouts/search', [
                'status' => 'pending',
                'search' => $payout->payout_number,
            ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/AffiliatePayouts/Index')
                ->where('payouts.data.0.payout_number', $payout->payout_number)
            );
    }

    public function test_admin_can_mark_payout_as_paid_with_optional_proof_and_keep_member_session_intact(): void
    {
        Storage::fake('public');

        [$member, $affiliate, $payout] = $this->createPendingPayout(120000, 30000);
        $superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();

        // Keep an active member session in the web guard
        Auth::guard('web')->login($member);

        $proof = UploadedFile::fake()->image('transfer-proof.jpg');

        $this->actingAs($superadmin, 'admin')
            ->post("/dns-admin/affiliate-payouts/{$payout->id}/mark-paid", [
                'transfer_proof' => $proof,
                'admin_note' => 'Transfer via BCA selesai',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $freshPayout = $payout->fresh();
        $freshAffiliate = $affiliate->fresh();

        $this->assertSame(AffiliatePayout::STATUS_PAID, $freshPayout->status);
        $this->assertNotNull($freshPayout->paid_at);
        $this->assertSame($superadmin->id, $freshPayout->reviewed_by);
        $this->assertSame('Transfer via BCA selesai', $freshPayout->admin_note);
        $this->assertNotNull($freshPayout->transfer_proof_path);
        Storage::disk('public')->assertExists($freshPayout->transfer_proof_path);

        $this->assertEqualsWithDelta(0.0, (float) $freshAffiliate->held_balance, 0.01);
        $this->assertEqualsWithDelta(120000.0, (float) $freshAffiliate->total_paid_out, 0.01);
        $this->assertEqualsWithDelta(30000.0, (float) $freshAffiliate->available_balance, 0.01);

        // Active member session remains intact
        $this->assertTrue(Auth::guard('web')->check());
        $this->assertSame($member->id, Auth::guard('web')->id());
    }

    public function test_admin_reject_requires_note_and_refunds_held_balance_idempotently(): void
    {
        [$member, $affiliate, $payout] = $this->createPendingPayout(100000, 50000);
        $admin = User::where('email', 'admin@subsengine.id')->firstOrFail();

        // Missing admin_note -> validation error
        $this->actingAs($admin, 'admin')
            ->post("/dns-admin/affiliate-payouts/{$payout->id}/reject", [
                'admin_note' => '',
            ])
            ->assertSessionHasErrors('admin_note');

        // Valid reject -> refunds 100.000 back to available_balance (50.000 + 100.000 = 150.000)
        $this->actingAs($admin, 'admin')
            ->post("/dns-admin/affiliate-payouts/{$payout->id}/reject", [
                'admin_note' => 'Nomor rekening tidak ditemukan',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $freshPayout = $payout->fresh();
        $freshAffiliate = $affiliate->fresh();

        $this->assertSame(AffiliatePayout::STATUS_REJECTED, $freshPayout->status);
        $this->assertSame('Nomor rekening tidak ditemukan', $freshPayout->admin_note);
        $this->assertSame($admin->id, $freshPayout->reviewed_by);
        $this->assertEqualsWithDelta(0.0, (float) $freshAffiliate->held_balance, 0.01);
        $this->assertEqualsWithDelta(150000.0, (float) $freshAffiliate->available_balance, 0.01);

        // Second reject call on already-rejected payout must be idempotent (no double-refund)
        $this->actingAs($admin, 'admin')
            ->post("/dns-admin/affiliate-payouts/{$payout->id}/reject", [
                'admin_note' => 'Nomor rekening tidak ditemukan',
            ])
            ->assertRedirect();

        $this->assertEqualsWithDelta(150000.0, (float) $affiliate->fresh()->available_balance, 0.01);
    }
}
