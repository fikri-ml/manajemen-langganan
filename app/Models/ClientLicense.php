<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class ClientLicense extends Model
{
    use HasFactory, HasUlids;

    public const STATUS_ACTIVE = 'ACTIVE';
    public const STATUS_GRACE_PERIOD = 'GRACE_PERIOD';
    public const STATUS_SUSPENDED = 'SUSPENDED';
    public const STATUS_REVOKED = 'REVOKED';

    protected $table = 'client_licenses';

    protected $fillable = [
        'client_subscription_id',
        'license_key',
        'bound_domain',
        'status',
        'last_verified_at',
    ];

    protected $casts = [
        'last_verified_at' => 'datetime',
    ];

    public function subscription(): BelongsTo
    {
        return $this->belongsTo(ClientSubscription::class, 'client_subscription_id');
    }

    /**
     * Generate a unique license key in LIC-YYYY-XXXX-XXXX format.
     */
    public static function generateUniqueKey(): string
    {
        do {
            $key = sprintf(
                'LIC-%s-%s-%s',
                now()->format('Y'),
                strtoupper(Str::random(4)),
                strtoupper(Str::random(4))
            );
        } while (static::where('license_key', $key)->exists());

        return $key;
    }
}
