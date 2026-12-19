<?php

namespace Modules\Administrator\Services\Dashboard;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use Illuminate\Support\Collection;

class DashboardService
{
    /**
     * Compute real-time KPI metrics from database.
     */
    public function getMetrics(): array
    {
        $revenueTotal = (float) Transaction::where('payment_status', 'PAID')->sum('total_amount');

        $activeOrGraceSubs = ClientSubscription::with('product')
            ->whereIn('status', [
                ClientSubscription::STATUS_ACTIVE,
                ClientSubscription::STATUS_GRACE_PERIOD,
            ])
            ->get();

        $activeDomains = $activeOrGraceSubs->count();
        $proCount = $activeOrGraceSubs->filter(
            fn ($s) => str_starts_with((string) ($s->product?->sku ?? ''), 'PRD-PRO')
        )->count();
        $otherCount = max(0, $activeDomains - $proCount);

        return [
            'revenue_total' => $revenueTotal,
            'active_domains' => $activeDomains,
            'pro_count' => $proCount,
            'other_count' => $otherCount,
            'active_products' => SubscriptionProduct::where('is_active', true)->count(),
            'total_products' => SubscriptionProduct::count(),
            'grace_period_count' => ClientSubscription::where('status', ClientSubscription::STATUS_GRACE_PERIOD)->count(),
            'active_licenses' => ClientLicense::where('status', ClientLicense::STATUS_ACTIVE)->count(),
        ];
    }

    /**
     * Fetch latest subscription & renewal transactions.
     */
    public function getRecentTransactions(int $limit = 6): Collection
    {
        return Transaction::query()
            ->with(['clientSubscription.product', 'paymentMethod'])
            ->latest()
            ->limit($limit)
            ->get()
            ->map(function (Transaction $tx) {
                $sub = $tx->clientSubscription;
                return [
                    'id' => $tx->id,
                    'invoice_number' => $tx->transaction_number,
                    'client' => $sub?->client_name ?? $tx->donor_name,
                    'domain' => $sub?->target_domain ?? '-',
                    'plan' => $sub?->product
                        ? "{$sub->product->name} ({$sub->duration_months} Bln)"
                        : ($tx->notes ?: '-'),
                    'amount' => (float) $tx->total_amount,
                    'method' => $tx->paymentMethod?->name ?? $tx->payment_provider_id ?? '-',
                    'status' => $tx->payment_status,
                ];
            });
    }
}
