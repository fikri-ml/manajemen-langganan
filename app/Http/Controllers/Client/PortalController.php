<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\ClientSubscription;
use App\Models\Transaction;
use App\Services\Client\AffiliateService;
use App\Services\Client\CheckoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function __construct(
        protected CheckoutService $checkoutService,
        protected AffiliateService $affiliateService
    ) {}

    /**
     * Show authenticated client member portal with subscriptions, license, and invoices.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $subscriptions = ClientSubscription::query()
            ->with(['product', 'license', 'transactions.paymentMethod'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                    ->orWhere('billing_email', $user->email);
            })
            ->orderBy('created_at', 'desc')
            ->get();

        // Fallback to demo client subscription in local/sandbox when admin/tester has no personal subscription
        if ($subscriptions->isEmpty() && app()->environment(['local', 'testing', 'staging'])) {
            $subscriptions = ClientSubscription::query()
                ->with(['product', 'license', 'transactions.paymentMethod'])
                ->orderBy('created_at', 'desc')
                ->get();
        }

        $primarySub = $subscriptions->firstWhere('status', ClientSubscription::STATUS_ACTIVE)
            ?? $subscriptions->firstWhere('status', ClientSubscription::STATUS_GRACE_PERIOD)
            ?? $subscriptions->first();

        $invoices = Transaction::query()
            ->with('paymentMethod')
            ->where(function ($q) use ($user, $subscriptions) {
                $q->where('donor_id', $user->id)
                    ->orWhere('donor_email', $user->email);
                if ($subscriptions->isNotEmpty()) {
                    $q->orWhereIn('client_subscription_id', $subscriptions->pluck('id'));
                }
            })
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function (Transaction $tx) {
                return [
                    'id' => $tx->transaction_number,
                    'date' => $tx->created_at?->format('d M Y') ?? '-',
                    'description' => $tx->notes ?: 'Tagihan Langganan',
                    'amount' => (float) $tx->total_amount,
                    'status' => $tx->payment_status,
                    'status_label' => match ($tx->payment_status) {
                        'PAID' => 'Lunas',
                        'PENDING' => 'Belum Dibayar',
                        'EXPIRED' => 'Kedaluwarsa',
                        'FAILED' => 'Gagal',
                        default => $tx->payment_status,
                    },
                    'payment_method' => $tx->paymentMethod?->name ?? $tx->payment_provider_id ?? '-',
                ];
            })
            ->values();

        $words = preg_split('/\s+/', trim((string) $user->name));
        $initials = strtoupper(
            collect($words)->take(2)->map(fn ($w) => mb_substr($w, 0, 1))->implode('')
        ) ?: 'CL';

        $subscriptionPayload = null;
        if ($primarySub) {
            $latestTx = $primarySub->transactions->sortByDesc('created_at')->first();
            $pendingTx = $primarySub->transactions->where('payment_status', 'PENDING')->sortByDesc('created_at')->first();
            $remainingGraceDays = $primarySub->grace_ends_at
                ? max(0, (int) now()->diffInDays($primarySub->grace_ends_at, false))
                : 0;

            $subscriptionPayload = [
                'id' => $primarySub->id,
                'status' => $primarySub->status,
                'plan_name' => $primarySub->product?->name ?? 'Paket Langganan',
                'duration_months' => $primarySub->duration_months,
                'amount' => (float) $primarySub->amount,
                'license_key' => $primarySub->license?->license_key ?? 'BELUM TERBIT',
                'license_status' => $primarySub->license?->status ?? 'PENDING',
                'domain' => $primarySub->license?->bound_domain ?? $primarySub->target_domain,
                'last_verified_at' => $primarySub->license?->last_verified_at?->format('d M Y, H:i') . ($primarySub->license?->last_verified_at ? ' WIB' : ''),
                'expires_at' => $primarySub->expires_at?->format('d M Y'),
                'grace_ends_at' => $primarySub->grace_ends_at?->format('d M Y'),
                'remaining_grace_days' => $remainingGraceDays,
                'payment_method_label' => $latestTx?->paymentMethod?->name ?? $latestTx?->payment_provider_id ?? 'Transfer / Gateway',
                'pending_invoice' => $pendingTx?->transaction_number,
            ];
        }

        return Inertia::render('Client/Billing/Portal', [
            'client' => [
                'initials' => $initials,
                'company_name' => $primarySub?->client_name ?? $user->name,
                'billing_email' => $primarySub?->billing_email ?? $user->email,
                'status' => $primarySub?->status ?? 'PENDING',
            ],
            'subscription' => $subscriptionPayload,
            'invoices' => $invoices,
            'affiliate' => $this->affiliateService->getDashboardSummary($user),
        ]);
    }

    /**
     * Generate a renewal invoice for the client's subscription.
     */
    public function renew(Request $request, ClientSubscription $subscription): RedirectResponse
    {
        $user = $request->user();
        $isOwner = $subscription->user_id === $user->id
            || strcasecmp($subscription->billing_email, $user->email) === 0;

        if (! $isOwner && ! $user->isSuperAdmin() && ! app()->environment(['local', 'testing', 'staging'])) {
            abort(403, 'Anda tidak memiliki akses ke langganan ini.');
        }

        $transaction = $this->checkoutService->createRenewalTransaction($subscription, $user);

        return redirect()->route('client.billing.status', [
            'invoice' => $transaction->transaction_number,
        ]);
    }
}
