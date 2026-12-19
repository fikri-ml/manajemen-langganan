<?php

namespace Modules\Administrator\Repositories\Payment;

use App\Models\PaymentBank;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use Illuminate\Database\Eloquent\Collection;

class PaymentRepository
{
    public function __construct(
        protected BankRepository $bankRepo,
        protected CategoryRepository $categoryRepo,
        protected PaymentMethodRepository $methodRepo,
        protected PaymentProviderRepository $providerRepo
    ) {}

    /**
     * Get all categories with payment methods, bank, and providers.
     */
    public function getCategoriesWithMethods(): Collection
    {
        return $this->categoryRepo->getCategoriesWithMethods();
    }

    /**
     * Get all providers with payment methods count.
     */
    public function getAllProviders(): Collection
    {
        return $this->providerRepo->getAllProviders();
    }

    /**
     * Get all payment methods.
     */
    public function getAllMethods(): Collection
    {
        return $this->methodRepo->getAllMethods();
    }

    /**
     * Get all Master Banks.
     */
    public function getAllBanks(): Collection
    {
        return $this->bankRepo->getAllBanks();
    }

    /**
     * Create new Master Bank.
     */
    public function createBank(array $data): PaymentBank
    {
        return $this->bankRepo->createBank($data);
    }

    /**
     * Update Master Bank.
     */
    public function updateBank(PaymentBank $bank, array $data): bool
    {
        return $this->bankRepo->updateBank($bank, $data);
    }

    /**
     * Delete Master Bank.
     */
    public function deleteBank(PaymentBank $bank): bool
    {
        return $this->bankRepo->deleteBank($bank);
    }

    /**
     * Update payment provider credentials and config.
     */
    public function updateProvider(PaymentProvider $provider, array $data): bool
    {
        return $this->providerRepo->updateProvider($provider, $data);
    }

    /**
     * Create new payment method.
     */
    public function createMethod(array $data): PaymentMethod
    {
        return $this->methodRepo->createMethod($data);
    }

    /**
     * Update existing payment method.
     */
    public function updateMethod(PaymentMethod $method, array $data): bool
    {
        return $this->methodRepo->updateMethod($method, $data);
    }

    /**
     * Delete payment method.
     */
    public function deleteMethod(PaymentMethod $method): bool
    {
        return $this->methodRepo->deleteMethod($method);
    }

    /**
     * Create new payment category.
     */
    public function createCategory(array $data): PaymentCategory
    {
        return $this->categoryRepo->createCategory($data);
    }

    /**
     * Update payment category.
     */
    public function updateCategory(PaymentCategory $category, array $data): bool
    {
        return $this->categoryRepo->updateCategory($category, $data);
    }

    /**
     * Delete payment category.
     */
    public function deleteCategory(PaymentCategory $category): bool
    {
        return $this->categoryRepo->deleteCategory($category);
    }
}
