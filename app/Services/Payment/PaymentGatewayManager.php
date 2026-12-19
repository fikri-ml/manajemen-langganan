<?php

namespace App\Services\Payment;

use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use App\Models\Transaction;
use App\Services\Payment\Contracts\PaymentProviderInterface;
use App\Services\Payment\Drivers\CashDriver;
use App\Services\Payment\Drivers\DokuDriver;
use App\Services\Payment\Drivers\MootaDriver;
use App\Services\Payment\Drivers\TripayDriver;
use InvalidArgumentException;

class PaymentGatewayManager
{
    /**
     * Cache of initialized driver instances.
     */
    protected array $drivers = [];

    /**
     * Resolve a driver instance by PaymentProvider model or code.
     */
    public function driver(PaymentProvider|string $provider): PaymentProviderInterface
    {
        $providerCode = $provider instanceof PaymentProvider ? $provider->id : $provider;

        if (isset($this->drivers[$providerCode])) {
            return $this->drivers[$providerCode];
        }

        $providerModel = $provider instanceof PaymentProvider
            ? $provider
            : PaymentProvider::find($providerCode);

        $config = $providerModel ? ($providerModel->config ?? []) : [];
        $driverClass = $providerModel ? $providerModel->driver_class : null;

        $instance = match (strtoupper($providerCode)) {
            'CASH_OFFLINE', 'CASH' => new CashDriver($config),
            'MOOTA' => new MootaDriver($config),
            'TRIPAY' => new TripayDriver($config),
            'DOKU' => new DokuDriver($config),
            default => $driverClass && class_exists($driverClass)
                ? new $driverClass($config)
                : throw new InvalidArgumentException("Driver untuk payment provider '{$providerCode}' belum didukung."),
        };

        return $this->drivers[$providerCode] = $instance;
    }

    /**
     * Process transaction creation based on payment method.
     */
    public function processTransaction(Transaction $transaction, PaymentMethod $method, array $params = []): Transaction
    {
        $provider = $method->provider;
        if (! $provider || ! $provider->is_active) {
            throw new InvalidArgumentException("Payment provider '{$method->payment_provider_id}' sedang tidak aktif.");
        }

        $driver = $this->driver($provider);
        $params['method_code'] = $method->code;

        $result = $driver->createTransaction($transaction, $params);

        $transaction->update([
            'payment_method_id' => $method->id,
            'payment_provider_id' => $provider->id,
            'payment_status' => $result['status'] ?? 'PENDING',
            'provider_reference' => $result['provider_reference'] ?? null,
            'provider_payload' => $result['payload'] ?? null,
            'payment_instructions' => $result['instructions'] ?? null,
            'unique_code' => $result['unique_code'] ?? $transaction->unique_code ?? 0,
            'total_amount' => $result['total_amount'] ?? $transaction->total_amount ?? $transaction->amount,
            'paid_at' => ($result['status'] ?? '') === 'PAID' ? ($result['paid_at'] ?? now()) : null,
        ]);

        return $transaction;
    }
}
