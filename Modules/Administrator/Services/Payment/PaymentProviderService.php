<?php

namespace Modules\Administrator\Services\Payment;

use App\Models\PaymentProvider;
use Illuminate\Database\Eloquent\Collection;
use Modules\Administrator\Repositories\Payment\PaymentProviderRepository;

class PaymentProviderService
{
    public function __construct(
        protected PaymentProviderRepository $repository
    ) {}

    /**
     * Get all providers.
     */
    public function getAllProviders(): Collection
    {
        return $this->repository->getAllProviders();
    }

    /**
     * Update Provider API Credentials & Configurations.
     */
    public function updateProvider(PaymentProvider $provider, array $data): bool
    {
        $currentConfig = $provider->config ?? [];
        $newConfig = $data['config'] ?? [];

        // Merge updated config fields
        $mergedConfig = array_merge($currentConfig, $newConfig);
        $data['config'] = $mergedConfig;

        if (isset($data['is_active'])) {
            $data['is_active'] = (bool) $data['is_active'];
        }

        return $this->repository->updateProvider($provider, $data);
    }
}
