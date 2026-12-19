<?php

namespace Modules\Administrator\Repositories\Payment;

use App\Models\PaymentProvider;
use Illuminate\Database\Eloquent\Collection;

class PaymentProviderRepository
{
    /**
     * Get all providers with payment methods count.
     */
    public function getAllProviders(): Collection
    {
        return PaymentProvider::withCount('paymentMethods')->get();
    }

    /**
     * Find provider by ID.
     */
    public function findById(string $id): ?PaymentProvider
    {
        return PaymentProvider::find($id);
    }

    /**
     * Update payment provider credentials and config.
     */
    public function updateProvider(PaymentProvider $provider, array $data): bool
    {
        return $provider->update($data);
    }
}
