<?php

namespace App\Services\Payment\Contracts;

use App\Models\Transaction;

interface PaymentProviderInterface
{
    /**
     * Create a new payment/invoice with the provider.
     *
     * @param Transaction $transaction
     * @param array $params
     * @return array Standardized payload containing provider_reference, instructions, status, etc.
     */
    public function createTransaction(Transaction $transaction, array $params = []): array;

    /**
     * Check current status of transaction from provider.
     *
     * @param Transaction $transaction
     * @return string PENDING | PAID | EXPIRED | FAILED
     */
    public function checkStatus(Transaction $transaction): string;

    /**
     * Handle webhook callback payload from provider.
     *
     * @param array $payload
     * @param array $headers
     * @return array [ 'status' => string, 'transaction_number' => string, 'provider_reference' => string, 'paid_at' => ?string ]
     */
    public function handleCallback(array $payload, array $headers = []): array;
}
