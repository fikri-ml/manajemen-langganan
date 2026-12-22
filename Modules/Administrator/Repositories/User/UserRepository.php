<?php

namespace Modules\Administrator\Repositories\User;

use App\Models\Role;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class UserRepository
{
    /**
     * Get paginated or filtered users list with dynamic RBAC roles.
     *
     * @param  array<string, mixed>  $filters
     */
    public function getPaginated(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        $query = User::with('roles');

        if (! auth('admin')->user()?->isSuperAdmin()) {
            $query->whereDoesntHave('roles', function ($rq) {
                $rq->where('is_superadmin', true)->orWhere('slug', 'superadmin');
            })->where(function ($q) {
                $q->whereNull('role')->orWhere('role', '!=', 'Superadmin');
            });
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['role'])) {
            $roleParam = $filters['role'];
            $query->where(function ($q) use ($roleParam) {
                $q->whereHas('roles', function ($rq) use ($roleParam) {
                    $rq->where('roles.id', $roleParam)
                        ->orWhere('roles.name', $roleParam)
                        ->orWhere('roles.slug', $roleParam);
                })->orWhere('role', $roleParam);
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query->latest()->paginate($perPage)->withQueryString();
    }

    /**
     * Find user by ID.
     */
    public function findById(int $id): ?User
    {
        return User::with('roles')->find($id);
    }

    /**
     * Find user by email.
     */
    public function findByEmail(string $email): ?User
    {
        return User::where('email', $email)->first();
    }

    /**
     * Create new admin user and attach RBAC role.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): User
    {
        $roleIdOrName = $data['role'] ?? null;
        
        $user = User::create($data);

        if ($roleIdOrName) {
            $roleObj = is_numeric($roleIdOrName) 
                ? Role::find($roleIdOrName) 
                : Role::where('name', $roleIdOrName)->orWhere('slug', $roleIdOrName)->first();

            if ($roleObj) {
                $user->roles()->sync([$roleObj->id]);
                $user->update(['role' => $roleObj->name]);
            }
        }

        return $user;
    }

    /**
     * Update existing admin user and sync RBAC role.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, array $data): bool
    {
        $roleIdOrName = $data['role'] ?? null;

        if ($roleIdOrName) {
            $roleObj = is_numeric($roleIdOrName) 
                ? Role::find($roleIdOrName) 
                : Role::where('name', $roleIdOrName)->orWhere('slug', $roleIdOrName)->first();

            if ($roleObj) {
                $user->roles()->sync([$roleObj->id]);
                $data['role'] = $roleObj->name;
            }
        }

        return $user->update($data);
    }

    /**
     * Delete user.
     */
    public function delete(User $user): ?bool
    {
        return $user->delete();
    }
}
