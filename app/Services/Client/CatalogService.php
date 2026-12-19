<?php

namespace App\Services\Client;

use App\Models\SubscriptionProduct;
use Illuminate\Database\Eloquent\Collection;

class CatalogService
{
    /**
     * Get all active subscription products for public catalog.
     */
    public function getActiveProducts(): Collection
    {
        return SubscriptionProduct::query()
            ->where('is_active', true)
            ->orderBy('created_at', 'asc')
            ->get();
    }

    /**
     * Find an active subscription product by slug or fail with 404.
     */
    public function findActiveBySlug(string $slug): SubscriptionProduct
    {
        return SubscriptionProduct::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();
    }
}
