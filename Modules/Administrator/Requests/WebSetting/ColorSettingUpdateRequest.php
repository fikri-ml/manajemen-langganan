<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class ColorSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'primary_color' => ['required', 'string', 'max:50'],
            'secondary_color' => ['required', 'string', 'max:50'],
            'accent_color' => ['nullable', 'string', 'max:50'],
            'body_bg_color' => ['nullable', 'string', 'max:50'],
            'card_bg_color' => ['nullable', 'string', 'max:50'],
            'navbar_bg_color' => ['nullable', 'string', 'max:50'],
            'footer_bg_color' => ['nullable', 'string', 'max:50'],
            'font_family' => ['nullable', 'string', 'max:100'],
            'heading_font' => ['nullable', 'string', 'max:100'],
            'border_radius' => ['nullable', 'string', 'max:25'],
        ];
    }

    public function attributes(): array
    {
        return [
            'primary_color' => 'Primary Brand Color',
            'secondary_color' => 'Secondary Color',
            'accent_color' => 'Accent / CTA Color',
            'body_bg_color' => 'Body Background Color',
            'card_bg_color' => 'Card Surface Color',
            'navbar_bg_color' => 'Navbar Background Color',
            'footer_bg_color' => 'Footer Background Color',
            'font_family' => 'Body Font Family',
            'heading_font' => 'Heading Font Family',
            'border_radius' => 'Border Radius Style',
        ];
    }
}
