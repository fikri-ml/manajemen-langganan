<?php

namespace Modules\Administrator\Controllers\ClientSubscription;

use App\Http\Controllers\Controller;
use App\Models\ClientSubscription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Services\ClientSubscription\ClientSubscriptionService;

class ClientSubscriptionController extends Controller
{
    public function __construct(
        protected ClientSubscriptionService $subscriptionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('subscriptions.view') && ! $user->hasPermissionTo('subscriptions.read')) {
            abort(403, 'Anda tidak memiliki hak akses (subscriptions.view) untuk melihat Data Langganan.');
        }

        $filters = $request->only('search', 'status', 'per_page');
        $subscriptions = $this->subscriptionService->list($filters);

        return Inertia::render('Admin/Subscriptions/Index', [
            'subscriptions' => $subscriptions,
            'filters' => $filters,
        ]);
    }

    public function updateStatus(Request $request, ClientSubscription $subscription): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('subscriptions.edit') && ! $user->hasPermissionTo('subscriptions.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (subscriptions.edit) untuk mengubah status langganan.');
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([
                ClientSubscription::STATUS_ACTIVE,
                ClientSubscription::STATUS_GRACE_PERIOD,
                ClientSubscription::STATUS_SUSPENDED,
                ClientSubscription::STATUS_EXPIRED,
            ])],
        ]);

        $updated = $this->subscriptionService->updateStatus($subscription, $validated['status']);

        return redirect()->back()->with('success', "Status langganan {$updated->target_domain} diubah menjadi {$updated->status}.");
    }
}
