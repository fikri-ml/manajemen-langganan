<?php

use App\Services\ImageService;
use Illuminate\Http\UploadedFile;

if (!function_exists('convert_to_webp')) {
    /**
     * Globally accessible helper to convert any image file to compressed .webp format.
     *
     * @param UploadedFile|string $file
     * @param string $directory Target folder in storage (default: 'uploads')
     * @param int $quality Quality percentage 1-100 (default: 82)
     * @param int|null $maxWidth Maximum width constraint (default: 1920)
     * @param int|null $maxHeight Maximum height constraint
     * @param string $disk Storage disk (default: 'public')
     * @return string Relative path of saved webp image (e.g. 'uploads/campaigns/01HXYZ...webp')
     */
    function convert_to_webp(
        UploadedFile|string $file,
        string $directory = 'uploads',
        int $quality = 82,
        ?int $maxWidth = 1920,
        ?int $maxHeight = null,
        string $disk = 'public'
    ): string {
        return app(ImageService::class)->convertToWebp($file, $directory, $quality, $maxWidth, $maxHeight, $disk);
    }
}

if (!function_exists('delete_webp_image')) {
    /**
     * Globally accessible helper to delete an image file from storage.
     *
     * @param string|null $filePath
     * @param string $disk
     * @return bool
     */
    function delete_webp_image(?string $filePath, string $disk = 'public'): bool
    {
        return app(ImageService::class)->deleteImage($filePath, $disk);
    }
}
