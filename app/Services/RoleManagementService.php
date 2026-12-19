<?php

namespace App\Services;

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RoleManagementService
{
    /**
     * Save or update a Role with Delegated Subset Rules.
     */
    public function saveRole(User $creator, array $data, ?Role $role = null): Role
    {
        return DB::transaction(function () use ($creator, $data, $role) {
            $requestedPermissionIds = array_map('intval', $data['permissions'] ?? []);

            // RULE 4: DELEGATED SUBSET VALIDATION (COMPULSORY)
            if (!$creator->isSuperAdmin()) {
                $creatorPermissions = $creator->getPermissionIds();
                
                // Find requested permission IDs that creator DOES NOT possess
                $unauthorizedPermissions = array_diff($requestedPermissionIds, $creatorPermissions);

                if (!empty($unauthorizedPermissions)) {
                    throw ValidationException::withMessages([
                        'permissions' => ['Privilege Escalation Detected: Anda tidak dapat memberikan hak akses yang tidak Anda miliki.']
                    ]);
                }
            }

            if (!$role) {
                $role = new Role();
                $role->created_by_user_id = $creator->id;
            }

            // Prevent editing protected default role by non-superadmin
            if ($role->is_default && !$creator->isSuperAdmin()) {
                throw ValidationException::withMessages([
                    'role' => ['Hanya Superadmin yang dapat mengubah role bawaan sistem.']
                ]);
            }

            $beforeData = $role->exists ? [
                'name' => $role->name,
                'permissions' => $role->permissions()->pluck('permissions.id')->toArray(),
            ] : null;

            $role->name = $data['name'];
            $role->slug = Str::slug($data['name']);
            $role->description = $data['description'] ?? null;
            $role->save();

            // Sync permissions
            $role->permissions()->sync($requestedPermissionIds);

            // Trigger Revocation Cascade Pruning for child roles
            $this->pruneChildRolesPermissions($role);

            // Record Audit Log
            AuditLogService::log(
                action: $role->wasRecentlyCreated ? 'role.create' : 'role.update',
                module: 'Role & Permission',
                description: "Role {$role->name} " . ($role->wasRecentlyCreated ? "dibuat" : "diperbarui") . " oleh {$creator->name}",
                before: $beforeData,
                after: [
                    'name' => $role->name,
                    'permissions_count' => count($requestedPermissionIds)
                ]
            );

            return $role;
        });
    }

    /**
     * Prune permissions on child roles if parent role's permissions are revoked.
     */
    protected function pruneChildRolesPermissions(Role $parentRole): void
    {
        // Find users with this parent role
        $usersWithRole = $parentRole->users()->pluck('users.id');
        if ($usersWithRole->isEmpty()) {
            return;
        }

        // Find roles created by those users
        $childRoles = Role::whereIn('created_by_user_id', $usersWithRole)->get();

        $parentPermissionIds = $parentRole->permissions()->pluck('permissions.id')->toArray();

        foreach ($childRoles as $childRole) {
            $childPermissions = $childRole->permissions()->pluck('permissions.id')->toArray();
            $validPermissions = array_intersect($childPermissions, $parentPermissionIds);
            
            $childRole->permissions()->sync($validPermissions);
        }
    }
}
