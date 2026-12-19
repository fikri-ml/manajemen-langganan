<?php

namespace Modules\Administrator\Controllers\Role;

use App\Models\Menu;
use App\Models\Permission;
use App\Models\Role;
use App\Services\RoleManagementService;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Inertia\Inertia;
use Inertia\Response;

class RoleController extends Controller
{
    public function __construct(
        protected RoleManagementService $roleService
    ) {}

    /**
     * Display a listing of roles.
     */
    public function index(Request $request): Response
    {
        if (! $request->user()->hasPermissionTo('roles.view')) {
            abort(403, 'Anda tidak memiliki hak akses (roles.view) untuk mengakses halaman Role & Otorisasi.');
        }

        $user = $request->user();

        $adminMenuSlugs = ['rbac-module', 'roles', 'users', 'menus'];
        $query = Role::query()
            ->withCount([
                'permissions' => function ($q) use ($adminMenuSlugs) {
                    $q->whereHas('menu', function ($mq) use ($adminMenuSlugs) {
                        $mq->whereNotIn('slug', $adminMenuSlugs);
                    });
                },
                'users',
            ])
            ->with('creator')
            ->orderBy('is_superadmin', 'desc')
            ->orderBy('is_default', 'desc')
            ->orderBy('id', 'asc');

        if (! $user->isSuperAdmin()) {
            $query->where('is_superadmin', false)->where('slug', '!=', 'superadmin');
        }

        $roles = $query->get();

        return Inertia::render('Admin/Users/RolesIndex', [
            'roles' => $roles,
            'isSuperAdmin' => $user->isSuperAdmin(),
        ]);
    }

    /**
     * Show the form for creating a new role.
     */
    public function create(Request $request): Response
    {
        if (! $request->user()->hasPermissionTo('roles.create')) {
            abort(403, 'Anda tidak memiliki hak akses (roles.create) untuk membuat role baru.');
        }

        $user = $request->user();

        $menuMatrix = Menu::with(['permissions.action'])
            ->orderBy('order', 'asc')
            ->get()
            ->map(function ($menu) {
                return [
                    'id' => $menu->id,
                    'parent_id' => $menu->parent_id,
                    'name' => $menu->name,
                    'slug' => $menu->slug,
                    'permissions' => $menu->permissions->map(function ($perm) {
                        return [
                            'id' => $perm->id,
                            'name' => $perm->name,
                            'action_code' => $perm->action->code,
                            'action_label' => $perm->action->label,
                        ];
                    }),
                ];
            });

        return Inertia::render('Admin/Users/RoleForm', [
            'role' => null,
            'menuMatrix' => $menuMatrix,
            'creatorPermissions' => $user->getPermissionIds(),
            'isSuperAdmin' => $user->isSuperAdmin(),
        ]);
    }

    /**
     * Store a newly created role in storage.
     */
    public function store(Request $request)
    {
        if (! $request->user()->hasPermissionTo('roles.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (roles.create) untuk membuat role baru.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:roles,name',
            'description' => 'nullable|string|max:500',
            'permissions' => 'nullable|array',
            'permissions.*' => 'integer|exists:permissions,id',
        ]);

        $this->roleService->saveRole($request->user(), $validated);

        return redirect()->route('admin.roles.index')->with('success', 'Role baru berhasil ditambahkan.');
    }

    /**
     * Show the form for editing the specified role.
     */
    public function edit(Request $request, Role $role): Response
    {
        if (! $request->user()->hasPermissionTo('roles.edit')) {
            abort(403, 'Anda tidak memiliki hak akses (roles.edit) untuk mengedit role.');
        }

        $user = $request->user();

        $role->load('permissions');

        $menuMatrix = Menu::with(['permissions.action'])
            ->orderBy('order', 'asc')
            ->get()
            ->map(function ($menu) {
                return [
                    'id' => $menu->id,
                    'parent_id' => $menu->parent_id,
                    'name' => $menu->name,
                    'slug' => $menu->slug,
                    'permissions' => $menu->permissions->map(function ($perm) {
                        return [
                            'id' => $perm->id,
                            'name' => $perm->name,
                            'action_code' => $perm->action->code,
                            'action_label' => $perm->action->label,
                        ];
                    }),
                ];
            });

        return Inertia::render('Admin/Users/RoleForm', [
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'is_default' => $role->is_default,
                'is_superadmin' => $role->is_superadmin,
                'permissions' => $role->permissions->pluck('id')->toArray(),
            ],
            'menuMatrix' => $menuMatrix,
            'creatorPermissions' => $user->getPermissionIds(),
            'isSuperAdmin' => $user->isSuperAdmin(),
        ]);
    }

    /**
     * Update the specified role in storage.
     */
    public function update(Request $request, Role $role)
    {
        if (! $request->user()->hasPermissionTo('roles.edit')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (roles.edit) untuk mengedit role.');
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255|unique:roles,name,' . $role->id,
            'description' => 'nullable|string|max:500',
            'permissions' => 'nullable|array',
            'permissions.*' => 'integer|exists:permissions,id',
        ]);

        $this->roleService->saveRole($request->user(), $validated, $role);

        return redirect()->route('admin.roles.index')->with('success', 'Role berhasil diperbarui.');
    }

    /**
     * Remove the specified role from storage.
     */
    public function destroy(Request $request, Role $role)
    {
        if (! $request->user()->hasPermissionTo('roles.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (roles.delete) untuk menghapus role.');
        }

        if ($role->is_default || $role->is_superadmin) {
            return redirect()->back()->with('error', 'Role bawaan sistem tidak dapat dihapus.');
        }

        $role->delete();

        return redirect()->route('admin.roles.index')->with('success', 'Role berhasil dihapus.');
    }
}

