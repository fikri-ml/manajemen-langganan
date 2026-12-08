<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $category = (string) $request->input('category', 'all');
        $status = (string) $request->input('status', 'all');

        $query = Product::query();

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $products = $query
            ->latest('updated_at')
            ->latest('id')
            ->get()
            ->map(function (Product $product) {
                return [
                    'id' => $product->id,
                    'sku' => $product->sku,
                    'name' => $product->name,
                    'category' => $product->category,
                    'billing_type' => $product->billing_type,
                    'billing_type_label' => Product::BILLING_TYPES[$product->billing_type] ?? $product->billing_type,
                    'price' => $product->price,
                    'is_unlimited_stock' => $product->is_unlimited_stock,
                    'stock_quota' => $product->stock_quota,
                    'status' => $product->status,
                    'status_label' => Product::STATUSES[$product->status] ?? $product->status,
                    'description' => $product->description,
                    'updated_at_formatted' => $product->updated_at?->format('d M Y') ?? '-',
                ];
            });

        $metrics = [
            'total_products' => Product::count(),
            'active_products' => Product::where('status', 'active')->count(),
            'total_catalog_value' => (int) Product::sum('price'),
        ];

        return Inertia::render('Billing/Products', [
            'products' => $products,
            'metrics' => $metrics,
            'filters' => [
                'search' => $search,
                'category' => $category ?: 'all',
                'status' => $status ?: 'all',
            ],
            'options' => [
                'categories' => Product::CATEGORIES,
                'billing_types' => collect(Product::BILLING_TYPES)
                    ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                    ->values(),
                'statuses' => collect(Product::STATUSES)
                    ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                    ->values(),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateProduct($request);

        $product = Product::create($validated);

        return redirect()
            ->route('billing.products.index')
            ->with('success', "Barang {$product->sku} ({$product->name}) berhasil ditambahkan ke katalog.");
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $this->validateProduct($request, $product);

        $product->update($validated);

        return redirect()
            ->route('billing.products.index')
            ->with('success', "Barang {$product->sku} ({$product->name}) berhasil diperbarui.");
    }

    public function toggleStatus(Product $product): RedirectResponse
    {
        $nextStatus = $product->status === 'active' ? 'inactive' : 'active';
        $product->update(['status' => $nextStatus]);

        $label = Product::STATUSES[$nextStatus] ?? $nextStatus;

        return redirect()
            ->back()
            ->with('success', "Status {$product->sku} diubah menjadi {$label}.");
    }

    public function destroy(Product $product): RedirectResponse
    {
        $sku = $product->sku;
        $name = $product->name;
        $product->delete();

        return redirect()
            ->back()
            ->with('success', "Barang {$sku} ({$name}) telah dihapus dari katalog.");
    }

    private function validateProduct(Request $request, ?Product $product = null): array
    {
        $isUnlimited = $request->boolean('is_unlimited_stock');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'sku' => [
                'required',
                'string',
                'max:64',
                Rule::unique('products', 'sku')->ignore($product?->id),
            ],
            'category' => ['required', Rule::in(Product::CATEGORIES)],
            'billing_type' => ['required', Rule::in(array_keys(Product::BILLING_TYPES))],
            'price' => ['required', 'integer', 'min:0'],
            'is_unlimited_stock' => ['boolean'],
            'stock_quota' => [
                Rule::requiredIf(! $isUnlimited),
                'nullable',
                'integer',
                'min:0',
            ],
            'status' => ['required', Rule::in(array_keys(Product::STATUSES))],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);

        $validated['sku'] = strtoupper(trim($validated['sku']));
        $validated['is_unlimited_stock'] = $isUnlimited;
        $validated['stock_quota'] = $isUnlimited ? null : (int) $validated['stock_quota'];

        return $validated;
    }
}
