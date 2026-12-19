<?php

namespace Modules\Administrator\Repositories\Payment;

use App\Models\PaymentBank;
use Illuminate\Database\Eloquent\Collection;

class BankRepository
{
    /**
     * Get all Master Banks ordered by name.
     */
    public function getAllBanks(): Collection
    {
        return PaymentBank::withCount('paymentMethods')
            ->orderBy('name')
            ->get();
    }

    /**
     * Find bank by ID.
     */
    public function findById(string $id): ?PaymentBank
    {
        return PaymentBank::find($id);
    }

    /**
     * Create new Master Bank.
     */
    public function createBank(array $data): PaymentBank
    {
        return PaymentBank::create($data);
    }

    /**
     * Update Master Bank.
     */
    public function updateBank(PaymentBank $bank, array $data): bool
    {
        return $bank->update($data);
    }

    /**
     * Delete Master Bank.
     */
    public function deleteBank(PaymentBank $bank): bool
    {
        return $bank->delete();
    }
}
