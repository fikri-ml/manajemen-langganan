<?php

namespace App\Services\Client;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Payment\PaymentGatewayManager;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class CheckoutService
{
    public function __construct(
        protected PaymentGatewayManager $paymentGatewayManager
    ) {}

    /**
     * Get active payment methods whose provider is also active.
     */
    public function getActivePaymentMethods(): Collection
    {
        return PaymentMethod::query()
            ->with(['category', 'provider', 'bank'])
            ->where('is_active', true)
            ->whereHas('provider', fn ($q) => $q->where('is_active', true))
            ->orderBy('sort_order', 'asc')
            ->get();
    }

    /**
     * Resolve active subscription product by slug or ULID, falling back to first active.
     */
    public function resolveProduct(?string $identifier): SubscriptionProduct
    {
        if ($identifier) {
            $product = SubscriptionProduct::query()
                ->where('is_active', true)
                ->where(function ($q) use ($identifier) {
                    $q->where('slug', $identifier)->orWhere('id', $identifier);
                })
                ->first();

            if ($product) {
                return $product;
            }
        }

        return SubscriptionProduct::query()
            ->where('is_active', true)
            ->orderBy('created_at', 'asc')
            ->firstOrFail();
    }

    /**
     * Normalize duration input to 1, 3, 6, or 12 months.
     */
    public function normalizeDuration(string|int|null $raw): int
    {
        $map = [
            '1' => 1,
            '1_month' => 1,
            '3' => 3,
            '3_months' => 3,
            '6' => 6,
            '6_months' => 6,
            '12' => 12,
            '1_year' => 12,
        ];

        $key = strtolower(trim((string) $raw));
        return $map[$key] ?? 1;
    }

    /**
     * Get product price for the given duration in months.
     */
    public function getPriceForDuration(SubscriptionProduct $product, int $months): float
    {
        return match ($months) {
            3 => (float) $product->price_3_months,
            6 => (float) $product->price_6_months,
            12 => (float) $product->price_12_months,
            default => (float) $product->price_1_month,
        };
    }

    /**
     * Normalize domain string (strip protocol, path, trailing slashes).
     */
    public function normalizeDomain(string $domain): string
    {
        $clean = trim(strtolower($domain));
        $clean = preg_replace('#^https?://#i', '', $clean);
        $clean = explode('/', $clean)[0] ?? $clean;
        return rtrim($clean, '/.');
    }

    /**
     * Process checkout: create ClientSubscription (PENDING), Transaction, and invoke PaymentGatewayManager.
     *
     * @return array{subscription: ClientSubscription, transaction: Transaction}
     */
    public function checkout(array $data, ?User $user = null): array
    {
        return DB::transaction(function () use ($data, $user) {
            $product = SubscriptionProduct::query()
                ->where('id', $data['subscription_product_id'])
                ->where('is_active', true)
                ->firstOrFail();

            $method = PaymentMethod::query()
                ->with('provider')
                ->where('id', $data['payment_method_id'])
                ->where('is_active', true)
                ->firstOrFail();

            $months = (int) $data['duration_months'];
            $planAmount = $this->getPriceForDuration($product, $months);
            $setupFee = (float) ($product->setup_fee ?? 0);
            $baseAmount = $planAmount + $setupFee;

            $feeAmount = 0.0;
            if ($method->fee_bearer === 'DONOR') {
                $feeAmount = (float) $method->fee_flat + round($baseAmount * ((float) $method->fee_percent / 100), 2);
            }
            $totalAmount = $baseAmount + $feeAmount;
            $domain = $this->normalizeDomain($data['target_domain']);

            $subscription = ClientSubscription::create([
                'user_id' => $user?->id,
                'subscription_product_id' => $product->id,
                'client_name' => trim($data['client_name']),
                'billing_email' => trim($data['billing_email']),
                'target_domain' => $domain,
                'duration_months' => $months,
                'amount' => $planAmount,
                'setup_fee' => $setupFee,
                'status' => ClientSubscription::STATUS_PENDING,
                'auto_renew' => (bool) ($data['auto_renew'] ?? false),
            ]);

            $invoiceNumber = 'INV-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));

            $transaction = Transaction::create([
                'transaction_number' => $invoiceNumber,
                'donor_id' => $user?->id,
                'client_subscription_id' => $subscription->id,
                'payment_method_id' => $method->id,
                'payment_provider_id' => $method->payment_provider_id,
                'donor_name' => $subscription->client_name,
                'donor_email' => $subscription->billing_email,
                'amount' => $baseAmount,
                'unique_code' => 0,
                'fee_amount' => $feeAmount,
                'total_amount' => $totalAmount,
                'payment_status' => 'PENDING',
                'expired_at' => now()->addHours(24),
                'notes' => "Langganan {$product->name} ({$months} bulan) - {$domain}",
            ]);

            try {
                $this->paymentGatewayManager->processTransaction($transaction, $method, [
                    'return_url' => route('client.billing.status', ['invoice' => $invoiceNumber]),
                ]);
            } catch (Throwable $e) {
                // Fallback sandbox instructions when provider credentials are not configured locally
                $transaction->update([
                    'payment_status' => 'PENDING',
                    'provider_reference' => 'SANDBOX-' . $invoiceNumber,
                    'payment_instructions' => [
                        'type' => $method->payment_category_id,
                        'title' => $method->name,
                        'account_number' => $method->account_number,
                        'account_holder' => $method->account_holder,
                        'note' => 'Mode Sandbox: Gunakan tombol Simulasi Tandai Lunas untuk menguji aktivasi otomatis.',
                    ],
                ]);
            }

            $transaction->refresh();

            if ($transaction->payment_status === 'PAID') {
                $this->activateSubscriptionFromTransaction($transaction);
            }

            return [
                'subscription' => $subscription->fresh(['product', 'license']),
                'transaction' => $transaction->fresh(['paymentMethod']),
            ];
        });
    }

