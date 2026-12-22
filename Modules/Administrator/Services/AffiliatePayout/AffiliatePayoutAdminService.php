<?php

namespace Modules\Administrator\Services\AffiliatePayout;

use App\Models\Affiliate;
use App\Models\AffiliatePayout;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AffiliatePayoutAdminService
{
    public function list(array $filters = []): LengthAwarePaginator
    {
        $perPage = isset($filters['per_page']) && is_numeric($filters['per_page'])
            ? (int) $filters['per_page']
            : 15;

        $query = AffiliatePayout::query()
            ->with(['affiliate', 'user', 'reviewedBy'])
            ->latest();

        if (! empty($filters['status']) && $filters['status'] !== 'All') {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function ($q) use ($search) {
                $q->where('payout_number', 'like', "%{$search}%")
                    ->orWhere('bank_name', 'like', "%{$search}%")
                    ->orWhere('account_number', 'like', "%{$search}%")
                    ->orWhere('account_holder', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    })
                    ->orWhereHas('affiliate', function ($aq) use ($search) {
                        $aq->where('referral_code', 'like', "%{$search}%");
                    });
            });
        }

        return $query->paginate($perPage)->withQueryString();
    }

    public function getStats(): array
    {
        return [
            'pending_count' => AffiliatePayout::where('status', AffiliatePayout::STATUS_PENDING)->count(),
            'pending_amount' => (float) AffiliatePayout::where('status', AffiliatePayout::STATUS_PENDING)->sum('amount'),
            'paid_count' => AffiliatePayout::where('status', AffiliatePayout::STATUS_PAID)->count(),
            'paid_amount' => (float) AffiliatePayout::where('status', AffiliatePayout::STATUS_PAID)->sum('amount'),
            'rejected_count' => AffiliatePayout::where('status', AffiliatePayout::STATUS_REJECTED)->count(),
            'rejected_amount' => (float) AffiliatePayout::where('status', AffiliatePayout::STATUS_REJECTED)->sum('amount'),
        ];
    }

    public function markAsPaid(
        AffiliatePayout $payout,
        User $admin,
        ?UploadedFile $proofFile = null,
        ?string $adminNote = null
    ): AffiliatePayout {
        return DB::transaction(function () use ($payout, $admin, $proofFile, $adminNote) {
            $lockedPayout = AffiliatePayout::query()
                ->where('id', $payout->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedPayout->status === AffiliatePayout::STATUS_PAID) {
                return $lockedPayout->fresh(['affiliate', 'user', 'reviewedBy']);
            }

            if ($lockedPayout->status === AffiliatePayout::STATUS_REJECTED) {
                throw ValidationException::withMessages([
                    'status' => 'Pengajuan pencairan yang sudah ditolak tidak dapat ditandai dibayar.',
                ]);
            }

            $lockedAffiliate = Affiliate::query()
                ->where('id', $lockedPayout->affiliate_id)
                ->lockForUpdate()
                ->firstOrFail();

            $proofPath = $lockedPayout->transfer_proof_path;
            if ($proofFile) {
                $proofPath = $proofFile->store('affiliate-payouts/proofs', 'public');
            }

            $amount = (float) $lockedPayout->amount;
            $lockedAffiliate->update([
                'held_balance' => max(0.0, round((float) $lockedAffiliate->held_balance - $amount, 2)),
                'total_paid_out' => round((float) $lockedAffiliate->total_paid_out + $amount, 2),
            ]);

            $now = now();
            $lockedPayout->update([
                'status' => AffiliatePayout::STATUS_PAID,
                'transfer_proof_path' => $proofPath,
                'admin_note' => $adminNote !== null && trim($adminNote) !== '' ? trim($adminNote) : $lockedPayout->admin_note,
                'approved_at' => $lockedPayout->approved_at ?? $now,
                'paid_at' => $now,
                'processed_by_user_id' => $admin->id,
                'reviewed_by' => $admin->id,
                'reviewed_at' => $now,
            ]);

            AuditLogService::log(
                action: 'affiliate_payout.mark_paid',
                module: 'Pencairan Affiliate',
                description: "Payout {$lockedPayout->payout_number} sebesar {$amount} ditandai Dibayar oleh {$admin->name}",
                after: [
                    'payout_number' => $lockedPayout->payout_number,
                    'amount' => $amount,
                    'status' => AffiliatePayout::STATUS_PAID,
                ]
            );

            return $lockedPayout->fresh(['affiliate', 'user', 'reviewedBy']);
        });
    }

    public function reject(AffiliatePayout $payout, User $admin, string $adminNote): AffiliatePayout
    {
        return DB::transaction(function () use ($payout, $admin, $adminNote) {
            $lockedPayout = AffiliatePayout::query()
                ->where('id', $payout->id)
                ->lockForUpdate()
                ->firstOrFail();

            // Idempotent: if already rejected, do NOT double-refund
            if ($lockedPayout->status === AffiliatePayout::STATUS_REJECTED) {
                return $lockedPayout->fresh(['affiliate', 'user', 'reviewedBy']);
            }

            if ($lockedPayout->status === AffiliatePayout::STATUS_PAID) {
                throw ValidationException::withMessages([
                    'status' => 'Pengajuan pencairan yang sudah dibayar tidak dapat ditolak.',
                ]);
            }

            $lockedAffiliate = Affiliate::query()
                ->where('id', $lockedPayout->affiliate_id)
                ->lockForUpdate()
                ->firstOrFail();

            $amount = (float) $lockedPayout->amount;
            $lockedAffiliate->update([
                'held_balance' => max(0.0, round((float) $lockedAffiliate->held_balance - $amount, 2)),
                'available_balance' => round((float) $lockedAffiliate->available_balance + $amount, 2),
            ]);

            $cleanNote = trim($adminNote);
            $now = now();

            $lockedPayout->update([
                'status' => AffiliatePayout::STATUS_REJECTED,
                'admin_note' => $cleanNote,
                'rejection_reason' => $cleanNote,
                'rejected_at' => $now,
                'processed_by_user_id' => $admin->id,
                'reviewed_by' => $admin->id,
                'reviewed_at' => $now,
            ]);

            AuditLogService::log(
                action: 'affiliate_payout.reject',
                module: 'Pencairan Affiliate',
                description: "Payout {$lockedPayout->payout_number} sebesar {$amount} ditolak oleh {$admin->name} (saldo dikembalikan ke available_balance)",
                after: [
                    'payout_number' => $lockedPayout->payout_number,
                    'amount' => $amount,
                    'status' => AffiliatePayout::STATUS_REJECTED,
                    'admin_note' => $cleanNote,
                ]
            );

            return $lockedPayout->fresh(['affiliate', 'user', 'reviewedBy']);
        });
    }
}
