<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Affiliate extends Model
{
    use HasFactory, HasUlids;

    protected $fillable = [
        'user_id',
        'referral_code',
        'is_active',
        'clicks_count',
        'pending_balance',
        'available_balance',
        'held_balance',
        'total_paid_out',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'clicks_count' => 'integer',
        'pending_balance' => 'decimal:2',
        'available_balance' => 'decimal:2',
        'held_balance' => 'decimal:2',
        'total_paid_out' => 'decimal:2',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'affiliate_id');
    }

    public function commissions(): HasMany
    {
        return $this->hasMany(AffiliateCommission::class, 'affiliate_id');
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(AffiliatePayout::class, 'affiliate_id')->orderBy('created_at', 'desc');
    }

    public static function generateUniqueCode(?User $user = null): string
    {
        $prefix = 'AFF-';

        do {
            $code = $prefix . strtoupper(Str::random(6));
        } while (self::where('referral_code', $code)->exists());

        return $code;
    }
}
