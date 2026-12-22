<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionItem extends Model
{
    use HasFactory, HasUlids;

    protected $fillable = [
        'transaction_id',
        'client_subscription_id',
        'subscription_product_id',
        'product_name',
        'duration_months',
        'qty',
        'unit_price',
        'setup_fee',
        'subtotal',
    ];

    protected $casts = [
        'duration_months' => 'integer',
        'qty' => 'integer',
        'unit_price' => 'decimal:2',
        'setup_fee' => 'decimal:2',
        'subtotal' => 'decimal:2',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class, 'transaction_id');
    }

    public function clientSubscription(): BelongsTo
    {
        return $this->belongsTo(ClientSubscription::class, 'client_subscription_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(SubscriptionProduct::class, 'subscription_product_id');
    }
}
