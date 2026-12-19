<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Services\Client\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseVerificationController extends Controller
{
    public function __construct(
        protected CheckoutService $checkoutService
    ) {}

    /**
     * Verify client license key & domain binding.
     */
    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'license_key' => 'required|string|max:100',
            'domain' => 'required|string|max:255',
        ]);

        $licenseKey = strtoupper(trim($validated['license_key']));
        $domain = $this->checkoutService->normalizeDomain($validated['domain']);

        $license = ClientLicense::query()
            ->with('subscription')
            ->where('license_key', $licenseKey)
            ->first();

        if (! $license) {
            return response()->json([
                'valid' => false,
                'status' => 'NOT_FOUND',
                'message' => 'License key tidak ditemukan.',
            ], 404);
        }

        if ($this->checkoutService->normalizeDomain($license->bound_domain) !== $domain) {
            return response()->json([
                'valid' => false,
                'status' => 'DOMAIN_MISMATCH',
                'message' => 'Domain tidak sesuai dengan domain yang terikat pada lisensi ini.',
            ], 403);
        }

        $subscription = $license->subscription;
        $status = $license->status;

        if ($status !== ClientLicense::STATUS_REVOKED && $subscription) {
            if ($subscription->status === ClientSubscription::STATUS_SUSPENDED || $subscription->status === ClientSubscription::STATUS_EXPIRED) {
                $status = ClientLicense::STATUS_SUSPENDED;
            } elseif ($subscription->status === ClientSubscription::STATUS_GRACE_PERIOD) {
                $status = ClientLicense::STATUS_GRACE_PERIOD;
            } elseif ($subscription->expires_at && now()->greaterThan($subscription->expires_at)) {
                $status = ($subscription->grace_ends_at && now()->lessThanOrEqualTo($subscription->grace_ends_at))
                    ? ClientLicense::STATUS_GRACE_PERIOD
                    : ClientLicense::STATUS_SUSPENDED;
            }
        }

        $license->update([
            'status' => $status,
            'last_verified_at' => now(),
        ]);

        return response()->json([
            'valid' => in_array($status, [ClientLicense::STATUS_ACTIVE, ClientLicense::STATUS_GRACE_PERIOD], true),
            'status' => $status,
            'license_key' => $license->license_key,
            'bound_domain' => $license->bound_domain,
            'subscription_status' => $subscription?->status,
            'expires_at' => $subscription?->expires_at?->toIso8601String(),
            'grace_ends_at' => $subscription?->grace_ends_at?->toIso8601String(),
            'verified_at' => $license->last_verified_at?->toIso8601String(),
        ]);
    }
}
