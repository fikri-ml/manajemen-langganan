<?php

namespace Modules\Administrator\Controllers\Transaction;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Services\Transaction\TransactionService;

class TransactionController extends Controller
{
    public function __construct(
        protected TransactionService $transactionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user('admin');
        if (! $this->canView($user)) {
            abort(403, 'Anda tidak memiliki hak akses (transactions.view) untuk melihat Riwayat Invoice.');
        }

        $filters = $request->only('search', 'payment_status', 'per_page');
        $transactions = $this->transactionService->list($filters);

        return Inertia::render('Admin/Transactions/Index', [
            'transactions' => $transactions,
            'filters' => $filters,
        ]);
    }

    public function show(Request $request, string $transaction): JsonResponse
    {
        $user = $request->user('admin');
        if (! $this->canView($user)) {
            abort(403, 'Anda tidak memiliki hak akses (transactions.view) untuk melihat detail invoice.');
        }

        $record = Transaction::withTrashed()->findOrFail($transaction);

        return response()->json([
            'invoice' => $this->transactionService->getDetail($record),
        ]);
    }

    public function markPaid(Request $request, Transaction $transaction): JsonResponse|RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canEdit($user)) {
            return $this->unauthorizedResponse($request, 'Anda tidak memiliki hak akses (transactions.edit) untuk memverifikasi invoice.');
        }

        $updated = $this->transactionService->markPaid($transaction, $user);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Invoice {$updated->transaction_number} ditandai Lunas dan langganan diaktifkan.",
                'invoice' => $this->transactionService->getDetail($updated),
            ]);
        }

        return redirect()->back()->with('success', "Invoice {$updated->transaction_number} ditandai Lunas dan langganan diaktifkan.");
    }

    public function cancel(Request $request, Transaction $transaction): JsonResponse|RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canEdit($user)) {
            return $this->unauthorizedResponse($request, 'Anda tidak memiliki hak akses (transactions.edit) untuk membatalkan invoice.');
        }

        $validated = $request->validate([
            'cancel_reason' => ['nullable', 'string', 'max:500'],
        ]);

        $updated = $this->transactionService->cancel(
            $transaction,
            $validated['cancel_reason'] ?? null,
            $user
        );

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Invoice {$updated->transaction_number} berhasil dibatalkan.",
                'invoice' => $this->transactionService->getDetail($updated),
            ]);
        }

        return redirect()->back()->with('success', "Invoice {$updated->transaction_number} berhasil dibatalkan.");
    }

    public function destroy(Request $request, Transaction $transaction): JsonResponse|RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canDelete($user)) {
            return $this->unauthorizedResponse($request, 'Anda tidak memiliki hak akses (transactions.delete) untuk menghapus invoice.');
        }

        $invoiceNumber = $transaction->transaction_number;
        $this->transactionService->softDelete($transaction, $user);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Invoice {$invoiceNumber} berhasil diarsipkan (soft delete).",
            ]);
        }

        return redirect()->back()->with('success', "Invoice {$invoiceNumber} berhasil dihapus (soft delete).");
    }

    public function restore(Request $request, string $transaction): JsonResponse|RedirectResponse
    {
        $user = $request->user('admin');
        if (! $this->canEdit($user)) {
            return $this->unauthorizedResponse($request, 'Anda tidak memiliki hak akses (transactions.edit) untuk memulihkan invoice.');
        }

        $restored = $this->transactionService->restore($transaction, $user);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => "Invoice {$restored->transaction_number} berhasil dipulihkan.",
                'invoice' => $this->transactionService->getDetail($restored),
            ]);
        }

        return redirect()->back()->with('success', "Invoice {$restored->transaction_number} berhasil dipulihkan.");
    }

    protected function unauthorizedResponse(Request $request, string $message): JsonResponse|RedirectResponse
    {
        if ($request->expectsJson()) {
            return response()->json(['message' => $message], 403);
        }

        return redirect()->back()->with('error', $message);
    }

    protected function canView(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->hasPermissionTo('transactions.view')
            || $user->hasPermissionTo('transactions.read');
    }

    protected function canEdit(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->hasPermissionTo('transactions.edit')
            || $user->hasPermissionTo('transactions.update');
    }

    protected function canDelete(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        return $user->isSuperAdmin()
            || $user->hasPermissionTo('transactions.delete');
    }
}
