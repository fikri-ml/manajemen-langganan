<?php

namespace Modules\Administrator\Controllers\User;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\User\UserStoreRequest;
use Modules\Administrator\Requests\User\UserUpdateRequest;
use Modules\Administrator\Services\User\UserService;

class UserController extends Controller
{
    public function __construct(
        protected UserService $userService
    ) {}

    /**
     * Display listing of admin users.
     */
    public function index(Request $request): Response
    {
        if (! $request->user()->hasPermissionTo('users.view')) {
            abort(403, 'Anda tidak memiliki hak akses (users.view) untuk mengakses halaman User Management.');
        }

        $filters = $request->only('search', 'role', 'status', 'per_page');
        $users = $this->userService->list($filters);

        // Fetch dynamic roles from DB
        $rolesQuery = Role::query();
        if (! $request->user()->isSuperAdmin()) {
            $rolesQuery->where('is_superadmin', false)->where('slug', '!=', 'superadmin');
        }
        $roles = $rolesQuery->orderBy('name', 'asc')->get(['id', 'name', 'slug', 'description', 'is_superadmin', 'is_default']);

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => $filters,
            'roles' => $roles,
        ]);
    }

    /**
     * Store new admin user.
     */
    public function store(UserStoreRequest $request): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('users.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (users.create) untuk menambah user baru.');
        }

        $this->userService->store($request->validated());

        return redirect()->back()->with('success', 'User administrator berhasil ditambahkan.');
    }

    /**
     * Update existing admin user.
     */
    public function update(UserUpdateRequest $request, User $user): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('users.edit')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (users.edit) untuk memperbarui data user.');
        }

        $this->userService->update($user, $request->validated());

        return redirect()->back()->with('success', 'Data user berhasil diperbarui.');
    }

    /**
     * Delete admin user.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('users.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (users.delete) untuk menghapus user.');
        }

        if ($user->id === $request->user('admin')?->id) {
            return redirect()->back()->with('error', 'Anda tidak dapat menghapus akun Anda sendiri.');
        }

        if ($user->isSuperAdmin()) {
            return redirect()->back()->with('error', 'Akun pengguna dengan akses Superadmin tidak dapat dihapus.');
        }

        $this->userService->delete($user);

        return redirect()->back()->with('success', 'User administrator berhasil dihapus.');
    }
}

