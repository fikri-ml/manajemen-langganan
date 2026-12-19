<?php

namespace Modules\Administrator\Controllers\SubscriptionProduct;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionProduct;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\SubscriptionProduct\SubscriptionProductStoreRequest;
use Modules\Administrator\Requests\SubscriptionProduct\SubscriptionProductUpdateRequest;
use Modules\Administrator\Services\SubscriptionProduct\SubscriptionProductService;

class SubscriptionProductController extends Controller
{
    public function __construct(
        protected SubscriptionProductService $productService
    ) {}

    /**
     * Display listing of subscription products.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('products.view') && ! $user->hasPermissionTo('products.read')) {
            abort(403, 'Anda tidak memiliki hak akses (products.view) untuk mengelola Katalog Produk.');
        }

        $filters = $request->only('search', 'category', 'is_active', 'per_page');
        $products = $this->productService->list($filters);
        $stats = $this->productService->getStats();

        return Inertia::render('Admin/Products/Index', [
            'products' => $products,
            'stats' => $stats,
            'categories' => SubscriptionProduct::CATEGORIES,
            'filters' => $filters,
        ]);
    }

    /**
     * Store new subscription product.
     */
    public function store(SubscriptionProductStoreRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('products.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (products.create) untuk menambah produk baru.');
        }

        $this->productService->store($request->validated());

        return redirect()->back()->with('success', 'Produk langganan berhasil ditambahkan.');
    }

    /**
     * Update existing subscription product.
     */
    public function update(SubscriptionProductUpdateRequest $request, SubscriptionProduct $product): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('products.edit') && ! $user->hasPermissionTo('products.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (products.edit) untuk mengubah produk.');
        }

        $this->productService->update($product, $request->validated());

        return redirect()->back()->with('success', 'Produk langganan berhasil diperbarui.');
    }

    /**
     * Toggle active/inactive status of a subscription product.
     */
    public function toggleStatus(Request $request, SubscriptionProduct $product): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('products.edit') && ! $user->hasPermissionTo('products.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (products.edit) untuk mengubah status produk.');
        }

        $updated = $this->productService->toggleStatus($product);
        $label = $updated->is_active ? 'diaktifkan' : 'dinonaktifkan';

        return redirect()->back()->with('success', "Produk {$updated->name} berhasil {$label}.");
    }

    /**
     * Delete subscription product.
     */
    public function destroy(Request $request, SubscriptionProduct $product): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('products.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (products.delete) untuk menghapus produk.');
        }

        $this->productService->delete($product);

        return redirect()->back()->with('success', 'Produk langganan berhasil dihapus.');
    }
}
