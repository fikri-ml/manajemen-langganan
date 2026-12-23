<?php

namespace Modules\Administrator\Repositories\Transaction;

use App\Models\Transaction;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class TransactionRepository
{
    public function getPaginated(array $filters = []): LengthAwarePaginator
    {
        $search = $filters['search'] ?? null;
        $status = $filters['payment_status'] ?? null;
        $perPage = (int) ($filters['per_page'] ?? 10);

        $query = Transaction::query()
            ->with([
                'clientSubscription.product',
                'clientSubscription.license',
                'items.product',
                'paymentMethod',
                'affiliate',
            ]);

        if (is_string($status) && strcasecmp($status, 'trashed') === 0) {
            $query->onlyTrashed();
        } elseif ($status && strcasecmp($status, 'all') !== 0) {
            $query->where('payment_status', strtoupper($status));
        }

        return $query
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('transaction_number', 'like', "%{$search}%")
                        ->orWhere('donor_name', 'like', "%{$search}%")
                        ->orWhere('donor_email', 'like', "%{$search}%")
                        ->orWhere('notes', 'like', "%{$search}%")
                        ->orWhere('referral_code_used', 'like', "%{$search}%");
                });
            })
            ->orderBy('created_at', 'desc')
            ->paginate($perPage)
            ->withQueryString();
    }
}
