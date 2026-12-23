<?php

namespace Modules\Administrator\Services\Transaction;

use App\Models\Affiliate;
use App\Models\AffiliateCommission;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\Client\CheckoutService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Modules\Administrator\Repositories\Transaction\TransactionRepository;

class TransactionService
{
    public function __construct(
        protected TransactionRepository $repository,
        protected CheckoutService $checkoutService
    ) {}

    public function list(array $filters = []): LengthAwarePaginator
    {
        return $this->repository->getPaginated($filters);
    }

    public function getDetail(Transaction $transaction): array
    {
        $transaction->loadMissing([
            'clientSubscription.product',
            'clientSubscription.license',
            'items.product',
            'items.clientSubscription.license',
            'paymentMethod.provider',
            'affiliate.user',
            'affiliateCommission',
        ]);

        $subscription = $transaction->clientSubscription;
        $items = $transaction->items->map(fn ($item) => [
            'id' => $item->id,
            'product_name' => $item->product_name,
            'duration_months' => (int) $item->duration_months,
            'qty' => (int) $item->qty,
            'unit_price' => (float) $item->unit_price,
            'setup_fee' => (float) $item->setup_fee,
            'subtotal' => (float) $item->subtotal,
            'license_key' => $item->clientSubscription?->license?->license_key,
        ])->values()->all();

        if (empty($items) && $subscription) {
            $items[] = [
                'id' => $subscription->id,
                'product_name' => $subscription->product?->name ?? 'Paket Langganan',
                'duration_months' => (int) $subscription->duration_months,
                'qty' => 1,
                'unit_price' => (float) $subscription->amount,
                'setup_fee' => (float) $subscription->setup_fee,
                'subtotal' => (float) $subscription->amount + (float) $subscription->setup_fee,
                'license_key' => $subscription->license?->license_key,
            ];
        }

        $statusHistory = [
            [
                'status' => 'CREATED',
                'at' => $transaction->created_at?->format('d M Y, H:i') . ' WIB',
                'note' => 'Invoice dibuat',
            ],
        ];

        if ($transaction->paid_at) {
            $statusHistory[] = [
                'status' => 'PAID',
                'at' => $transaction->paid_at->format('d M Y, H:i') . ' WIB',
                'note' => 'Pembayaran lunas & langganan diaktifkan',
            ];
        }

        if ($transaction->cancelled_at) {
            $statusHistory[] = [
                'status' => 'CANCELLED',
                'at' => $transaction->cancelled_at->format('d M Y, H:i') . ' WIB',
                'note' => $transaction->cancel_reason ?: 'Dibatalkan oleh admin',
            ];
        }

        if ($transaction->deleted_at) {
            $statusHistory[] = [
                'status' => 'TRASHED',
                'at' => $transaction->deleted_at->format('d M Y, H:i') . ' WIB',
                'note' => 'Dipindahkan ke arsip (soft delete)',
            ];
        }

        return [
            'id' => $transaction->id,
            'transaction_number' => $transaction->transaction_number,
            'payment_status' => $transaction->payment_status,
            'client_name' => $subscription?->client_name ?? $transaction->donor_name,
            'billing_email' => $subscription?->billing_email ?? $transaction->donor_email,
            'target_domain' => $subscription?->target_domain ?? '-',
            'payment_method' => $transaction->paymentMethod?->name ?? $transaction->payment_provider_id ?? '-',
            'payment_provider' => $transaction->paymentMethod?->provider?->name ?? $transaction->payment_provider_id ?? '-',
            'amount' => (float) $transaction->amount,
            'fee_amount' => (float) $transaction->fee_amount,
            'total_amount' => (float) $transaction->total_amount,
            'referral_code_used' => $transaction->referral_code_used,
            'affiliate_owner' => $transaction->affiliate?->user?->name,
            'commission_amount' => $transaction->affiliateCommission ? (float) $transaction->affiliateCommission->commission_amount : null,
            'commission_status' => $transaction->affiliateCommission?->status,
            'notes' => $transaction->notes,
            'cancel_reason' => $transaction->cancel_reason,
            'created_at' => $transaction->created_at?->format('d M Y, H:i') . ' WIB',
            'paid_at' => $transaction->paid_at?->format('d M Y, H:i') . ($transaction->paid_at ? ' WIB' : ''),
            'cancelled_at' => $transaction->cancelled_at?->format('d M Y, H:i') . ($transaction->cancelled_at ? ' WIB' : ''),
            'deleted_at' => $transaction->deleted_at?->format('d M Y, H:i') . ($transaction->deleted_at ? ' WIB' : ''),
            'expired_at' => $transaction->expired_at?->format('d M Y, H:i') . ($transaction->expired_at ? ' WIB' : ''),
            'items' => $items,
            'status_history' => $statusHistory,
        ];
    }

