<?php

namespace App\Models;

use App\Traits\HasWebpUploads;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubscriptionProduct extends Model
{
    use HasFactory, HasUlids, HasWebpUploads;

    public const CATEGORIES = [
        'Paket Langganan',
        'Add-On Lisensi',
        'Modul / Fitur',
        'Setup & Infrastruktur',
    ];

    protected $table = 'subscription_products';

    protected $fillable = [
        'sku',
        'name',
        'slug',
        'category',
        'short_description',
        'description',
        'features',
        'thumbnail',
        'price_1_month',
        'price_3_months',
        'price_6_months',
        'price_12_months',
        'setup_fee',
        'quota_limit',
        'is_active',
    ];

    protected $casts = [
        'features' => 'array',
        'price_1_month' => 'decimal:2',
        'price_3_months' => 'decimal:2',
        'price_6_months' => 'decimal:2',
        'price_12_months' => 'decimal:2',
        'setup_fee' => 'decimal:2',
        'quota_limit' => 'integer',
        'is_active' => 'boolean',
    ];
}
