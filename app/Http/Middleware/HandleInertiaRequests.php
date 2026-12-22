<?php

namespace App\Http\Middleware;

use App\Models\Menu;
use App\Services\Client\CartService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $isAdminRoute = $request->is('dns-admin', 'dns-admin/*');
        $adminUser = $request->user('admin');
        $memberUser = $request->user('web');

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'auth' => [
                'user' => $isAdminRoute
                    ? ($adminUser ? $this->formatUser($adminUser, true) : null)
                    : ($memberUser ? $this->formatUser($memberUser, false) : null),
                'admin' => $adminUser ? $this->formatUser($adminUser, true) : null,
                'member' => $memberUser ? $this->formatUser($memberUser, false) : null,
                'menus' => ($isAdminRoute && $adminUser) ? $this->getNavigationMenus($adminUser) : [],
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'cart' => fn () => $this->resolveSharedCart($request),
        ];
    }

    /**
     * Format user payload for Inertia shared auth props.
     */
    protected function formatUser($user, bool $includeRbac): array
    {
        $payload = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'phone' => $user->phone,
            'avatar' => $user->avatar,
            'status' => $user->status,
        ];

        if ($includeRbac) {
            $payload['is_superadmin'] = $user->isSuperAdmin();
            $payload['permissions'] = $user->getPermissionIds();
            $payload['permission_names'] = $user->getPermissionNames();
        }

        return $payload;
    }

    /**
     * Share client cart summary on public/client routes.
     */
    protected function resolveSharedCart(Request $request): array
    {
        if ($request->is('dns-admin', 'dns-admin/*')) {
            return [
                'id' => null,
                'items_count' => 0,
                'total_qty' => 0,
                'subtotal_amount' => 0.0,
                'items' => [],
            ];
        }

        try {
            $cartService = app(CartService::class);
            $cart = $cartService->findCart($request->user('web'), $request->session()->getId());

            return $cartService->formatCart($cart);
        } catch (\Throwable) {
            return [
                'id' => null,
                'items_count' => 0,
                'total_qty' => 0,
                'subtotal_amount' => 0.0,
                'items' => [],
            ];
        }
    }

    /**
     * Retrieve dynamic navigation menus accessible by the given user.
     */
    protected function getNavigationMenus($user): array
    {
        $rootMenus = Menu::with(['children' => function ($q) {
            $q->where('is_active', true)->orderBy('order', 'asc');
        }, 'permissions.action', 'children.permissions.action'])
        ->whereNull('parent_id')
        ->where('is_active', true)
        ->orderBy('order', 'asc')
        ->get();

        if ($user->isSuperAdmin()) {
            return $rootMenus->toArray();
        }

        $userPermissionIds = $user->getPermissionIds();

        $filtered = $rootMenus->filter(function ($menu) use ($userPermissionIds) {
            // Find the 'view' permission ID for this root menu
            $viewPermission = $menu->permissions->first(fn ($p) => $p->action && $p->action->code === 'view');
            $hasParentViewAccess = $viewPermission ? in_array($viewPermission->id, $userPermissionIds) : false;

            $validChildren = $menu->children->filter(function ($child) use ($userPermissionIds) {
                $childViewPerm = $child->permissions->first(fn ($p) => $p->action && $p->action->code === 'view');
                return $childViewPerm 
                    ? in_array($childViewPerm->id, $userPermissionIds)
                    : count(array_intersect($child->permissions->pluck('id')->toArray(), $userPermissionIds)) > 0;
            });

            if ($hasParentViewAccess || $validChildren->count() > 0) {
                $menu->setRelation('children', $validChildren->values());
                return true;
            }

            return false;
        });

        return $filtered->values()->toArray();
    }
}