    public function markPaid(Transaction $transaction, ?User $admin = null): Transaction
    {
        return DB::transaction(function () use ($transaction, $admin) {
            $locked = Transaction::withTrashed()
                ->where('id', $transaction->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->trashed()) {
                throw ValidationException::withMessages([
                    'status' => 'Invoice yang sudah dihapus tidak dapat ditandai lunas.',
                ]);
            }

            if ($locked->payment_status === 'PAID') {
                throw ValidationException::withMessages([
                    'status' => "Invoice {$locked->transaction_number} sudah berstatus PAID.",
                ]);
            }

            if ($locked->payment_status !== 'PENDING') {
                throw ValidationException::withMessages([
                    'status' => "Hanya invoice berstatus PENDING yang dapat ditandai lunas (status saat ini: {$locked->payment_status}).",
                ]);
            }

            if ($locked->client_subscription_id || $locked->items()->exists()) {
                $result = $this->checkoutService->activateSubscriptionFromTransaction($locked);
                $updated = $result['transaction'];
            } else {
                $locked->update([
                    'payment_status' => 'PAID',
                    'paid_at' => $locked->paid_at ?? now(),
                ]);
                $updated = $locked->fresh();
            }

            AuditLogService::log(
                action: 'invoice.mark_paid',
                module: 'Riwayat Invoice',
                description: "Invoice {$updated->transaction_number} ditandai PAID oleh " . ($admin?->name ?? 'Admin'),
                after: ['payment_status' => 'PAID']
            );

            return $updated;
        });
    }

    public function cancel(Transaction $transaction, ?string $reason = null, ?User $admin = null): Transaction
    {
        return DB::transaction(function () use ($transaction, $reason, $admin) {
            $locked = Transaction::withTrashed()
                ->where('id', $transaction->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->trashed()) {
                throw ValidationException::withMessages([
                    'status' => 'Invoice yang sudah dihapus tidak dapat dibatalkan.',
                ]);
            }

            if ($locked->payment_status === 'PAID') {
                throw ValidationException::withMessages([
                    'status' => "Invoice {$locked->transaction_number} sudah PAID dan tidak dapat dibatalkan.",
                ]);
            }

            if ($locked->payment_status !== 'PENDING') {
                throw ValidationException::withMessages([
                    'status' => "Hanya invoice berstatus PENDING yang dapat dibatalkan (status saat ini: {$locked->payment_status}).",
                ]);
            }

            $cleanReason = $reason !== null && trim($reason) !== '' ? trim($reason) : null;

            $locked->update([
                'payment_status' => 'CANCELLED',
                'cancelled_at' => now(),
                'cancel_reason' => $cleanReason,
            ]);

            // Reject any pending affiliate commission on this cancelled invoice
            $pendingCommissions = AffiliateCommission::query()
                ->where('transaction_id', $locked->id)
                ->where('status', AffiliateCommission::STATUS_PENDING)
                ->lockForUpdate()
                ->get();

            foreach ($pendingCommissions as $commission) {
                $commission->update(['status' => AffiliateCommission::STATUS_REJECTED]);
                $affiliate = Affiliate::query()
                    ->where('id', $commission->affiliate_id)
                    ->lockForUpdate()
                    ->first();

                if ($affiliate) {
                    $affiliate->update([
                        'pending_balance' => max(0.0, round((float) $affiliate->pending_balance - (float) $commission->commission_amount, 2)),
                    ]);
                }
            }

            AuditLogService::log(
                action: 'invoice.cancel',
                module: 'Riwayat Invoice',
                description: "Invoice {$locked->transaction_number} dibatalkan oleh " . ($admin?->name ?? 'Admin'),
                after: [
                    'payment_status' => 'CANCELLED',
                    'cancel_reason' => $cleanReason,
                ]
            );

            return $locked->fresh();
        });
    }

    public function softDelete(Transaction $transaction, ?User $admin = null): void
    {
        DB::transaction(function () use ($transaction, $admin) {
            $locked = Transaction::withTrashed()
                ->where('id', $transaction->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $locked->trashed()) {
                $locked->delete();
                AuditLogService::log(
                    action: 'invoice.soft_delete',
                    module: 'Riwayat Invoice',
                    description: "Invoice {$locked->transaction_number} diarsipkan (soft delete) oleh " . ($admin?->name ?? 'Admin')
                );
            }
        });
    }

    public function restore(string $id, ?User $admin = null): Transaction
    {
        return DB::transaction(function () use ($id, $admin) {
            $locked = Transaction::onlyTrashed()
                ->where('id', $id)
                ->lockForUpdate()
                ->firstOrFail();

            $locked->restore();

            AuditLogService::log(
                action: 'invoice.restore',
                module: 'Riwayat Invoice',
                description: "Invoice {$locked->transaction_number} dipulihkan oleh " . ($admin?->name ?? 'Admin')
            );

            return $locked->fresh();
        });
    }
}
