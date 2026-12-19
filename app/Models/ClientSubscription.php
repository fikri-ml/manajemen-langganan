<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ClientSubscription extends Model
{
    use HasFactory, HasUlids;

    public const STATUS_PENDING = 'PENDING';
    public const STATUS_ACTIVE = 'ACTIVE';
    public const STATUS_GRACE_PERIOD = 'GRACE_PERIOD';
    public const STATUS_SUSPENDED = 'SUSPENDED';
    public const STATUS_EXPIRED = 'EXPIRED';

    protected $table = 'client_subscriptions';

    protected $fillable = [
        'user_id',
        'subscription_product_id',
        'client_name',
        'billing_email',
        'target_domain',
        'duration_months',
        'amount',
        'setup_fee',
        'status',
        'starts_at',
        'expires_at',
        'grace_ends_at',
        'auto_renew',
    ];

    protected $casts = [
        'duration_months' => 'integer',
        'amount' => 'decimal:2',
        'setup_fee' => 'decimal:2',
        'starts_at' => 'datetime',
        'expires_at' => 'datetime',
        'grace_ends_at' => 'datetime',
        'auto_renew' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(SubscriptionProduct::class, 'subscription_product_id');
    }

    public function license(): HasOne
    {
        return $this->hasOne(ClientLicense::class, 'client_subscription_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'client_subscription_id');
    }
}
