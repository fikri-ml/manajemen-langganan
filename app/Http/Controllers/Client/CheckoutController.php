<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Http\Requests\Client\CheckoutStoreRequest;
use App\Models\Transaction;
use App\Services\Client\CheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function __construct(
        protected CheckoutService $checkoutService
    ) {}

    /**
     * Show checkout form for selected product & duration.
     */
    public function index(Request $request): Response
    {
        $product = $this->checkoutService->resolveProduct($request->query('product'));
        $selectedDuration = $this->checkoutService->normalizeDuration($request->query('duration'));
        $paymentMethods = $this->checkoutService->getActivePaymentMethods();

        return Inertia::render('Client/Billing/Checkout', [
            'product' => $product,
            'selectedDuration' => $selectedDuration,
            'paymentMethods' => $paymentMethods,
        ]);
    }

    /**
     * Store checkout order, create subscription & transaction, and redirect to invoice status.
     */
    public function store(CheckoutStoreRequest $request): RedirectResponse
    {
        $result = $this->checkoutService->checkout($request->validated(), $request->user());

        return redirect()->route('client.billing.status', [
            'invoice' => $result['transaction']->transaction_number,
        ]);
    }

    /**
     * Show invoice payment & activation status page.
     */
    public function status(string $invoice): Response
    {
        $transaction = Transaction::query()
            ->with([
                'clientSubscription.product',
                'clientSubscription.license',
                'paymentMethod',
            ])
            ->where('transaction_number', $invoice)
            ->firstOrFail();

        $subscription = $transaction->clientSubscription;
        $license = $subscription?->license;

        return Inertia::render('Client/Billing/Status', [
            'invoice' => $transaction->transaction_number,
            'canSimulatePayment' => app()->environment(['local', 'testing', 'staging']),
            'order' => [
                'invoice' => $transaction->transaction_number,
                'payment_status' => $transaction->payment_status,
                'subscription_status' => $subscription?->status ?? 'PENDING',
                'company_name' => $subscription?->client_name ?? $transaction->donor_name,
                'billing_email' => $subscription?->billing_email ?? $transaction->donor_email,
                'domain' => $subscription?->target_domain ?? '-',
                'plan_name' => $subscription?->product?->name ?? 'Paket Langganan',
                'cycle_label' => ($subscription?->duration_months ?? 1) . ' Bulan',
                'payment_method_label' => $transaction->paymentMethod?->name ?? $transaction->payment_provider_id ?? '-',
                'total_amount' => (float) $transaction->total_amount,
                'payment_instructions' => $transaction->payment_instructions,
                'license_key' => $license?->license_key,
                'expires_at' => $subscription?->expires_at?->toIso8601String(),
                'webhook_endpoint' => $subscription?->target_domain
                    ? "https://{$subscription->target_domain}/api/billing/webhook"
                    : null,
                'created_at' => $transaction->created_at?->format('d M Y, H:i') . ' WIB',
            ],
        ]);
    }

    /**
     * Sandbox-only helper to mark invoice as PAID and trigger automatic activation.
     */
    public function simulatePaid(string $invoice): RedirectResponse
    {
        if (! app()->environment(['local', 'testing', 'staging'])) {
            abort(403, 'Simulasi pembayaran hanya tersedia di mode local/sandbox.');
        }

        $transaction = Transaction::query()
            ->where('transaction_number', $invoice)
            ->firstOrFail();

        $this->checkoutService->activateSubscriptionFromTransaction($transaction);

        return redirect()->back()->with('success', 'Pembayaran berhasil disimulasikan lunas. Langganan & License Key aktif.');
    }
}
