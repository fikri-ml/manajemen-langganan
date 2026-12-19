<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class PaymentMethod extends Model
{
    use HasFactory, HasUlids, SoftDeletes;

    protected $fillable = [
        'payment_category_id',
        'payment_provider_id',
        'payment_bank_id',
        'code',
        'name',
        'account_number',
        'account_holder',
        'instructions',
        'fee_flat',
        'fee_percent',
        'fee_bearer',
        'min_amount',
        'max_amount',
        'sort_order',
        'is_active',
    ];

    protected $appends = ['effective_icon', 'parsed_instructions'];

    protected $casts = [
        'fee_flat' => 'decimal:2',
        'fee_percent' => 'decimal:2',
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'sort_order' => 'integer',
        'is_active' => 'boolean',
    ];

    public function bank(): BelongsTo
    {
        return $this->belongsTo(PaymentBank::class, 'payment_bank_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(PaymentCategory::class, 'payment_category_id');
    }

    public function provider(): BelongsTo
    {
        return $this->belongsTo(PaymentProvider::class, 'payment_provider_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'payment_method_id');
    }

    public function getEffectiveIconAttribute(): ?string
    {
        if ($this->relationLoaded('bank') && $this->bank) {
            return $this->bank->logo;
        }

        if ($this->payment_bank_id) {
            return PaymentBank::find($this->payment_bank_id)?->logo;
        }

        return null;
    }

    /**
     * Get structured payment instructions as an array of channels & steps.
     */
    public function getParsedInstructionsAttribute(): array
    {
        if (empty($this->instructions)) {
            return [];
        }

        $decoded = json_decode($this->instructions, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
            return $decoded;
        }

        $lines = array_filter(array_map('trim', explode("\n", (string) $this->instructions)));
        return [
            [
                'title' => 'Panduan Pembayaran',
                'steps' => array_values($lines),
            ],
        ];
    }
}
