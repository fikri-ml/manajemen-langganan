<?php

namespace App\Services\Payment\Drivers;

use App\Models\Transaction;
use App\Services\Payment\Contracts\PaymentProviderInterface;

class MootaDriver implements PaymentProviderInterface
{
    public function __construct(
        protected array $config = []
    ) {}

    public function createTransaction(Transaction $transaction, array $params = []): array
    {
        // Generate random unique code (1 - 999) if not set
        $uniqueCode = $transaction->unique_code > 0 ? $transaction->unique_code : rand(100, 999);
        $totalAmount = $transaction->amount + $uniqueCode;

        return [
            'status' => 'PENDING',
            'unique_code' => $uniqueCode,
            'total_amount' => $totalAmount,
            'provider_reference' => 'MOOTA-' . $transaction->transaction_number,
            'instructions' => [
                'type' => 'BANK_TRANSFER',
                'title' => 'Transfer Bank BCA (Auto Moota)',
                'bank_name' => 'Bank Central Asia (BCA)',
                'account_number' => $this->config['account_number'] ?? '1234567890',
                'account_holder' => $this->config['account_holder'] ?? 'Yayasan OpenDonasi',
                'amount_to_transfer' => $totalAmount,
                'unique_code' => $uniqueCode,
                'note' => 'Transfer HARUS tepat hingga 3 digit terakhir agar sistem robot mutasi dapat memverifikasi pembayaran Anda secara otomatis.',
            ],
            'payload' => [
                'bank' => 'BCA',
                'expected_amount' => $totalAmount,
            ],
        ];
    }

    public function checkStatus(Transaction $transaction): string
    {
        return $transaction->payment_status;
    }

    public function handleCallback(array $payload, array $headers = []): array
    {
        // Moota pushes array of mutation objects: [{amount, type, description, ...}]
        $mutations = is_array($payload) && isset($payload[0]) ? $payload : [$payload];

        foreach ($mutations as $mut) {
            $amount = floatval($mut['amount'] ?? 0);
            $type = strtoupper($mut['type'] ?? 'CR');

            if ($type === 'CR' && $amount > 0) {
                // Find matching transaction by exact total amount
                $matchedTx = Transaction::where('payment_status', 'PENDING')
                    ->where('total_amount', $amount)
                    ->latest()
                    ->first();

                if ($matchedTx) {
                    return [
                        'status' => 'PAID',
                        'transaction_number' => $matchedTx->transaction_number,
                        'provider_reference' => 'MOOTA-MUT-' . ($mut['mutation_id'] ?? $mut['id'] ?? uniqid()),
                        'paid_at' => now()->toDateTimeString(),
                    ];
                }
            }
        }

        return [
            'status' => 'UNMATCHED',
            'transaction_number' => null,
            'provider_reference' => null,
            'paid_at' => null,
        ];
    }
}
