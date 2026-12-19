<?php

namespace Modules\Administrator\Controllers\Menu;

use App\Http\Controllers\Controller;
use App\Models\Menu;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\Menu\MenuStoreRequest;
use Modules\Administrator\Requests\Menu\MenuUpdateRequest;
use Modules\Administrator\Services\Menu\MenuService;

class MenuController extends Controller
{
    public function __construct(
        protected MenuService $menuService
    ) {}

    /**
     * Display listing of menus.
     */
    public function index(Request $request): Response
    {
        if (! $request->user()->hasPermissionTo('menus.view')) {
            abort(403, 'Anda tidak memiliki hak akses (menus.view) untuk mengakses halaman Kelola Master Menu.');
        }

        $filters = $request->only('search', 'per_page');
        $menus = $this->menuService->list($filters);
        $parentMenus = $this->menuService->getParents();

        return Inertia::render('Admin/Menus/Index', [
            'menus' => $menus,
            'parentMenus' => $parentMenus,
            'filters' => $filters,
        ]);
    }

    /**
     * Store new menu.
     */
    public function store(MenuStoreRequest $request): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('menus.create')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (menus.create) untuk menambah menu baru.');
        }

        $this->menuService->store($request->validated());

        return redirect()->back()->with('success', 'Menu baru dan hak akses CRUD berhasil ditambahkan.');
    }

    /**
     * Update existing menu.
     */
    public function update(MenuUpdateRequest $request, Menu $menu): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('menus.edit')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (menus.edit) untuk memperbarui data menu.');
        }

        $this->menuService->update($menu, $request->validated());

        return redirect()->back()->with('success', 'Data menu berhasil diperbarui.');
    }

    /**
     * Delete menu.
     */
    public function destroy(Request $request, Menu $menu): RedirectResponse
    {
        if (! $request->user()->hasPermissionTo('menus.delete')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (menus.delete) untuk menghapus menu.');
        }

        if ($menu->children()->count() > 0) {
            return redirect()->back()->with('error', 'Menu tidak dapat dihapus karena masih memiliki sub-menu.');
        }

        $this->menuService->delete($menu);

        return redirect()->back()->with('success', 'Menu berhasil dihapus.');
    }
}

