<?php

namespace Modules\Administrator\Services\Organization;

use App\Models\Setting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\Organization\ProfileSettingRepository;

class ProfileSettingService
{
    public function __construct(
        protected ProfileSettingRepository $repository
    ) {}

    /**
     * Get profile & branding settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update profile & branding settings with file upload support.
     */
    public function updateSettings(array $data): void
    {
        // 1. Handle Main Logo Upload / Remove
        if (isset($data['org_logo']) && $data['org_logo'] instanceof UploadedFile) {
            $this->deleteOldImage(Setting::getValue('org_logo'));
            $data['org_logo'] = $this->saveImageFile($data['org_logo'], 'uploads/organization');
        } elseif (!empty($data['remove_org_logo'])) {
            $this->deleteOldImage(Setting::getValue('org_logo'));
            $data['org_logo'] = '';
        } elseif (!array_key_exists('org_logo', $data) || is_null($data['org_logo'])) {
            unset($data['org_logo']);
        }

        // 2. Handle Square Logo / Icon Upload / Remove
        if (isset($data['org_logo_square']) && $data['org_logo_square'] instanceof UploadedFile) {
            $this->deleteOldImage(Setting::getValue('org_logo_square'));
            $data['org_logo_square'] = $this->saveImageFile($data['org_logo_square'], 'uploads/organization', 600, 600);
        } elseif (!empty($data['remove_org_logo_square'])) {
            $this->deleteOldImage(Setting::getValue('org_logo_square'));
            $data['org_logo_square'] = '';
        } elseif (!array_key_exists('org_logo_square', $data) || is_null($data['org_logo_square'])) {
            unset($data['org_logo_square']);
        }

        unset($data['remove_org_logo'], $data['remove_org_logo_square']);

        $this->repository->updateSettings($data);
    }

    /**
     * Process and store uploaded image.
     */
    protected function saveImageFile(UploadedFile $file, string $directory = 'uploads/organization', ?int $maxWidth = 1200, ?int $maxHeight = null): string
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
            quality: 90,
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
