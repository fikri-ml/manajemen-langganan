<?php

namespace Modules\Administrator\Controllers\Payment;

use App\Http\Controllers\Controller;
use App\Models\PaymentBank;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\Payment\Bank\BankStoreRequest;
use Modules\Administrator\Requests\Payment\Bank\BankUpdateRequest;
use Modules\Administrator\Requests\Payment\Category\CategoryStoreRequest;
use Modules\Administrator\Requests\Payment\Category\CategoryUpdateRequest;
use Modules\Administrator\Requests\Payment\Method\PaymentMethodStoreRequest;
use Modules\Administrator\Requests\Payment\Method\PaymentMethodUpdateRequest;
use Modules\Administrator\Requests\Payment\Provider\PaymentProviderUpdateRequest;
use Modules\Administrator\Services\Payment\BankService;
use Modules\Administrator\Services\Payment\CategoryService;
use Modules\Administrator\Services\Payment\PaymentMethodService;
use Modules\Administrator\Services\Payment\PaymentProviderService;
use Modules\Administrator\Services\Payment\PaymentService;

class PaymentController extends Controller
{
    public function __construct(
        protected PaymentService $service,
        protected BankService $bankService,
        protected CategoryService $categoryService,
        protected PaymentMethodService $methodService,
        protected PaymentProviderService $providerService
    ) {}

    /**
     * Display Payment Gateway & Routing Settings Page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.view') && ! $user->hasPermissionTo('payments.read')) {
            abort(403, 'Anda tidak memiliki hak akses (payments.view) untuk mengakses Sistem Pembayaran.');
        }

        $categories = $this->categoryService->getCategoriesWithMethods();
        $providers = $this->providerService->getAllProviders();
        $methods = $this->methodService->getAllMethods();
        $banks = $this->bankService->getAllBanks();

        $baseUrl = url('/');
        $webhookUrls = [
            'MOOTA' => $baseUrl . '/api/v1/payments/callback/moota',
            'TRIPAY' => $baseUrl . '/api/v1/payments/callback/tripay',
            'DOKU' => $baseUrl . '/api/v1/payments/callback/doku',
            'MIDTRANS' => $baseUrl . '/api/v1/payments/callback/midtrans',
        ];

        $canCreate = $user && ($user->isSuperAdmin() || $user->hasPermissionTo('payments.create'));
        $canEdit = $user && ($user->isSuperAdmin() || $user->hasPermissionTo('payments.edit') || $user->hasPermissionTo('payments.update'));
        $canDelete = $user && ($user->isSuperAdmin() || $user->hasPermissionTo('payments.delete'));

        return Inertia::render('Admin/Payments/Index', [
            'categories' => $categories,
            'providers' => $providers,
            'methods' => $methods,
            'banks' => $banks,
            'webhookUrls' => $webhookUrls,
            'canCreate' => $canCreate,
            'canEdit' => $canEdit,
            'canDelete' => $canDelete,
        ]);
    }

    /**
     * Store Master Bank.
     */
    public function storeBank(BankStoreRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.create) untuk menambah Master Bank.');
        }

        $bank = $this->bankService->storeBank($request->validated());

        return redirect()->back()->with('success', 'Master Bank "' . $bank->name . '" berhasil ditambahkan.');
    }

    /**
     * Update Master Bank.
     */
    public function updateBank(BankUpdateRequest $request, PaymentBank $bank): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.edit') && ! $user->hasPermissionTo('payments.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.edit) untuk mengubah Master Bank.');
        }

        $this->bankService->updateBank($bank, $request->validated());

        return redirect()->back()->with('success', 'Master Bank "' . $bank->name . '" berhasil diperbarui.');
    }

    /**
     * Delete Master Bank.
     */
    public function destroyBank(Request $request, PaymentBank $bank): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.delete) untuk menghapus Master Bank.');
        }

        $name = $bank->name;
        $this->bankService->deleteBank($bank);

        return redirect()->back()->with('success', 'Master Bank "' . $name . '" telah dihapus.');
    }

    /**
     * Update Provider API Credentials & Settings.
     */
    public function updateProvider(PaymentProviderUpdateRequest $request, PaymentProvider $provider): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.edit') && ! $user->hasPermissionTo('payments.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.edit) untuk mengubah konfigurasi provider.');
        }

        $this->providerService->updateProvider($provider, $request->validated());

        return redirect()->back()->with('success', 'Konfigurasi provider payment "' . $provider->name . '" berhasil diperbarui.');
    }

    /**
     * Store new Payment Method.
     */
    public function storeMethod(PaymentMethodStoreRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.create) untuk menambah metode pembayaran baru.');
        }

        $method = $this->methodService->storeMethod($request->validated());

        return redirect()->back()->with('success', 'Metode pembayaran "' . $method->name . '" berhasil ditambahkan.');
    }

    /**
     * Update existing Payment Method & Routing.
     */
    public function updateMethod(PaymentMethodUpdateRequest $request, PaymentMethod $method): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.edit') && ! $user->hasPermissionTo('payments.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.edit) untuk mengubah metode pembayaran.');
        }

        $this->methodService->updateMethod($method, $request->validated());

        return redirect()->back()->with('success', 'Metode pembayaran "' . $method->name . '" berhasil diperbarui.');
    }

    /**
     * Delete Payment Method.
     */
    public function destroyMethod(Request $request, PaymentMethod $method): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.delete) untuk menghapus metode pembayaran.');
        }

        $name = $method->name;
        $this->methodService->deleteMethod($method);

        return redirect()->back()->with('success', 'Metode pembayaran "' . $name . '" telah dihapus.');
    }

    /**
     * Store new Payment Category.
     */
    public function storeCategory(CategoryStoreRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.create) untuk menambah kategori pembayaran.');
        }

        $category = $this->categoryService->storeCategory($request->validated());

        return redirect()->back()->with('success', 'Kategori Pembayaran "' . $category->name . '" berhasil ditambahkan.');
    }

    /**
     * Update existing Payment Category.
     */
    public function updateCategory(CategoryUpdateRequest $request, PaymentCategory $category): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.edit') && ! $user->hasPermissionTo('payments.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.edit) untuk mengubah kategori pembayaran.');
        }

        $this->categoryService->updateCategory($category, $request->validated());

        return redirect()->back()->with('success', 'Kategori Pembayaran "' . $category->name . '" berhasil diperbarui.');
    }

    /**
     * Delete Payment Category.
     */
    public function destroyCategory(Request $request, PaymentCategory $category): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('payments.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (payments.delete) untuk menghapus kategori pembayaran.');
        }

        $name = $category->name;
        $this->categoryService->deleteCategory($category);

        return redirect()->back()->with('success', 'Kategori Pembayaran "' . $name . '" telah dihapus.');
    }
}
