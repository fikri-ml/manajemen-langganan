<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    public const CATEGORIES = [
        'Paket Langganan',
        'Add-On Lisensi',
        'Modul / Fitur',
        'Setup & Infrastruktur',
    ];

    public const BILLING_TYPES = [
        'monthly' => 'Bulanan',
        'annual' => 'Tahunan',
        'one_time' => 'Sekali Bayar (One-Time)',
    ];

    public const STATUSES = [
        'active' => 'Aktif',
        'draft' => 'Draft',
        'inactive' => 'Nonaktif',
    ];

    protected $fillable = [
        'sku',
        'name',
        'category',
        'billing_type',
        'price',
        'is_unlimited_stock',
        'stock_quota',
        'status',
        'description',
    ];

    protected $casts = [
        'price' => 'integer',
        'is_unlimited_stock' => 'boolean',
        'stock_quota' => 'integer',
    ];
}
