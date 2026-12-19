<?php

namespace Modules\Administrator\Services\Profile;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Modules\Administrator\Repositories\Profile\ProfileRepository;

class ProfileService
{
    public function __construct(
        protected ProfileRepository $profileRepository
    ) {}

    /**
     * Get user profile data.
     */
    public function getProfile(User $user): array
    {
        return $this->profileRepository->getProfileData($user);
    }

    /**
     * Update user profile information including avatar processing.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateProfile(User $user, array $data, ?UploadedFile $avatarFile = null): bool
    {
        $updateData = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
        ];

        // Process avatar upload if provided
        if ($avatarFile) {
            // Delete old avatar if present in storage
            if ($user->avatar && !str_starts_with($user->avatar, 'http://') && !str_starts_with($user->avatar, 'https://')) {
                delete_webp_image($user->avatar);
            }

            $updateData['avatar'] = convert_to_webp(
                file: $avatarFile,
                directory: 'uploads/avatars',
                quality: 90,
                maxWidth: 400,
                maxHeight: 400
            );
        }

        return $this->profileRepository->updateProfile($user, $updateData);
    }

    /**
     * Update user password with secure hashing.
     */
    public function updatePassword(User $user, string $plainPassword): bool
    {
        $hashedPassword = Hash::make($plainPassword);

        return $this->profileRepository->updatePassword($user, $hashedPassword);
    }
}
