<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\SubscriptionProduct;
use App\Services\Client\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function __construct(
        protected CartService $cartService
    ) {}

    public function index(Request $request): Response|JsonResponse
    {
        $cart = $this->cartService->findCart($request->user(), $request->session()->getId());
        $formatted = $this->cartService->formatCart($cart);

        if ($request->expectsJson()) {
            return response()->json(['cart' => $formatted]);
        }

        return Inertia::render('Client/Billing/Cart', [
            'cart' => $formatted,
        ]);
    }

    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'subscription_product_id' => 'required|exists:subscription_products,id',
            'duration_months' => 'nullable|integer|in:1,3,6,12',
            'qty' => 'nullable|integer|min:1|max:50',
            'redirect_to_checkout' => 'nullable|boolean',
        ], [
            'subscription_product_id.required' => 'Produk wajib dipilih.',
            'subscription_product_id.exists' => 'Produk tidak ditemukan.',
            'duration_months.in' => 'Durasi harus 1, 3, 6, atau 12 bulan.',
        ]);

        $product = SubscriptionProduct::query()
            ->where('id', $validated['subscription_product_id'])
            ->where('is_active', true)
            ->firstOrFail();

        $cart = $this->cartService->getOrCreateCart($request->user(), $request->session()->getId());
        $item = $this->cartService->addItem(
            $cart,
            $product,
            (int) ($validated['duration_months'] ?? 1),
            (int) ($validated['qty'] ?? 1)
        );

        $formatted = $this->cartService->formatCart($cart->fresh(['items.product']));

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Produk ditambahkan ke keranjang.',
                'item_id' => $item->id,
                'cart' => $formatted,
            ], 201);
        }

        if (! empty($validated['redirect_to_checkout']) && $request->user()) {
            return redirect()->route('client.billing.checkout');
        }

        return redirect()->back()->with('success', "{$product->name} ditambahkan ke keranjang.");
    }

    public function update(Request $request, CartItem $cartItem): RedirectResponse|JsonResponse
    {
        $cart = $this->cartService->getOrCreateCart($request->user(), $request->session()->getId());

        if ($cartItem->cart_id !== $cart->id) {
            abort(403, 'Anda tidak memiliki akses ke item keranjang ini.');
        }

        $validated = $request->validate([
            'qty' => 'nullable|integer|min:1|max:50',
            'duration_months' => 'nullable|integer|in:1,3,6,12',
        ], [
            'qty.min' => 'Jumlah minimal 1.',
            'duration_months.in' => 'Durasi harus 1, 3, 6, atau 12 bulan.',
        ]);

        $this->cartService->updateItem(
            $cart,
            $cartItem,
            isset($validated['qty']) ? (int) $validated['qty'] : null,
            isset($validated['duration_months']) ? (int) $validated['duration_months'] : null
        );

        $formatted = $this->cartService->formatCart($cart->fresh(['items.product']));

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Item keranjang diperbarui.',
                'cart' => $formatted,
            ]);
        }

        return redirect()->back()->with('success', 'Keranjang diperbarui.');
    }

    public function destroy(Request $request, CartItem $cartItem): RedirectResponse|JsonResponse
    {
        $cart = $this->cartService->getOrCreateCart($request->user(), $request->session()->getId());

        if ($cartItem->cart_id !== $cart->id) {
            abort(403, 'Anda tidak memiliki akses ke item keranjang ini.');
        }

        $this->cartService->removeItem($cart, $cartItem);
        $formatted = $this->cartService->formatCart($cart->fresh(['items.product']));

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Item dihapus dari keranjang.',
                'cart' => $formatted,
            ]);
        }

        return redirect()->back()->with('success', 'Item dihapus dari keranjang.');
    }

    public function clear(Request $request): RedirectResponse|JsonResponse
    {
        $cart = $this->cartService->findCart($request->user(), $request->session()->getId());

        if ($cart) {
            $this->cartService->clearCart($cart);
        }

        $formatted = $this->cartService->formatCart($cart?->fresh(['items.product']));

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Keranjang dikosongkan.',
                'cart' => $formatted,
            ]);
        }

        return redirect()->back()->with('success', 'Keranjang dikosongkan.');
    }
}
