<?php

namespace Modules\Administrator\Repositories\ClientSubscription;

use App\Models\ClientSubscription;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ClientSubscriptionRepository
{
    public function getPaginated(array $filters = []): LengthAwarePaginator
    {
        $search = $filters['search'] ?? null;
        $status = $filters['status'] ?? null;
        $perPage = (int) ($filters['per_page'] ?? 10);

        return ClientSubscription::query()
            ->with(['product', 'license'])
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('client_name', 'like', "%{$search}%")
                        ->orWhere('billing_email', 'like', "%{$search}%")
                        ->orWhere('target_domain', 'like', "%{$search}%");
                });
            })
            ->when($status && $status !== 'All', function ($query) use ($status) {
                $query->where('status', $status);
            })
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function update(ClientSubscription $subscription, array $data): bool
    {
        return $subscription->update($data);
    }
}
