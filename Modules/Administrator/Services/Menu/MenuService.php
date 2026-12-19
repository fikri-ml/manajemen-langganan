<?php

namespace Modules\Administrator\Services\Menu;

use App\Models\Menu;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Modules\Administrator\Repositories\Menu\MenuRepository;

class MenuService
{
    public function __construct(
        protected MenuRepository $menuRepository
    ) {}

    /**
     * List menus with pagination.
     *
     * @param array<string, mixed> $filters
     */
    public function list(array $filters = []): LengthAwarePaginator
    {
        $perPage = isset($filters['per_page']) && is_numeric($filters['per_page']) ? (int) $filters['per_page'] : 10;
        return $this->menuRepository->getPaginated($filters, $perPage);
    }

    /**
     * Get parent menus for select dropdown.
     */
    public function getParents(): Collection
    {
        return $this->menuRepository->getParents();
    }

    /**
     * Store a new menu.
     *
     * @param array<string, mixed> $data
     */
    public function store(array $data): Menu
    {
        return $this->menuRepository->create($data);
    }

    /**
     * Update an existing menu.
     *
     * @param array<string, mixed> $data
     */
    public function update(Menu $menu, array $data): bool
    {
        return $this->menuRepository->update($menu, $data);
    }

    /**
     * Delete menu.
     */
    public function delete(Menu $menu): ?bool
    {
        return $this->menuRepository->delete($menu);
    }
}
