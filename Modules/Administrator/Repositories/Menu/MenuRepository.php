<?php

namespace Modules\Administrator\Repositories\Menu;

use App\Models\Menu;
use App\Services\PermissionGeneratorService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class MenuRepository
{
    /**
     * Get paginated or filtered menus list with parent relationship and permissions count.
     *
     * @param array<string, mixed> $filters
     */
    public function getPaginated(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        $query = Menu::with(['parent', 'permissions.action', 'children'])
            ->withCount(['permissions', 'children']);

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('route', 'like', "%{$search}%");
            });
        }

        return $query->orderBy('parent_id', 'asc')
            ->orderBy('order', 'asc')
            ->orderBy('id', 'asc')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Get parent menus only (for dropdown options).
     */
    public function getParents(): Collection
    {
        return Menu::whereNull('parent_id')
            ->orderBy('order', 'asc')
            ->orderBy('name', 'asc')
            ->get();
    }

    /**
     * Create a new menu and auto-generate default CRUD permissions.
     *
     * @param array<string, mixed> $data
     */
    public function create(array $data): Menu
    {
        if (empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $menu = Menu::create($data);

        // Auto-generate standard CRUD permissions for the new menu
        PermissionGeneratorService::generateForMenu($menu);

        return $menu;
    }

    /**
     * Update existing menu.
     *
     * @param array<string, mixed> $data
     */
    public function update(Menu $menu, array $data): bool
    {
        if (empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        return $menu->update($data);
    }

    /**
     * Delete menu.
     */
    public function delete(Menu $menu): ?bool
    {
        return $menu->delete();
    }
}
