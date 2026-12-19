<?php

namespace App\Traits;

use App\Services\ImageService;
use Illuminate\Http\UploadedFile;

trait HasWebpUploads
{
    /**
     * Upload and convert an image file to compressed .webp format.
     *
     * @param UploadedFile|string $file
     * @param string $directory Target storage directory (default 'uploads')
     * @param int $quality Quality ratio 1-100 (default 82)
     * @param int|null $maxWidth Maximum width constraint (default 1920)
     * @param int|null $maxHeight Maximum height constraint
     * @param string $disk Storage disk (default 'public')
     * @return string Relative storage path (e.g. 'uploads/campaigns/01HXYZ...webp')
     */
    public function uploadWebp(
        UploadedFile|string $file,
        string $directory = 'uploads',
        int $quality = 82,
        ?int $maxWidth = 1920,
        ?int $maxHeight = null,
        string $disk = 'public'
    ): string {
        return app(ImageService::class)->convertToWebp($file, $directory, $quality, $maxWidth, $maxHeight, $disk);
    }

    /**
     * Delete an existing webp image from storage.
     *
     * @param string|null $filePath
     * @param string $disk
     * @return bool
     */
    public function deleteWebp(?string $filePath, string $disk = 'public'): bool
    {
        return app(ImageService::class)->deleteImage($filePath, $disk);
    }
}