    /**
     * Mark transaction as PAID, activate/renew ClientSubscription, and issue/restore ClientLicense.
     *
     * @return array{transaction: Transaction, subscription: ClientSubscription, license: ClientLicense}
     */
    public function activateSubscriptionFromTransaction(Transaction $transaction): array
    {
        return DB::transaction(function () use ($transaction) {
            $wasAlreadyPaid = $transaction->payment_status === 'PAID';

            if (! $wasAlreadyPaid) {
                $transaction->update([
                    'payment_status' => 'PAID',
                    'paid_at' => $transaction->paid_at ?? now(),
                ]);
            }

            $subscription = ClientSubscription::query()
                ->where('id', $transaction->client_subscription_id)
                ->firstOrFail();

            if (! $wasAlreadyPaid || $subscription->status !== ClientSubscription::STATUS_ACTIVE) {
                $months = max(1, (int) $subscription->duration_months);
                $baseDate = ($subscription->status === ClientSubscription::STATUS_ACTIVE
                    && $subscription->expires_at
                    && $subscription->expires_at->isFuture())
                    ? $subscription->expires_at->copy()
                    : now();

                $expiresAt = $baseDate->copy()->addMonths($months);
                $graceEndsAt = $expiresAt->copy()->addDays(7);

                $subscription->update([
                    'status' => ClientSubscription::STATUS_ACTIVE,
                    'starts_at' => $subscription->starts_at ?? now(),
                    'expires_at' => $expiresAt,
                    'grace_ends_at' => $graceEndsAt,
                ]);
            }

            $license = ClientLicense::query()
                ->where('client_subscription_id', $subscription->id)
                ->first();

            if (! $license) {
                $license = ClientLicense::create([
                    'client_subscription_id' => $subscription->id,
                    'license_key' => ClientLicense::generateUniqueKey(),
                    'bound_domain' => $subscription->target_domain,
                    'status' => ClientLicense::STATUS_ACTIVE,
                ]);
            } elseif ($license->status !== ClientLicense::STATUS_ACTIVE) {
                $license->update(['status' => ClientLicense::STATUS_ACTIVE]);
            }

            return [
                'transaction' => $transaction->fresh(),
                'subscription' => $subscription->fresh(['product']),
                'license' => $license->fresh(),
            ];
        });
    }

