<?php

namespace App\Services\Client;

use App\Models\Affiliate;
use App\Models\AffiliateCommission;
use App\Models\AffiliatePayout;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AffiliateService
{
    public const DEFAULT_COMMISSION_RATE = 10.00;
    public const MINIMUM_PAYOUT_AMOUNT = 50000.00;
    public const SELF_REFERRAL_MESSAGE = 'Anda tidak dapat menggunakan link affiliate milik sendiri.';

    public function ensureForUser(User $user): Affiliate
    {
        return Affiliate::firstOrCreate(
            ['user_id' => $user->id],
            [
                'referral_code' => Affiliate::generateUniqueCode($user),
                'is_active' => $user->isActive(),
                'clicks_count' => 0,
            ]
        );
    }

    public function findValidByCode(?string $code): ?Affiliate
    {
        $normalized = strtoupper(trim((string) $code));
        if ($normalized === '') {
            return null;
        }

        return Affiliate::query()
            ->with('user')
            ->where('referral_code', $normalized)
            ->where('is_active', true)
            ->whereHas('user', fn ($q) => $q->where('status', 'Active'))
            ->first();
    }

    public function recordClick(Affiliate $affiliate): void
    {
        $affiliate->increment('clicks_count');
    }

    public function isSelfReferral(Affiliate $affiliate, User $buyer): bool
    {
        $affiliate->loadMissing('user');

        if ($affiliate->user_id === $buyer->id) {
            return true;
        }

        $owner = $affiliate->user;
        if (! $owner) {
            return false;
        }

        if (
            $owner->email
            && $buyer->email
            && strcasecmp(trim($owner->email), trim($buyer->email)) === 0
        ) {
            return true;
        }

        $ownerPhone = preg_replace('/\D+/', '', (string) ($owner->phone ?? ''));
        $buyerPhone = preg_replace('/\D+/', '', (string) ($buyer->phone ?? ''));

        if ($ownerPhone !== '' && $buyerPhone !== '' && $ownerPhone === $buyerPhone) {
            return true;
        }

        return false;
    }

    public function getDashboardSummary(User $user): array
    {
        $affiliate = $this->ensureForUser($user);

        $usageCount = $affiliate->transactions()->count();
        $pendingCommission = (float) $affiliate->commissions()
            ->where('status', AffiliateCommission::STATUS_PENDING)
            ->sum('commission_amount');
        $approvedCommission = (float) $affiliate->commissions()
            ->where('status', AffiliateCommission::STATUS_APPROVED)
            ->sum('commission_amount');

        return [
            'referral_code' => $affiliate->referral_code,
            'referral_link' => url('/?ref=' . $affiliate->referral_code),
            'short_link' => url('/r/' . $affiliate->referral_code),
            'is_active' => (bool) ($affiliate->is_active && $user->isActive()),
            'account_status' => $user->status,
            'clicks_count' => (int) $affiliate->clicks_count,
            'usage_count' => (int) $usageCount,
            'pending_commission' => (float) $affiliate->pending_balance,
            'approved_commission' => (float) $affiliate->available_balance,
            'pending_balance' => (float) $affiliate->pending_balance,
            'available_balance' => (float) $affiliate->available_balance,
            'held_balance' => (float) $affiliate->held_balance,
            'total_paid_out' => (float) $affiliate->total_paid_out,
            'minimum_payout' => self::MINIMUM_PAYOUT_AMOUNT,
            'payouts' => $this->getPayoutHistory($affiliate),
        ];
    }

    public function getPayoutHistory(Affiliate $affiliate): array
    {
        return $affiliate->payouts()
            ->limit(25)
            ->get()
            ->map(fn (AffiliatePayout $payout) => [
                'id' => $payout->id,
                'payout_number' => $payout->payout_number,
                'amount' => (float) $payout->amount,
                'bank_name' => $payout->bank_name,
                'account_number' => $payout->account_number,
                'account_holder' => $payout->account_holder,
                'status' => $payout->status,
                'status_label' => match ($payout->status) {
                    AffiliatePayout::STATUS_PENDING => 'Menunggu Review',
                    AffiliatePayout::STATUS_APPROVED => 'Disetujui',
                    AffiliatePayout::STATUS_PAID => 'Dibayar',
                    AffiliatePayout::STATUS_REJECTED => 'Ditolak',
                    default => $payout->status,
                },
                'notes' => $payout->notes,
                'rejection_reason' => $payout->rejection_reason,
                'created_at' => $payout->created_at?->format('d M Y, H:i') ?? '-',
                'paid_at' => $payout->paid_at?->format('d M Y, H:i'),
            ])
            ->values()
            ->all();
    }

    public function requestPayout(User $user, array $data): AffiliatePayout
    {
        $amount = round((float) $data['amount'], 2);

        if ($amount < self::MINIMUM_PAYOUT_AMOUNT) {
            throw ValidationException::withMessages([
                'amount' => 'Nominal pencairan minimal Rp ' . number_format(self::MINIMUM_PAYOUT_AMOUNT, 0, ',', '.') . '.',
            ]);
        }

        return DB::transaction(function () use ($user, $data, $amount) {
            $affiliate = Affiliate::query()
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (! $affiliate) {
                $affiliate = $this->ensureForUser($user);
                $affiliate = Affiliate::query()
                    ->where('id', $affiliate->id)
                    ->lockForUpdate()
                    ->firstOrFail();
            }

            if (! $affiliate->is_active || ! $user->isActive()) {
                throw ValidationException::withMessages([
                    'amount' => 'Akun affiliate Anda sedang tidak aktif.',
                ]);
            }

            $available = (float) $affiliate->available_balance;
            if ($amount > $available) {
                throw ValidationException::withMessages([
                    'amount' => 'Saldo tersedia tidak mencukupi untuk nominal pencairan tersebut.',
                ]);
            }

            // Deduct available balance and place amount on hold atomically
            $affiliate->update([
                'available_balance' => round($available - $amount, 2),
                'held_balance' => round((float) $affiliate->held_balance + $amount, 2),
            ]);

            return AffiliatePayout::create([
                'affiliate_id' => $affiliate->id,
                'user_id' => $user->id,
                'payout_number' => AffiliatePayout::generateUniqueNumber(),
                'amount' => $amount,
                'bank_name' => trim($data['bank_name']),
                'account_number' => trim($data['account_number']),
                'account_holder' => trim($data['account_holder']),
                'status' => AffiliatePayout::STATUS_PENDING,
                'notes' => isset($data['notes']) ? trim((string) $data['notes']) : null,
            ]);
        });
    }

    public function recordCommissionForTransaction(
        Transaction $transaction,
        Affiliate $affiliate,
        User $buyer
    ): AffiliateCommission {
        $orderAmount = (float) $transaction->amount;
        $rate = self::DEFAULT_COMMISSION_RATE;
        $commissionAmount = round($orderAmount * ($rate / 100), 2);

        return DB::transaction(function () use ($transaction, $affiliate, $buyer, $orderAmount, $rate, $commissionAmount) {
            $commission = AffiliateCommission::firstOrCreate(
                ['transaction_id' => $transaction->id],
                [
                    'affiliate_id' => $affiliate->id,
                    'referred_user_id' => $buyer->id,
                    'referral_code' => $affiliate->referral_code,
                    'order_amount' => $orderAmount,
                    'commission_rate' => $rate,
                    'commission_amount' => $commissionAmount,
                    'status' => AffiliateCommission::STATUS_PENDING,
                ]
            );

            if ($commission->wasRecentlyCreated) {
                $lockedAffiliate = Affiliate::query()
                    ->where('id', $affiliate->id)
                    ->lockForUpdate()
                    ->first();

                if ($lockedAffiliate) {
                    $lockedAffiliate->update([
                        'pending_balance' => round((float) $lockedAffiliate->pending_balance + $commissionAmount, 2),
                    ]);
                }
            }

            return $commission;
        });
    }

    public function approveCommissionForTransaction(Transaction $transaction): void
    {
        DB::transaction(function () use ($transaction) {
            $pendingCommissions = AffiliateCommission::query()
                ->where('transaction_id', $transaction->id)
                ->where('status', AffiliateCommission::STATUS_PENDING)
                ->lockForUpdate()
                ->get();

            if ($pendingCommissions->isEmpty()) {
                return;
            }

            foreach ($pendingCommissions as $commission) {
                $commission->update([
                    'status' => AffiliateCommission::STATUS_APPROVED,
                    'approved_at' => now(),
                ]);

                $lockedAffiliate = Affiliate::query()
                    ->where('id', $commission->affiliate_id)
                    ->lockForUpdate()
                    ->first();

                if ($lockedAffiliate) {
                    $amount = (float) $commission->commission_amount;
                    $lockedAffiliate->update([
                        'pending_balance' => max(0.0, round((float) $lockedAffiliate->pending_balance - $amount, 2)),
                        'available_balance' => round((float) $lockedAffiliate->available_balance + $amount, 2),
                    ]);
                }
            }
        });
    }
}
