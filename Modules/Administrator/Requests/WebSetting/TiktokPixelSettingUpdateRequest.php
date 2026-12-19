<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class TiktokPixelSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tiktok_active' => ['required', 'boolean'],
            'tiktok_pixel_id' => ['nullable', 'string', 'max:100'],
            'tiktok_access_token' => ['nullable', 'string', 'max:500'],
            'tiktok_test_code' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function attributes(): array
    {
        return [
            'tiktok_active' => 'Status TikTok Pixel',
            'tiktok_pixel_id' => 'TikTok Pixel ID',
            'tiktok_access_token' => 'TikTok Events API Access Token',
            'tiktok_test_code' => 'TikTok Test Event Code',
        ];
    }
}
