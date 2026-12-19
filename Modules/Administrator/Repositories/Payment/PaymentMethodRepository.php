<?php

namespace Modules\Administrator\Repositories\Payment;

use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Collection;

class PaymentMethodRepository
{
    /**
     * Get all payment methods with relationships.
     */
    public function getAllMethods(): Collection
    {
        return PaymentMethod::with(['category', 'provider', 'bank'])
            ->orderBy('sort_order')
            ->get();
    }

    /**
     * Find payment method by ID.
     */
    public function findById(string $id): ?PaymentMethod
    {
        return PaymentMethod::find($id);
    }

    /**
     * Create new payment method.
     */
    public function createMethod(array $data): PaymentMethod
    {
        return PaymentMethod::create($data);
    }

    /**
     * Update existing payment method.
     */
    public function updateMethod(PaymentMethod $method, array $data): bool
    {
        return $method->update($data);
    }

    /**
     * Delete payment method.
     */
    public function deleteMethod(PaymentMethod $method): bool
    {
        return $method->delete();
    }
}
