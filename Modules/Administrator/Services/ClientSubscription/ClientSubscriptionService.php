<?php

namespace Modules\Administrator\Services\ClientSubscription;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Modules\Administrator\Repositories\ClientSubscription\ClientSubscriptionRepository;

class ClientSubscriptionService
{
    public function __construct(
        protected ClientSubscriptionRepository $repository
    ) {}

    public function list(array $filters = []): LengthAwarePaginator
    {
        return $this->repository->getPaginated($filters);
    }

    public function updateStatus(ClientSubscription $subscription, string $status): ClientSubscription
    {
        return DB::transaction(function () use ($subscription, $status) {
            $this->repository->update($subscription, ['status' => $status]);

            $license = $subscription->license;
            if ($license) {
                $licenseStatus = match ($status) {
                    ClientSubscription::STATUS_ACTIVE => ClientLicense::STATUS_ACTIVE,
                    ClientSubscription::STATUS_GRACE_PERIOD => ClientLicense::STATUS_GRACE_PERIOD,
                    ClientSubscription::STATUS_SUSPENDED, ClientSubscription::STATUS_EXPIRED => ClientLicense::STATUS_SUSPENDED,
                    default => $license->status,
                };
                $license->update(['status' => $licenseStatus]);
            }

            return $subscription->fresh(['product', 'license']);
        });
    }
}
