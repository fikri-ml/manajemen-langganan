<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Client\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentWebhookController extends Controller
{
    public function __construct(
        protected CheckoutService $checkoutService
    ) {}

    /**
     * Handle payment gateway callback/webhook and activate subscription on PAID.
     */
    public function handle(Request $request, string $provider): JsonResponse
    {
        $result = $this->checkoutService->handleWebhook(
            $provider,
            $request->all(),
            $request->headers->all()
        );

        return response()->json($result, ($result['handled'] ?? false) ? 200 : 404);
    }
}
