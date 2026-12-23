<?php

namespace App\Services\Client;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\SubscriptionProduct;
use Illuminate\Support\Facades\Log;

class LicenseVerificationService
{
    public function __construct(
        protected CheckoutService $checkoutService
    ) {}

    public function normalizeDomain(string $domain): string
    {
        return $this->checkoutService->normalizeDomain($domain);
    }

    public function allowsSubdomains(?SubscriptionProduct $product): bool
    {
        if (! $product) {
            return false;
        }

        if ($product->quota_limit !== null && (int) $product->quota_limit > 1) {
            return true;
        }

        $haystack = implode(' ', array_filter([
            $product->short_description,
            is_array($product->features) ? implode(' ', $product->features) : '',
        ]));

        return (bool) preg_match('/(\d+\s*subdomain|multi[- ]?subdomain|wildcard)/i', $haystack);
    }

    public function matchesDomain(string $requestDomain, string $boundDomain, ?SubscriptionProduct $product): bool
    {
        $req = $this->normalizeDomain($requestDomain);
        $bound = $this->normalizeDomain($boundDomain);

        if ($req === '' || $bound === '') {
            return false;
        }

        if ($req === $bound) {
            return true;
        }

        if ($this->allowsSubdomains($product) && str_ends_with($req, '.' . $bound)) {
            return true;
        }

        return false;
    }

    /**
     * Verify license key and domain, returning ['http_status' => int, 'payload' => array].
     */
    public function verify(string $licenseKey, string $rawDomain, ?string $ip = null): array
    {
        $key = strtoupper(trim($licenseKey));
        $domain = $this->normalizeDomain($rawDomain);

        $license = ClientLicense::query()
            ->with(['subscription.product'])
            ->where('license_key', $key)
            ->first();

        if (! $license) {
            $this->logFailure('invalid_key', $key, $domain, $ip);

            return [
                'http_status' => 404,
                'payload' => [
                    'valid' => false,
                    'code' => 'invalid_key',
                    'status' => 'INVALID_KEY',
                    'message' => 'License key tidak valid atau tidak terdaftar.',
                ],
            ];
        }

        $subscription = $license->subscription;
        $product = $subscription?->product;

        if (! $this->matchesDomain($domain, $license->bound_domain, $product)) {
            $this->logFailure('domain_mismatch', $key, $domain, $ip);

            return [
                'http_status' => 403,
                'payload' => [
                    'valid' => false,
                    'code' => 'domain_mismatch',
                    'status' => 'DOMAIN_MISMATCH',
                    'message' => 'Domain tidak sesuai dengan domain yang terikat pada lisensi ini.',
                ],
            ];
        }

        // Check explicit suspension / revocation first
        if (
            in_array($license->status, [ClientLicense::STATUS_SUSPENDED, ClientLicense::STATUS_REVOKED], true)
            || $subscription?->status === ClientSubscription::STATUS_SUSPENDED
        ) {
            $this->logFailure('suspended', $key, $domain, $ip);

            return [
                'http_status' => 403,
                'payload' => [
                    'valid' => false,
                    'code' => 'suspended',
                    'status' => ClientLicense::STATUS_SUSPENDED,
                    'message' => 'Lisensi sedang ditangguhkan.',
                ],
            ];
        }

        // Check expiration vs grace period
        $isExpired = false;
        $isGrace = false;

        if ($subscription) {
            if ($subscription->status === ClientSubscription::STATUS_EXPIRED) {
                $isExpired = true;
            } elseif ($subscription->status === ClientSubscription::STATUS_GRACE_PERIOD) {
                if ($subscription->grace_ends_at && now()->greaterThan($subscription->grace_ends_at)) {
                    $isExpired = true;
                } else {
                    $isGrace = true;
                }
            } elseif ($subscription->expires_at && now()->greaterThan($subscription->expires_at)) {
                if ($subscription->grace_ends_at && now()->lessThanOrEqualTo($subscription->grace_ends_at)) {
                    $isGrace = true;
                } else {
                    $isExpired = true;
                }
            }
        }

        if ($isExpired) {
            if ($license->status !== ClientLicense::STATUS_SUSPENDED) {
                $license->update(['status' => ClientLicense::STATUS_SUSPENDED]);
            }
            $this->logFailure('expired', $key, $domain, $ip);

            return [
                'http_status' => 403,
                'payload' => [
                    'valid' => false,
                    'code' => 'expired',
                    'status' => 'EXPIRED',
                    'message' => 'Masa aktif lisensi telah berakhir.',
                ],
            ];
        }

        $nextStatus = $isGrace ? ClientLicense::STATUS_GRACE_PERIOD : ClientLicense::STATUS_ACTIVE;
        $now = now();

        $license->update([
            'status' => $nextStatus,
            'last_verified_at' => $now,
        ]);

        return [
            'http_status' => 200,
            'payload' => [
                'valid' => true,
                'code' => $isGrace ? 'grace_period' : 'active',
                'status' => $nextStatus,
                'license_key' => $license->license_key,
                'bound_domain' => $license->bound_domain,
                'subscription_status' => $subscription?->status,
                'expires_at' => $subscription?->expires_at?->toIso8601String(),
                'grace_ends_at' => $subscription?->grace_ends_at?->toIso8601String(),
                'verified_at' => $now->toIso8601String(),
            ],
        ];
    }

    protected function logFailure(string $reason, string $key, string $domain, ?string $ip): void
    {
        $maskedKey = strlen($key) > 8 ? substr($key, 0, 8) . '***' : '***';

        Log::warning('License verification failed', [
            'code' => $reason,
            'license_key_prefix' => $maskedKey,
            'domain' => $domain,
            'ip' => $ip,
        ]);
    }
}
