<?php

namespace Modules\Administrator\Repositories\Profile;

use App\Models\User;

class ProfileRepository
{
    /**
     * Get user profile details with related roles and permissions.
     */
    public function getProfileData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'avatar' => $user->avatar ? (str_starts_with($user->avatar, 'http') || str_starts_with($user->avatar, '/') ? $user->avatar : '/storage/' . ltrim($user->avatar, '/')) : null,
            'role' => $user->role ?? ($user->isSuperAdmin() ? 'Super Admin' : 'Administrator'),
            'status' => $user->status ?? 'Active',
            'is_superadmin' => $user->isSuperAdmin(),
            'roles' => $user->roles()->pluck('name')->toArray(),
            'permission_names' => $user->getPermissionNames(),
            'last_login_at' => $user->last_login_at ? $user->last_login_at->translatedFormat('d M Y, H:i') : null,
            'created_at' => $user->created_at ? $user->created_at->translatedFormat('d M Y') : null,
        ];
    }

    /**
     * Update user profile attributes.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateProfile(User $user, array $data): bool
    {
        return $user->update($data);
    }

    /**
     * Update user password with hashed value.
     */
    public function updatePassword(User $user, string $hashedPassword): bool
    {
        return $user->update([
            'password' => $hashedPassword,
        ]);
    }
}
