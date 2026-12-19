<?php

namespace Modules\Administrator\Services\Payment;

use App\Models\PaymentCategory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\Payment\CategoryRepository;

class CategoryService
{
    public function __construct(
        protected CategoryRepository $repository
    ) {}

    /**
     * Get all categories with payment methods, bank, and providers.
     */
    public function getCategoriesWithMethods(): Collection
    {
        return $this->repository->getCategoriesWithMethods();
    }

    /**
     * Get all categories.
     */
    public function getAllCategories(): Collection
    {
        return $this->repository->getAllCategories();
    }

    /**
     * Store new Payment Category.
     */
    public function storeCategory(array $data): PaymentCategory
    {
        if (empty($data['id'])) {
            $data['id'] = strtoupper(Str::slug($data['name'], '_'));
        } else {
            $data['id'] = strtoupper($data['id']);
        }

        $data['is_active'] = isset($data['is_active']) ? (bool) $data['is_active'] : true;
        $data['sort_order'] = isset($data['sort_order']) ? (int) $data['sort_order'] : 0;

        return $this->repository->createCategory($data);
    }

    /**
     * Update existing Payment Category.
     */
    public function updateCategory(PaymentCategory $category, array $data): bool
    {
        if (isset($data['id'])) {
            $data['id'] = strtoupper($data['id']);
        }

        if (isset($data['is_active'])) {
            $data['is_active'] = (bool) $data['is_active'];
        }

        if (isset($data['sort_order'])) {
            $data['sort_order'] = (int) $data['sort_order'];
        }

        return $this->repository->updateCategory($category, $data);
    }

    /**
     * Delete Payment Category.
     */
    public function deleteCategory(PaymentCategory $category): bool
    {
        return $this->repository->deleteCategory($category);
    }
}