    /**
     * Create a renewal transaction for an existing subscription through PaymentGatewayManager.
     */
    public function createRenewalTransaction(ClientSubscription $subscription, ?User $user = null): Transaction
    {
        return DB::transaction(function () use ($subscription, $user) {
            $subscription->loadMissing(['product', 'transactions.paymentMethod.provider']);

            $latestTx = $subscription->transactions()->latest()->first();
            $method = $latestTx?->paymentMethod;

            if (! $method || ! $method->is_active || ! $method->provider?->is_active) {
                $method = $this->getActivePaymentMethods()->firstOrFail();
            }

            $months = max(1, (int) $subscription->duration_months);
            $planAmount = $subscription->product
                ? $this->getPriceForDuration($subscription->product, $months)
                : (float) $subscription->amount;

            $feeAmount = 0.0;
            if ($method->fee_bearer === 'DONOR') {
                $feeAmount = (float) $method->fee_flat + round($planAmount * ((float) $method->fee_percent / 100), 2);
            }
            $totalAmount = $planAmount + $feeAmount;

            $invoiceNumber = 'INV-REN-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
            $productName = $subscription->product?->name ?? 'Paket Langganan';

            $transaction = Transaction::create([
                'transaction_number' => $invoiceNumber,
                'donor_id' => $user?->id ?? $subscription->user_id,
                'client_subscription_id' => $subscription->id,
                'payment_method_id' => $method->id,
                'payment_provider_id' => $method->payment_provider_id,
                'donor_name' => $subscription->client_name,
                'donor_email' => $subscription->billing_email,
                'amount' => $planAmount,
                'unique_code' => 0,
                'fee_amount' => $feeAmount,
                'total_amount' => $totalAmount,
                'payment_status' => 'PENDING',
                'expired_at' => now()->addHours(24),
                'notes' => "Perpanjangan {$productName} ({$months} bulan) - {$subscription->target_domain}",
            ]);

            try {
                $this->paymentGatewayManager->processTransaction($transaction, $method, [
                    'return_url' => route('client.billing.status', ['invoice' => $invoiceNumber]),
                ]);
            } catch (Throwable $e) {
                $transaction->update([
                    'payment_status' => 'PENDING',
                    'provider_reference' => 'SANDBOX-' . $invoiceNumber,
                    'payment_instructions' => [
                        'type' => $method->payment_category_id,
                        'title' => $method->name,
                        'account_number' => $method->account_number,
                        'account_holder' => $method->account_holder,
                        'note' => 'Mode Sandbox: Gunakan tombol Simulasi Tandai Lunas untuk menyelesaikan perpanjangan.',
                    ],
                ]);
            }

            $transaction->refresh();

            if ($transaction->payment_status === 'PAID') {
                $this->activateSubscriptionFromTransaction($transaction);
            }

            return $transaction->fresh(['paymentMethod']);
        });
    }

    /**
     * Handle payment gateway webhook callback and activate subscription if PAID.
     */
    public function handleWebhook(string $providerCode, array $payload, array $headers = []): array
    {
        $driver = $this->paymentGatewayManager->driver($providerCode);
        $result = $driver->handleCallback($payload, $headers);

        $transaction = null;
        if (! empty($result['transaction_number'])) {
            $transaction = Transaction::where('transaction_number', $result['transaction_number'])->first();
        }
        if (! $transaction && ! empty($result['provider_reference'])) {
            $transaction = Transaction::where('provider_reference', $result['provider_reference'])->first();
        }

        if (! $transaction) {
            return [
                'handled' => false,
                'message' => 'Transaksi tidak ditemukan.',
                'callback' => $result,
            ];
        }

        if (($result['status'] ?? '') === 'PAID') {
            $activated = $this->activateSubscriptionFromTransaction($transaction);

            return [
                'handled' => true,
                'status' => 'PAID',
                'transaction_number' => $activated['transaction']->transaction_number,
                'license_key' => $activated['license']->license_key,
            ];
        }

        if (in_array($result['status'] ?? '', ['EXPIRED', 'FAILED'], true)) {
            $transaction->update([
                'payment_status' => $result['status'],
            ]);
        }

        return [
            'handled' => true,
            'status' => $result['status'] ?? $transaction->payment_status,
            'transaction_number' => $transaction->transaction_number,
        ];
    }
}
