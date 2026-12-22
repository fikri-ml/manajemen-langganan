<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AffiliatePayout extends Model
{
    use HasFactory, HasUlids;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_PAID = 'paid';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'affiliate_id',
        'user_id',
        'payout_number',
        'amount',
        'bank_name',
        'account_number',
        'account_holder',
        'status',
        'notes',
        'rejection_reason',
        'transfer_proof_path',
        'admin_note',
        'processed_by_user_id',
        'reviewed_by',
        'reviewed_at',
        'approved_at',
        'paid_at',
        'rejected_at',
    ];

    protected $appends = [
        'transfer_proof_url',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'reviewed_at' => 'datetime',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
        'rejected_at' => 'datetime',
    ];

    public function affiliate(): BelongsTo
    {
        return $this->belongsTo(Affiliate::class, 'affiliate_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function processedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by_user_id');
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function getTransferProofUrlAttribute(): ?string
    {
        if (! $this->transfer_proof_path) {
            return null;
        }

        return Storage::disk('public')->url($this->transfer_proof_path);
    }

    public static function generateUniqueNumber(): string
    {
        do {
            $number = 'PAY-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
        } while (self::where('payout_number', $number)->exists());

        return $number;
    }
}
