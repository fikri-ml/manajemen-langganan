<?php

namespace Modules\Administrator\Repositories\Payment;

use App\Models\PaymentCategory;
use Illuminate\Database\Eloquent\Collection;

class CategoryRepository
{
    /**
     * Get all categories with payment methods, bank, and providers.
     */
    public function getCategoriesWithMethods(): Collection
    {
        return PaymentCategory::with(['paymentMethods.provider', 'paymentMethods.bank'])
            ->orderBy('sort_order')
            ->get();
    }

    /**
     * Get all categories.
     */
    public function getAllCategories(): Collection
    {
        return PaymentCategory::orderBy('sort_order')->get();
    }

    /**
     * Find category by ID.
     */
    public function findById(string $id): ?PaymentCategory
    {
        return PaymentCategory::find($id);
    }

    /**
     * Create new payment category.
     */
    public function createCategory(array $data): PaymentCategory
    {
        return PaymentCategory::create($data);
    }

    /**
     * Update payment category.
     */
    public function updateCategory(PaymentCategory $category, array $data): bool
    {
        return $category->update($data);
    }

    /**
     * Delete payment category.
     */
    public function deleteCategory(PaymentCategory $category): bool
    {
        return $category->delete();
    }
}
