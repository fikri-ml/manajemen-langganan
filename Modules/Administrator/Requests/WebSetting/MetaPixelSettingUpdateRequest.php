<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class MetaPixelSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'meta_active' => ['required', 'boolean'],
            'meta_pixel_id' => ['nullable', 'string', 'max:50'],
            'meta_access_token' => ['nullable', 'string', 'max:1000'],
            'meta_test_code' => ['nullable', 'string', 'max:50'],
        ];
    }

    public function attributes(): array
    {
        return [
            'meta_active' => 'Status Meta Pixel',
            'meta_pixel_id' => 'Meta Pixel ID',
            'meta_access_token' => 'Meta Access Token (Conversions API)',
            'meta_test_code' => 'Meta Test Code',
        ];
    }
}
