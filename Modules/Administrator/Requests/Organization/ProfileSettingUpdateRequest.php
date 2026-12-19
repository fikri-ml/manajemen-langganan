<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class ProfileSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'org_name' => ['required', 'string', 'max:255'],
            'org_brand_name' => ['nullable', 'string', 'max:255'],
            'org_tagline' => ['nullable', 'string', 'max:255'],
            'org_description' => ['nullable', 'string', 'max:2000'],
            'org_vision' => ['nullable', 'string', 'max:2000'],
            'org_mission' => ['nullable', 'string', 'max:3000'],
            'org_category_status' => ['nullable', 'string', 'max:100'],
            'org_logo' => ['nullable'],
            'org_logo_square' => ['nullable'],
            'remove_org_logo' => ['nullable', 'boolean'],
            'remove_org_logo_square' => ['nullable', 'boolean'],
        ];

        if ($this->hasFile('org_logo')) {
            $rules['org_logo'] = ['nullable', 'image', 'mimes:jpeg,png,jpg,webp,svg,gif', 'max:2048'];
        } elseif ($this->filled('org_logo') && is_string($this->input('org_logo'))) {
            $rules['org_logo'] = ['nullable', 'string', 'max:500'];
        }

        if ($this->hasFile('org_logo_square')) {
            $rules['org_logo_square'] = ['nullable', 'image', 'mimes:jpeg,png,jpg,webp,svg,gif', 'max:2048'];
        } elseif ($this->filled('org_logo_square') && is_string($this->input('org_logo_square'))) {
            $rules['org_logo_square'] = ['nullable', 'string', 'max:500'];
        }

        return $rules;
    }

    public function attributes(): array
    {
        return [
            'org_name' => 'Nama Resmi Organisasi',
            'org_brand_name' => 'Nama Populer / Brand',
            'org_tagline' => 'Tagline / Slogan',
            'org_description' => 'Deskripsi Organisasi',
            'org_vision' => 'Visi Organisasi',
            'org_mission' => 'Misi Organisasi',
            'org_category_status' => 'Kategori / Status Lembaga',
            'org_logo' => 'Logo Utama Organisasi',
            'org_logo_square' => 'Logo Kotak / Icon',
        ];
    }

    public function messages(): array
    {
        return [
            'org_logo.image' => 'File logo utama harus berupa gambar.',
            'org_logo.mimes' => 'Format file logo utama harus berupa JPEG, PNG, JPG, WEBP, SVG, atau GIF.',
            'org_logo.max' => 'Ukuran file logo utama tidak boleh melebihi 2 MB.',
            'org_logo_square.image' => 'File logo kotak harus berupa gambar.',
            'org_logo_square.mimes' => 'Format file logo kotak harus berupa JPEG, PNG, JPG, WEBP, SVG, atau GIF.',
            'org_logo_square.max' => 'Ukuran file logo kotak tidak boleh melebihi 2 MB.',
        ];
    }
}
