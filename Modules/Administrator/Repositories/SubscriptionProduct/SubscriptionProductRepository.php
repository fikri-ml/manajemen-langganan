<?php

namespace Modules\Administrator\Repositories\SubscriptionProduct;

use App\Models\SubscriptionProduct;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class SubscriptionProductRepository
{
    /**
     * Get paginated subscription products list.
     */
    public function getPaginated(array $filters = []): LengthAwarePaginator
    {
        $search = $filters['search'] ?? null;
        $category = $filters['category'] ?? null;
        $isActive = $filters['is_active'] ?? null;
        $perPage = (int) ($filters['per_page'] ?? 10);

        return SubscriptionProduct::query()
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%")
                        ->orWhere('short_description', 'like', "%{$search}%");
                });
            })
            ->when($category && $category !== 'All', function ($query) use ($category) {
                $query->where('category', $category);
            })
            ->when($isActive !== null && $isActive !== '' && $isActive !== 'All', function ($query) use ($isActive) {
                $query->where('is_active', filter_var($isActive, FILTER_VALIDATE_BOOLEAN));
            })
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Get summary statistics for subscription products catalog.
     */
    public function getStats(): array
    {
        return [
            'total_products' => SubscriptionProduct::count(),
            'active_products' => SubscriptionProduct::where('is_active', true)->count(),
            'inactive_products' => SubscriptionProduct::where('is_active', false)->count(),
            'catalog_value' => (float) SubscriptionProduct::where('is_active', true)
                ->sum(DB::raw('CASE WHEN price_12_months > 0 THEN price_12_months ELSE setup_fee END')),
        ];
    }

    /**
     * Find product by ID.
     */
    public function findById(string $id): ?SubscriptionProduct
    {
        return SubscriptionProduct::find($id);
    }

    /**
     * Create subscription product.
     */
    public function create(array $data): SubscriptionProduct
    {
        return SubscriptionProduct::create($data);
    }

    /**
     * Update subscription product.
     */
    public function update(SubscriptionProduct $product, array $data): bool
    {
        return $product->update($data);
    }

    /**
     * Delete subscription product.
     */
    public function delete(SubscriptionProduct $product): ?bool
    {
        return $product->delete();
    }
}
