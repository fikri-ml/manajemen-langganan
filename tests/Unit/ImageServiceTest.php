<?php

namespace Tests\Unit;

use App\Services\ImageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ImageServiceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
    }

    public function test_can_convert_uploaded_image_to_compressed_webp(): void
    {
        $file = UploadedFile::fake()->image('test_banner.jpg', 2000, 1500);

        $path = convert_to_webp($file, 'uploads/campaigns', 82, 1200);

        $this->assertStringEndsWith('.webp', $path);
        Storage::disk('public')->assertExists($path);

        $fileSize = Storage::disk('public')->size($path);
        $this->assertGreaterThan(0, $fileSize);
        $this->assertLessThan(500000, $fileSize); // Verify small KB size
    }

    public function test_can_convert_png_with_transparency_to_webp(): void
    {
        $file = UploadedFile::fake()->image('logo.png', 500, 500);

        $service = app(ImageService::class);
        $path = $service->convertToWebp($file, 'uploads/logos', 85, 400);

        $this->assertStringEndsWith('.webp', $path);
        Storage::disk('public')->assertExists($path);
    }

    public function test_can_delete_webp_image(): void
    {
        $file = UploadedFile::fake()->image('sample.png', 100, 100);
        $path = convert_to_webp($file, 'uploads/temp');

        Storage::disk('public')->assertExists($path);

        $deleted = delete_webp_image($path);
        $this->assertTrue($deleted);
        Storage::disk('public')->assertMissing($path);
    }
}
