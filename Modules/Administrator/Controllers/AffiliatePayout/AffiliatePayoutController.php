<?php

namespace Modules\Administrator\Controllers\AffiliatePayout;

use App\Http\Controllers\Controller;
use App\Models\AffiliatePayout;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Services\AffiliatePayout\AffiliatePayoutAdminService;

class AffiliatePayoutController extends Controller
{
    public function __construct(
        protected AffiliatePayoutAdminService $payoutService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user('admin');
        if (! $this->canView($user)) {
            abort(403, 'Anda tidak memiliki hak akses untuk melihat Pencairan Affiliate.');
        }

        $filters = $request->only('search', 'status', 'per_page');

        return Inertia::render('Admin/AffiliatePayouts/Index', [
            'payouts' => $this->payoutService->list($filters),
            'stats' => $this->payoutService->getStats(),
            'filters' => $filters,
        ]);
    }

    public function markPaid(Request $request, AffiliatePayout $payout): RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canEdit($user)) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses untuk menyetujui pencairan affiliate.');
        }

        $validated = $request->validate([
            'transfer_proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
            'admin_note' => ['nullable', 'string', 'max:500'],
        ], [
            'transfer_proof.mimes' => 'Bukti transfer harus berupa JPG, PNG, WEBP, atau PDF.',
            'transfer_proof.max' => 'Ukuran bukti transfer maksimal 5 MB.',
        ]);

        $updated = $this->payoutService->markAsPaid(
            $payout,
            $user,
            $request->file('transfer_proof'),
            $validated['admin_note'] ?? null
        );

        return redirect()->back()->with('success', "Pencairan {$updated->payout_number} berhasil ditandai Dibayar.");
    }

    public function reject(Request $request, AffiliatePayout $payout): RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canEdit($user)) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses untuk menolak pencairan affiliate.');
        }

        $validated = $request->validate([
            'admin_note' => ['required', 'string', 'min:3', 'max:500'],
        ], [
            'admin_note.required' => 'Alasan penolakan wajib diisi.',
            'admin_note.min' => 'Alasan penolakan minimal 3 karakter.',
        ]);

        $updated = $this->payoutService->reject($payout, $user, $validated['admin_note']);

        return redirect()->back()->with('success', "Pencairan {$updated->payout_number} ditolak dan saldo dikembalikan ke member.");
    }

    protected function canView(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->hasPermissionTo('affiliate-payouts.view')
            || $user->hasPermissionTo('transactions.view')
            || $user->hasPermissionTo('payments.view');
    }

    protected function canEdit(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->hasPermissionTo('affiliate-payouts.edit')
            || $user->hasPermissionTo('affiliate-payouts.approve')
            || $user->hasPermissionTo('transactions.edit')
            || $user->hasPermissionTo('payments.edit');
    }
}
