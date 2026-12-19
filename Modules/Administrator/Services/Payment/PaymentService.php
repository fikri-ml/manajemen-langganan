<?php

namespace Modules\Administrator\Services\Payment;

use App\Models\PaymentBank;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use Illuminate\Database\Eloquent\Collection;

class PaymentService
{
    public function __construct(
        protected BankService $bankService,
        protected CategoryService $categoryService,
        protected PaymentMethodService $methodService,
        protected PaymentProviderService $providerService
    ) {}

    // =========================================================================
    // CATEGORIES
    // =========================================================================

    public function getCategoriesWithMethods(): Collection
    {
        return $this->categoryService->getCategoriesWithMethods();
    }

    public function getAllCategories(): Collection
    {
        return $this->categoryService->getAllCategories();
    }

    public function storeCategory(array $data): PaymentCategory
    {
        return $this->categoryService->storeCategory($data);
    }

    public function updateCategory(PaymentCategory $category, array $data): bool
    {
        return $this->categoryService->updateCategory($category, $data);
    }

    public function deleteCategory(PaymentCategory $category): bool
    {
        return $this->categoryService->deleteCategory($category);
    }

    // =========================================================================
    // PROVIDERS
    // =========================================================================

    public function getAllProviders(): Collection
    {
        return $this->providerService->getAllProviders();
    }

    public function updateProvider(PaymentProvider $provider, array $data): bool
    {
        return $this->providerService->updateProvider($provider, $data);
    }

    // =========================================================================
    // METHODS
    // =========================================================================

    public function getAllMethods(): Collection
    {
        return $this->methodService->getAllMethods();
    }

    public function storeMethod(array $data): PaymentMethod
    {
        return $this->methodService->storeMethod($data);
    }

    public function updateMethod(PaymentMethod $method, array $data): bool
    {
        return $this->methodService->updateMethod($method, $data);
    }

    public function deleteMethod(PaymentMethod $method): bool
    {
        return $this->methodService->deleteMethod($method);
    }

    // =========================================================================
    // BANKS
    // =========================================================================

    public function getAllBanks(): Collection
    {
        return $this->bankService->getAllBanks();
    }

    public function storeBank(array $data): PaymentBank
    {
        return $this->bankService->storeBank($data);
    }

    public function updateBank(PaymentBank $bank, array $data): bool
    {
        return $this->bankService->updateBank($bank, $data);
    }

    public function deleteBank(PaymentBank $bank): bool
    {
        return $this->bankService->deleteBank($bank);
    }
}
