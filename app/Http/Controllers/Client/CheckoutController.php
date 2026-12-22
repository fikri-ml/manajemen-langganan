<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Http\Requests\Client\CheckoutStoreRequest;
use App\Models\Transaction;
use App\Services\Client\AffiliateService;
use App\Services\Client\CartService;
use App\Services\Client\CheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function __construct(
        protected CheckoutService $checkoutService,
        protected CartService $cartService,
        protected AffiliateService $affiliateService
    ) {}

    /**
     * Show checkout form backed by authenticated user's cart.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan login terlebih dahulu untuk melanjutkan proses checkout.');

        $cart = $this->cartService->getOrCreateCart($user, $request->session()->getId());

        // Support direct ?product=...&duration=... links when cart is empty
        if ($request->query('product') && $cart->items()->count() === 0) {
            $product = $this->checkoutService->resolveProduct($request->query('product'));
            $selectedDuration = $this->checkoutService->normalizeDuration($request->query('duration'));
            $this->cartService->addItem($cart, $product, $selectedDuration, 1);
        }

        $formattedCart = $this->cartService->formatCart($cart->fresh(['items.product']));
        $paymentMethods = $this->checkoutService->getActivePaymentMethods();

        $rawRef = $request->session()->get('affiliate_ref') ?? $request->cookie('affiliate_ref');
        $capturedAffiliate = $this->affiliateService->findValidByCode(is_string($rawRef) ? $rawRef : null);
        $selfReferralNotice = null;
        $affiliateRef = '';

        if ($capturedAffiliate) {
            if ($this->affiliateService->isSelfReferral($capturedAffiliate, $user)) {
                $request->session()->forget('affiliate_ref');
                Cookie::queue(Cookie::forget('affiliate_ref'));
                $selfReferralNotice = AffiliateService::SELF_REFERRAL_MESSAGE;
            } else {
                $affiliateRef = $capturedAffiliate->referral_code;
            }
        }

        $ownReferralCode = $this->affiliateService->ensureForUser($user)->referral_code;

        return Inertia::render('Client/Billing/Checkout', [
            'cart' => $formattedCart,
            'paymentMethods' => $paymentMethods,
            'affiliateRef' => $affiliateRef,
            'ownReferralCode' => $ownReferralCode,
            'selfReferralNotice' => $selfReferralNotice,
        ]);
    }

    /**
     * Store checkout order from cart, create subscriptions & transaction, clear cart, and redirect to invoice status.
     */
    public function store(CheckoutStoreRequest $request): RedirectResponse
    {
        abort_unless($request->user(), 401, 'Silakan login terlebih dahulu untuk melanjutkan proses checkout.');

        $result = $this->checkoutService->checkoutFromCart($request->validated(), $request->user());

        return redirect()->route('client.billing.status', [
            'invoice' => $result['transaction']->transaction_number,
        ]);
    }

    /**
     * Show invoice payment & activation status page.
     */
    public function status(Request $request, string $invoice): Response
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan login terlebih dahulu untuk melanjutkan proses checkout.');

        $transaction = Transaction::query()
            ->with([
                'clientSubscription.product',
                'clientSubscription.license',
                'items.product',
                'items.clientSubscription.license',
                'paymentMethod',
            ])
            ->where('transaction_number', $invoice)
            ->firstOrFail();

        $subscription = $transaction->clientSubscription;
        if (! $user->isSuperAdmin() && $transaction->donor_id !== $user->id && $subscription?->user_id !== $user->id) {
            abort(403, 'Anda tidak memiliki akses ke invoice ini.');
        }

        $license = $subscription?->license;
        $orderItems = $transaction->items->map(fn ($item) => [
            'id' => $item->id,
            'product_name' => $item->product_name,
            'duration_months' => (int) $item->duration_months,
            'qty' => (int) $item->qty,
            'unit_price' => (float) $item->unit_price,
            'setup_fee' => (float) $item->setup_fee,
            'subtotal' => (float) $item->subtotal,
            'license_key' => $item->clientSubscription?->license?->license_key,
        ])->values()->all();

        $planSummary = count($orderItems) > 1
            ? count($orderItems) . ' Item Paket Langganan'
            : ($subscription?->product?->name ?? 'Paket Langganan');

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
                'plan_name' => $planSummary,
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
                'referral_code_used' => $transaction->referral_code_used,
                'items' => $orderItems,
            ],
        ]);
    }

    /**
     * Sandbox-only helper to mark invoice as PAID and trigger automatic activation.
     */
    public function simulatePaid(Request $request, string $invoice): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan login terlebih dahulu untuk melanjutkan proses checkout.');

        if (! app()->environment(['local', 'testing', 'staging'])) {
            abort(403, 'Simulasi pembayaran hanya tersedia di mode local/sandbox.');
        }

        $transaction = Transaction::query()
            ->with('clientSubscription')
            ->where('transaction_number', $invoice)
            ->firstOrFail();

        if (! $user->isSuperAdmin() && $transaction->donor_id !== $user->id && $transaction->clientSubscription?->user_id !== $user->id) {
            abort(403, 'Anda tidak memiliki akses ke invoice ini.');
        }

        $this->checkoutService->activateSubscriptionFromTransaction($transaction);

        return redirect()->back()->with('success', 'Pembayaran berhasil disimulasikan lunas. Langganan & License Key aktif.');
    }
}
