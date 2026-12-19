<?php

namespace App\Services\Payment\Drivers;

use App\Models\Transaction;
use App\Services\Payment\Contracts\PaymentProviderInterface;
use Illuminate\Support\Facades\Http;

class DokuDriver implements PaymentProviderInterface
{
    public function __construct(
        protected array $config = []
    ) {}

    public function createTransaction(Transaction $transaction, array $params = []): array
    {
        $mode = $this->config['mode'] ?? 'sandbox';
        $baseUrl = $mode === 'production'
            ? 'https://api.doku.com'
            : 'https://api-sandbox.doku.com';

        $clientId = $this->config['client_id'] ?? $this->config['mall_id'] ?? 'DEV-MALL-ID';
        $amount = (int) round($transaction->total_amount);

        // Simulated QRIS Payload / Live API HTTP Call
        $qrisCode = '00020101021226670016ID.DOKU.WWW01189360000000000000005204581253033605802ID5919OPEN DONASI YAYASAN6007JAKARTA61051234562070703A016304C1F2';
        
        return [
            'status' => 'PENDING',
            'provider_reference' => 'DOKU-' . $transaction->transaction_number,
            'instructions' => [
                'type' => 'EWALLET_QRIS',
                'title' => 'QRIS All Payment (DOKU)',
                'qris_content' => $qrisCode,
                'qr_image_url' => 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=' . urlencode($qrisCode),
                'note' => 'Scan QRIS di atas menggunakan aplikasi GoPay, OVO, ShopeePay, Dana, LinkAja, atau Mobile Banking apa saja.',
            ],
            'payload' => [
                'client_id' => $clientId,
                'invoice_number' => $transaction->transaction_number,
                'qris_string' => $qrisCode,
            ],
        ];
    }

    public function checkStatus(Transaction $transaction): string
    {
        return $transaction->payment_status;
    }

    public function handleCallback(array $payload, array $headers = []): array
    {
        $status = strtoupper($payload['transactionStatus'] ?? $payload['status'] ?? '');
        $mappedStatus = match ($status) {
            'SUCCESS', 'PAID' => 'PAID',
            'EXPIRED' => 'EXPIRED',
            'FAILED' => 'FAILED',
            default => 'PENDING',
        };

        return [
            'status' => $mappedStatus,
            'transaction_number' => $payload['order']['invoice_number'] ?? $payload['invoice_number'] ?? null,
            'provider_reference' => $payload['transaction']['id'] ?? $payload['provider_reference'] ?? null,
            'paid_at' => $mappedStatus === 'PAID' ? now()->toDateTimeString() : null,
        ];
    }
}
