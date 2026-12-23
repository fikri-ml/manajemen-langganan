<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Client\LicenseVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LicenseVerificationController extends Controller
{
    public function __construct(
        protected LicenseVerificationService $licenseVerificationService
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

        $result = $this->licenseVerificationService->verify(
            $validated['license_key'],
            $validated['domain'],
            $request->ip()
        );

        return response()->json($result['payload'], $result['http_status']);
    }
}
