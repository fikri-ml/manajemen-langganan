<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageService
{
    /**
     * Convert any image (JPEG, PNG, GIF, WEBP, BMP) to compressed .webp and save to storage.
     *
     * @param UploadedFile|string $file Uploaded file instance or absolute file path
     * @param string $directory Target storage directory (e.g. 'uploads/campaigns')
     * @param int $quality Quality ratio (1-100, default 82 for optimal KB size & crisp quality)
     * @param int|null $maxWidth Maximum width constraint for proportional scaling (default 1920)
     * @param int|null $maxHeight Maximum height constraint for proportional scaling
     * @param string $disk Storage disk name (default 'public')
     * @return string Relative storage file path (e.g. 'uploads/campaigns/01HXYZ...webp')
     */
    public function convertToWebp(
        UploadedFile|string $file,
        string $directory = 'uploads',
        int $quality = 82,
        ?int $maxWidth = 1920,
        ?int $maxHeight = null,
        string $disk = 'public'
    ): string {
        // 1. Determine real path
        if ($file instanceof UploadedFile) {
            $realPath = $file->getRealPath();
        } elseif (is_string($file) && file_exists($file)) {
            $realPath = $file;
        } else {
            throw new \InvalidArgumentException("File gambar tidak valid atau tidak ditemukan.");
        }

        // 2. Read image content
        $binary = @file_get_contents($realPath);
        if ($binary === false) {
            throw new \RuntimeException("Gagal membaca file gambar.");
        }

        // Create GD resource from binary string (supports PNG, JPG, GIF, WEBP, BMP)
        $sourceImage = @imagecreatefromstring($binary);
        if (!$sourceImage) {
            throw new \RuntimeException("Format gambar tidak didukung atau file mengalami kerusakan.");
        }

        $origWidth = imagesx($sourceImage);
        $origHeight = imagesy($sourceImage);

        // 3. Calculate new dimensions if resizing is needed
        $newWidth = $origWidth;
        $newHeight = $origHeight;

        if ($maxWidth && $newWidth > $maxWidth) {
            $ratio = $maxWidth / $newWidth;
            $newWidth = $maxWidth;
            $newHeight = (int) round($origHeight * $ratio);
        }

        if ($maxHeight && $newHeight > $maxHeight) {
            $ratio = $maxHeight / $newHeight;
            $newHeight = $maxHeight;
            $newWidth = (int) round($newWidth * $ratio);
        }

        // 4. Create target GD canvas
        $targetImage = imagecreatetruecolor($newWidth, $newHeight);

        // Preserve PNG & WebP transparency
        imagealphablending($targetImage, false);
        imagesavealpha($targetImage, true);
        $transparent = imagecolorallocatealpha($targetImage, 255, 255, 255, 127);
        imagefilledrectangle($targetImage, 0, 0, $newWidth, $newHeight, $transparent);

        // Copy and resample image into canvas
        imagecopyresampled(
            $targetImage,
            $sourceImage,
            0, 0, 0, 0,
            $newWidth, $newHeight,
            $origWidth, $origHeight
        );

        // 5. Output WebP stream to memory buffer
        ob_start();
        imagewebp($targetImage, null, max(1, min(100, $quality)));
        $webpData = ob_get_clean();

        // Free GD memory resources
        imagedestroy($sourceImage);
        imagedestroy($targetImage);

        if (!$webpData) {
            throw new \RuntimeException("Gagal mengonversi gambar ke format WebP.");
        }

        // 6. Save compressed WebP file to storage
        $filename = Str::ulid() . '.webp';
        $directoryPath = trim($directory, '/');
        $relativeFilePath = $directoryPath ? "{$directoryPath}/{$filename}" : $filename;

        Storage::disk($disk)->put($relativeFilePath, $webpData);

        return $relativeFilePath;
    }

    /**
     * Delete an existing image file from storage.
     *
     * @param string|null $filePath Relative storage path
     * @param string $disk Storage disk
     * @return bool
     */
    public function deleteImage(?string $filePath, string $disk = 'public'): bool
    {
        if (empty($filePath)) {
            return false;
        }

        // Clean full URL or leading storage path if present
        $parsedUrl = parse_url($filePath, PHP_URL_PATH);
        $cleanPath = $parsedUrl ? $parsedUrl : $filePath;
        $cleanPath = preg_replace('/^\/?(storage\/)/i', '', $cleanPath);
        $cleanPath = ltrim($cleanPath, '/');

        if (Storage::disk($disk)->exists($cleanPath)) {
            return Storage::disk($disk)->delete($cleanPath);
        }

        return false;
    }
}
