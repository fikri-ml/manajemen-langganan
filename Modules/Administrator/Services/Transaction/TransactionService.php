<?php

namespace Modules\Administrator\Services\Transaction;

use App\Models\Transaction;
use App\Services\Client\CheckoutService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Modules\Administrator\Repositories\Transaction\TransactionRepository;

class TransactionService
{
    public function __construct(
        protected TransactionRepository $repository,
        protected CheckoutService $checkoutService
    ) {}

    public function list(array $filters = []): LengthAwarePaginator
    {
        return $this->repository->getPaginated($filters);
    }

    public function markPaid(Transaction $transaction): Transaction
    {
        if ($transaction->client_subscription_id) {
            $result = $this->checkoutService->activateSubscriptionFromTransaction($transaction);
            return $result['transaction'];
        }

        $transaction->update([
            'payment_status' => 'PAID',
            'paid_at' => $transaction->paid_at ?? now(),
        ]);

        return $transaction->fresh();
    }
}
