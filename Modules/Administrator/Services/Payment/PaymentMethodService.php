<?php

namespace Modules\Administrator\Services\Payment;

use App\Models\PaymentMethod;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\Payment\PaymentMethodRepository;

class PaymentMethodService
{
    public function __construct(
        protected PaymentMethodRepository $repository
    ) {}

    /**
     * Get all payment methods.
     */
    public function getAllMethods(): Collection
    {
        return $this->repository->getAllMethods();
    }

    /**
     * Create new Payment Method.
     */
    public function storeMethod(array $data): PaymentMethod
    {
        if (empty($data['code']) && ! empty($data['name'])) {
            $data['code'] = Str::slug($data['name'], '_');
        }

        $data['fee_flat'] = $data['fee_flat'] ?? 0;
        $data['fee_percent'] = $data['fee_percent'] ?? 0;
        $data['fee_bearer'] = $data['fee_bearer'] ?? 'DONOR';
        $data['min_amount'] = $data['min_amount'] ?? 10000;
        $data['is_active'] = isset($data['is_active']) ? (bool) $data['is_active'] : true;

        if (isset($data['instructions']) && is_array($data['instructions'])) {
            $data['instructions'] = json_encode($data['instructions'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        return $this->repository->createMethod($data);
    }

    /**
     * Update Payment Method & Routing.
     */
    public function updateMethod(PaymentMethod $method, array $data): bool
    {
        if (isset($data['is_active'])) {
            $data['is_active'] = (bool) $data['is_active'];
        }

        if (isset($data['instructions']) && is_array($data['instructions'])) {
            $data['instructions'] = json_encode($data['instructions'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        return $this->repository->updateMethod($method, $data);
    }

    /**
     * Delete Payment Method.
     */
    public function deleteMethod(PaymentMethod $method): bool
    {
        return $this->repository->deleteMethod($method);
    }
}
