<?php

namespace App\Services\Client;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\SubscriptionProduct;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class CartService
{
    public const VALID_DURATIONS = [1, 3, 6, 12];

    public function normalizeDuration(int|string|null $duration): int
    {
        $val = (int) $duration;

        return in_array($val, self::VALID_DURATIONS, true) ? $val : 1;
    }

    public function getPriceForDuration(SubscriptionProduct $product, int $months): float
    {
        return match ($months) {
            3 => (float) $product->price_3_months,
            6 => (float) $product->price_6_months,
            12 => (float) $product->price_12_months,
            default => (float) $product->price_1_month,
        };
    }

    public function findCart(?User $user, string $sessionId): ?Cart
    {
        if ($user) {
            return Cart::query()
                ->with(['items.product'])
                ->where('user_id', $user->id)
                ->first();
        }

        if ($sessionId === '') {
            return null;
        }

        return Cart::query()
            ->with(['items.product'])
            ->whereNull('user_id')
            ->where('session_id', $sessionId)
            ->first();
    }

    public function getOrCreateCart(?User $user, string $sessionId): Cart
    {
        if ($user) {
            return Cart::firstOrCreate(
                ['user_id' => $user->id],
                ['session_id' => $sessionId]
            );
        }

        return Cart::firstOrCreate(
            ['user_id' => null, 'session_id' => $sessionId]
        );
    }

    public function addItem(
        Cart $cart,
        SubscriptionProduct $product,
        int $durationMonths = 1,
        int $qty = 1
    ): CartItem {
        $months = $this->normalizeDuration($durationMonths);
        $qty = max(1, $qty);
        $unitPrice = $this->getPriceForDuration($product, $months);
        $setupFee = (float) ($product->setup_fee ?? 0);

        return DB::transaction(function () use ($cart, $product, $months, $qty, $unitPrice, $setupFee) {
            $existing = CartItem::query()
                ->where('cart_id', $cart->id)
                ->where('subscription_product_id', $product->id)
                ->where('duration_months', $months)
                ->lockForUpdate()
                ->first();

            $newQty = $existing ? ($existing->qty + $qty) : $qty;
            $subtotal = ($unitPrice + $setupFee) * $newQty;

            if ($existing) {
                $existing->update([
                    'qty' => $newQty,
                    'unit_price' => $unitPrice,
                    'setup_fee' => $setupFee,
                    'subtotal' => $subtotal,
                ]);

                return $existing->fresh(['product']);
            }

            return CartItem::create([
                'cart_id' => $cart->id,
                'subscription_product_id' => $product->id,
                'duration_months' => $months,
                'qty' => $newQty,
                'unit_price' => $unitPrice,
                'setup_fee' => $setupFee,
                'subtotal' => $subtotal,
            ])->load('product');
        });
    }

    public function updateItem(
        Cart $cart,
        CartItem $item,
        ?int $qty = null,
        ?int $durationMonths = null
    ): CartItem {
        return DB::transaction(function () use ($cart, $item, $qty, $durationMonths) {
            $item = CartItem::query()
                ->with('product')
                ->where('id', $item->id)
                ->where('cart_id', $cart->id)
                ->lockForUpdate()
                ->firstOrFail();

            $product = $item->product;
            $targetMonths = $durationMonths !== null
                ? $this->normalizeDuration($durationMonths)
                : $item->duration_months;
            $targetQty = $qty !== null ? max(1, $qty) : $item->qty;

            $unitPrice = $this->getPriceForDuration($product, $targetMonths);
            $setupFee = (float) ($product->setup_fee ?? 0);

            if ($targetMonths !== $item->duration_months) {
                $collision = CartItem::query()
                    ->where('cart_id', $cart->id)
                    ->where('subscription_product_id', $item->subscription_product_id)
                    ->where('duration_months', $targetMonths)
                    ->where('id', '!=', $item->id)
                    ->lockForUpdate()
                    ->first();

                if ($collision) {
                    $mergedQty = $collision->qty + $targetQty;
                    $collision->update([
                        'qty' => $mergedQty,
                        'unit_price' => $unitPrice,
                        'setup_fee' => $setupFee,
                        'subtotal' => ($unitPrice + $setupFee) * $mergedQty,
                    ]);
                    $item->delete();

                    return $collision->fresh(['product']);
                }
            }

            $item->update([
                'duration_months' => $targetMonths,
                'qty' => $targetQty,
                'unit_price' => $unitPrice,
                'setup_fee' => $setupFee,
                'subtotal' => ($unitPrice + $setupFee) * $targetQty,
            ]);

            return $item->fresh(['product']);
        });
    }

    public function removeItem(Cart $cart, CartItem $item): void
    {
        CartItem::query()
            ->where('id', $item->id)
            ->where('cart_id', $cart->id)
            ->delete();
    }

    public function clearCart(Cart $cart): void
    {
        $cart->items()->delete();
    }

    public function mergeGuestCartToUser(string $guestSessionId, User $user): void
    {
        if ($guestSessionId === '') {
            return;
        }

        $guestCart = Cart::query()
            ->with(['items.product'])
            ->whereNull('user_id')
            ->where('session_id', $guestSessionId)
            ->first();

        if (! $guestCart || $guestCart->items->isEmpty()) {
            $guestCart?->delete();

            return;
        }

        DB::transaction(function () use ($guestCart, $user, $guestSessionId) {
            $userCart = $this->getOrCreateCart($user, $guestSessionId);

            foreach ($guestCart->items as $guestItem) {
                if (! $guestItem->product || ! $guestItem->product->is_active) {
                    continue;
                }

                $this->addItem(
                    $userCart,
                    $guestItem->product,
                    $guestItem->duration_months,
                    $guestItem->qty
                );
            }

            $guestCart->items()->delete();
            $guestCart->delete();
        });
    }

    public function formatCart(?Cart $cart): array
    {
        if (! $cart) {
            return [
                'id' => null,
                'items_count' => 0,
                'total_qty' => 0,
                'subtotal_amount' => 0.0,
                'items' => [],
            ];
        }

        $cart->loadMissing(['items.product']);

        $items = $cart->items
            ->filter(fn (CartItem $item) => $item->product !== null)
            ->map(function (CartItem $item) {
                $product = $item->product;
                $unitPrice = $this->getPriceForDuration($product, $item->duration_months);
                $setupFee = (float) ($product->setup_fee ?? 0);
                $subtotal = ($unitPrice + $setupFee) * $item->qty;

                return [
                    'id' => $item->id,
                    'subscription_product_id' => $product->id,
                    'product_slug' => $product->slug,
                    'product_name' => $product->name,
                    'product_category' => $product->category,
                    'duration_months' => (int) $item->duration_months,
                    'qty' => (int) $item->qty,
                    'unit_price' => $unitPrice,
                    'setup_fee' => $setupFee,
                    'subtotal' => $subtotal,
                    'prices' => [
                        1 => (float) $product->price_1_month,
                        3 => (float) $product->price_3_months,
                        6 => (float) $product->price_6_months,
                        12 => (float) $product->price_12_months,
                    ],
                ];
            })
            ->values();

        return [
            'id' => $cart->id,
            'items_count' => $items->count(),
            'total_qty' => (int) $items->sum('qty'),
            'subtotal_amount' => (float) $items->sum('subtotal'),
            'items' => $items->all(),
        ];
    }
}
