<?php

namespace Modules\Administrator\Services\Organization;

use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\Organization\OfficialsSettingRepository;

class OfficialsSettingService
{
    public function __construct(
        protected OfficialsSettingRepository $repository
    ) {}

    /**
     * Get officials & receipt settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update officials & receipt settings with file upload support.
     */
    public function updateSettings(array $data): void
    {
        // 1. Handle Stamp Image Upload / Remove
        if (isset($data['org_stamp_image']) && $data['org_stamp_image'] instanceof UploadedFile) {
            $this->deleteOldImage(Setting::getValue('org_stamp_image'));
            $data['org_stamp_image'] = $this->saveImageFile($data['org_stamp_image'], 'uploads/organization');
        } elseif (!empty($data['remove_org_stamp_image'])) {
            $this->deleteOldImage(Setting::getValue('org_stamp_image'));
            $data['org_stamp_image'] = '';
        } elseif (!array_key_exists('org_stamp_image', $data) || is_null($data['org_stamp_image'])) {
            unset($data['org_stamp_image']);
        }

        // 2. Handle Signature Image Upload / Remove
        if (isset($data['org_signature_image']) && $data['org_signature_image'] instanceof UploadedFile) {
            $this->deleteOldImage(Setting::getValue('org_signature_image'));
            $data['org_signature_image'] = $this->saveImageFile($data['org_signature_image'], 'uploads/organization');
        } elseif (!empty($data['remove_org_signature_image'])) {
            $this->deleteOldImage(Setting::getValue('org_signature_image'));
            $data['org_signature_image'] = '';
        } elseif (!array_key_exists('org_signature_image', $data) || is_null($data['org_signature_image'])) {
            unset($data['org_signature_image']);
        }

        unset($data['remove_org_stamp_image'], $data['remove_org_signature_image']);

        $this->repository->updateSettings($data);
    }

    /**
     * Save an official member (create or update) with photo upload support.
     */
    public function saveMember(array $data): array
    {
        $photoPath = null;
        if (isset($data['photo_file']) && $data['photo_file'] instanceof UploadedFile) {
            $photoPath = $this->saveImageFile($data['photo_file'], 'uploads/organization/officials', 600, 600);
        }

        $result = $this->repository->saveOfficialMember($data, $photoPath);

        // Delete old photo if replaced or removed
        if (!empty($result['old_photo'])) {
            $this->deleteOldImage($result['old_photo']);
        }

        // If member designated as signatory, automatically sync receipt leader name and title
        if (!empty($data['is_signatory']) && !empty($data['name'])) {
            $this->repository->updateSettings([
                'org_leader_name' => $data['name'],
                'org_leader_title' => !empty($data['position']) ? $data['position'] : 'Ketua Pengurus Yayasan',
            ]);
        }

        return $result['member'];
    }

    /**
     * Delete an official member by ID and remove their photo from storage.
     */
    public function deleteMember(string $id): void
    {
        $oldPhoto = $this->repository->deleteOfficialMember($id);
        if ($oldPhoto) {
            $this->deleteOldImage($oldPhoto);
        }
    }

    /**
     * Process and store uploaded image.
     */
    protected function saveImageFile(UploadedFile $file, string $directory = 'uploads/organization', ?int $maxWidth = 800, ?int $maxHeight = null): string
    {
        $extension = strtolower($file->getClientOriginalExtension());
        if ($extension === 'svg' || $file->getMimeType() === 'image/svg+xml') {
            $filename = Str::ulid() . '.svg';
            Storage::disk('public')->putFileAs($directory, $file, $filename);
            return trim($directory, '/') . '/' . $filename;
        }

        return convert_to_webp(
            file: $file,
            directory: $directory,
            quality: 92,
            maxWidth: $maxWidth,
            maxHeight: $maxHeight
        );
    }

    /**
     * Safely delete old image from storage.
     */
    protected function deleteOldImage(?string $path): void
    {
        if ($path && !str_starts_with($path, 'http://') && !str_starts_with($path, 'https://')) {
            delete_webp_image($path);
        }
    }
}
