<?php

namespace Modules\Administrator\Services\ClientLicense;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Services\AuditLogService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Modules\Administrator\Repositories\ClientLicense\ClientLicenseRepository;

class ClientLicenseService
{
    public function __construct(
        protected ClientLicenseRepository $repository
    ) {}

    public function list(array $filters = []): LengthAwarePaginator
    {
        return $this->repository->getPaginated($filters);
    }

    public function updateStatus(ClientLicense $license, string $status): ClientLicense
    {
        return DB::transaction(function () use ($license, $status) {
            $oldStatus = $license->status;
            $this->repository->update($license, ['status' => $status]);

            $subscription = $license->subscription;
            if ($subscription) {
                if ($status === ClientLicense::STATUS_SUSPENDED || $status === ClientLicense::STATUS_REVOKED) {
                    $subscription->update(['status' => ClientSubscription::STATUS_SUSPENDED]);
                } elseif ($status === ClientLicense::STATUS_ACTIVE && $subscription->status === ClientSubscription::STATUS_SUSPENDED) {
                    $subscription->update(['status' => ClientSubscription::STATUS_ACTIVE]);
                }
            }

            AuditLogService::log(
                action: 'license.status_update',
                module: 'License Key & Domain',
                description: "Status lisensi {$license->license_key} diubah dari {$oldStatus} menjadi {$status}",
                before: ['status' => $oldStatus],
                after: ['status' => $status]
            );

            return $license->fresh(['subscription.product']);
        });
    }
}
