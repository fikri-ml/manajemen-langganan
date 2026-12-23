<?php

namespace Tests\Feature;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminInvoiceActionsTest extends TestCase
{
    use DatabaseTransactions;

    protected function createPendingInvoice(): array
    {
        $member = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        $product = SubscriptionProduct::where('is_active', true)->firstOrFail();
        $method = PaymentMethod::where('is_active', true)->firstOrFail();

        $sub = ClientSubscription::create([
            'user_id' => $member->id,
            'subscription_product_id' => $product->id,
            'client_name' => $member->name,
            'billing_email' => $member->email,
            'target_domain' => 'inv-' . strtolower(Str::random(5)) . '.example.id',
            'duration_months' => 3,
            'amount' => $product->price_3_months,
            'setup_fee' => 0,
            'status' => ClientSubscription::STATUS_PENDING,
            'auto_renew' => false,
        ]);

        $tx = Transaction::create([
            'transaction_number' => 'INV-ADM-' . strtoupper(Str::random(6)),
            'donor_id' => $member->id,
            'client_subscription_id' => $sub->id,
            'payment_method_id' => $method->id,
            'payment_provider_id' => $method->payment_provider_id,
            'donor_name' => $member->name,
            'donor_email' => $member->email,
            'amount' => $product->price_3_months,
            'unique_code' => 0,
            'fee_amount' => 0,
            'total_amount' => $product->price_3_months,
            'payment_status' => 'PENDING',
            'notes' => "Langganan {$product->name} (3 bulan)",
        ]);

        return [$member, $sub, $tx];
    }

    public function test_admin_can_view_invoice_detail_and_mark_pending_invoice_as_paid(): void
    {
        [$member, $sub, $tx] = $this->createPendingInvoice();
        $superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();

        $detailRes = $this->actingAs($superadmin, 'admin')
            ->getJson("/dns-admin/invoices/{$tx->id}")
            ->assertOk();

        $this->assertSame($tx->transaction_number, $detailRes->json('invoice.transaction_number'));
        $this->assertSame($sub->target_domain, $detailRes->json('invoice.target_domain'));

        $this->actingAs($superadmin, 'admin')
            ->postJson("/dns-admin/invoices/{$tx->id}/mark-paid")
            ->assertOk();

        $freshTx = $tx->fresh();
        $this->assertSame('PAID', $freshTx->payment_status);
        $this->assertNotNull($freshTx->paid_at);
        $this->assertSame(ClientSubscription::STATUS_ACTIVE, $sub->fresh()->status);
        $this->assertSame(1, ClientLicense::where('client_subscription_id', $sub->id)->count());

        // Re-marking already PAID invoice is rejected (422)
        $this->actingAs($superadmin, 'admin')
            ->postJson("/dns-admin/invoices/{$tx->id}/mark-paid")
            ->assertStatus(422)
            ->assertJsonValidationErrors(['status']);
    }

    public function test_admin_can_cancel_pending_invoice_and_cannot_cancel_paid_invoice(): void
    {
        [$member, $sub, $tx] = $this->createPendingInvoice();
        $admin = User::where('email', 'admin@subsengine.id')->firstOrFail();

        $this->actingAs($admin, 'admin')
            ->postJson("/dns-admin/invoices/{$tx->id}/cancel", [
                'cancel_reason' => 'Klien meminta pembatalan invoice',
            ])
            ->assertOk();

        $freshTx = $tx->fresh();
        $this->assertSame('CANCELLED', $freshTx->payment_status);
        $this->assertNotNull($freshTx->cancelled_at);
        $this->assertSame('Klien meminta pembatalan invoice', $freshTx->cancel_reason);

        // Cannot cancel an already PAID invoice
        [$m2, $s2, $paidTx] = $this->createPendingInvoice();
        $paidTx->update(['payment_status' => 'PAID', 'paid_at' => now()]);

        $this->actingAs($admin, 'admin')
            ->postJson("/dns-admin/invoices/{$paidTx->id}/cancel", [
                'cancel_reason' => 'Harus ditolak',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['status']);
    }

    public function test_admin_can_soft_delete_and_restore_invoice_without_affecting_paid_records(): void
    {
        [$m1, $s1, $pendingTx] = $this->createPendingInvoice();
        [$m2, $s2, $paidTx] = $this->createPendingInvoice();
        $paidTx->update(['payment_status' => 'PAID', 'paid_at' => now()]);

        $superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();

        $this->actingAs($superadmin, 'admin')
            ->deleteJson("/dns-admin/invoices/{$pendingTx->id}")
            ->assertOk();

        $this->assertSoftDeleted('transactions', ['id' => $pendingTx->id]);
        $this->assertNull(Transaction::find($pendingTx->id));
        $this->assertNotNull(Transaction::find($paidTx->id));

        // Default list excludes trashed; TRASHED filter shows trashed
        $this->actingAs($superadmin, 'admin')
            ->post('/dns-admin/transactions/search', [
                'search' => $pendingTx->transaction_number,
                'payment_status' => 'All',
            ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transactions.data', [])
            );

        $this->actingAs($superadmin, 'admin')
            ->post('/dns-admin/transactions/search', [
                'search' => $pendingTx->transaction_number,
                'payment_status' => 'TRASHED',
            ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('transactions.data.0.transaction_number', $pendingTx->transaction_number)
            );

        // Restore brings it back
        $this->actingAs($superadmin, 'admin')
            ->postJson("/dns-admin/invoices/{$pendingTx->id}/restore")
            ->assertOk();

        $this->assertNotNull(Transaction::find($pendingTx->id));
    }
}
