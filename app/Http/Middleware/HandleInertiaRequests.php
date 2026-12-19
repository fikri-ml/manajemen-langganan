<?php

namespace App\Http\Middleware;

use App\Models\Menu;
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
        $user = $request->user();

        return [
            ...parent::share($request),
            'appName' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'phone' => $user->phone,
                    'avatar' => $user->avatar,
                    'status' => $user->status,
                    'is_superadmin' => $user->isSuperAdmin(),
                    'permissions' => $user->getPermissionIds(),
                    'permission_names' => $user->getPermissionNames(),
                ] : null,
                'menus' => $user ? $this->getNavigationMenus($user) : [],
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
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
