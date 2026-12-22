<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CartItem extends Model
{
    use HasFactory, HasUlids;

    protected $fillable = [
        'cart_id',
        'subscription_product_id',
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

    public function cart(): BelongsTo
    {
        return $this->belongsTo(Cart::class, 'cart_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(SubscriptionProduct::class, 'subscription_product_id');
    }
}
