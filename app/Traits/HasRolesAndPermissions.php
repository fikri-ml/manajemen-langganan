<?php

namespace App\Traits;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

trait HasRolesAndPermissions
{
    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_has_roles');
    }

    /**
     * Check if user is Superadmin (Full Bypass).
     */
    public function isSuperAdmin(): bool
    {
        return $this->roles()->where('is_superadmin', true)->exists();
    }

    /**
     * Get array of all Permission IDs accessible by this user.
     */
    public function getPermissionIds(): array
    {
        if ($this->isSuperAdmin()) {
            return Permission::pluck('id')->toArray();
        }

        $roles = $this->roles()->with('permissions')->get();
        return $roles->flatMap(function ($role) {
            return $role->permissions->pluck('id');
        })->unique()->toArray();
    }

    /**
     * Get array of all Permission names accessible by this user.
     */
    public function getPermissionNames(): array
    {
        if ($this->isSuperAdmin()) {
            return Permission::pluck('name')->toArray();
        }

        $roles = $this->roles()->with('permissions')->get();
        return $roles->flatMap(function ($role) {
            return $role->permissions->pluck('name');
        })->unique()->values()->toArray();
    }

    /**
     * Check if user has specific permission name (e.g. 'donations.verify').
     */
    public function hasPermissionTo(string $permissionName): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->roles()
            ->whereHas('permissions', function ($query) use ($permissionName) {
                $query->where('name', $permissionName);
            })->exists();
    }
}

