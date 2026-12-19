<?php

namespace Modules\Administrator\Repositories\ClientLicense;

use App\Models\ClientLicense;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ClientLicenseRepository
{
    public function getPaginated(array $filters = []): LengthAwarePaginator
    {
        $search = $filters['search'] ?? null;
        $status = $filters['status'] ?? null;
        $perPage = (int) ($filters['per_page'] ?? 10);

        return ClientLicense::query()
            ->with(['subscription.product'])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('license_key', 'like', "%{$search}%")
                        ->orWhere('bound_domain', 'like', "%{$search}%")
                        ->orWhereHas('subscription', function ($sq) use ($search) {
                            $sq->where('client_name', 'like', "%{$search}%")
                                ->orWhere('billing_email', 'like', "%{$search}%");
                        });
                });
            })
            ->when($status && $status !== 'All', function ($query) use ($status) {
                $query->where('status', $status);
            })
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function update(ClientLicense $license, array $data): bool
    {
        return $license->update($data);
    }
}
