<?php

namespace Modules\Administrator\Controllers\Transaction;

use App\Http\Controllers\Controller;
use App\Models\Transaction;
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
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('transactions.view') && ! $user->hasPermissionTo('transactions.read')) {
            abort(403, 'Anda tidak memiliki hak akses (transactions.view) untuk melihat Riwayat Invoice.');
        }

        $filters = $request->only('search', 'payment_status', 'per_page');
        $transactions = $this->transactionService->list($filters);

        return Inertia::render('Admin/Transactions/Index', [
            'transactions' => $transactions,
            'filters' => $filters,
        ]);
    }

    public function markPaid(Request $request, Transaction $transaction): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('transactions.edit') && ! $user->hasPermissionTo('transactions.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (transactions.edit) untuk memverifikasi invoice.');
        }

        $updated = $this->transactionService->markPaid($transaction);

        return redirect()->back()->with('success', "Invoice {$updated->transaction_number} ditandai Lunas dan langganan diaktifkan.");
    }
}
