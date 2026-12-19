<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class OfficialsSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'org_leader_name' => ['nullable', 'string', 'max:150'],
            'org_leader_title' => ['nullable', 'string', 'max:100'],
            'org_advisor_name' => ['nullable', 'string', 'max:150'],
            'org_sharia_advisor' => ['nullable', 'string', 'max:150'],
            'org_stamp_image' => ['nullable'],
            'org_signature_image' => ['nullable'],
            'remove_org_stamp_image' => ['nullable', 'boolean'],
            'remove_org_signature_image' => ['nullable', 'boolean'],
            'org_social_instagram' => ['nullable', 'string', 'max:255'],
            'org_social_youtube' => ['nullable', 'string', 'max:255'],
            'org_social_tiktok' => ['nullable', 'string', 'max:255'],
            'org_social_facebook' => ['nullable', 'string', 'max:255'],
            'org_officials' => ['nullable'],
        ];

        if ($this->hasFile('org_stamp_image')) {
            $rules['org_stamp_image'] = ['nullable', 'image', 'mimes:jpeg,png,jpg,webp,svg,gif', 'max:2048'];
        } elseif ($this->filled('org_stamp_image') && is_string($this->input('org_stamp_image'))) {
            $rules['org_stamp_image'] = ['nullable', 'string', 'max:500'];
        }

        if ($this->hasFile('org_signature_image')) {
            $rules['org_signature_image'] = ['nullable', 'image', 'mimes:jpeg,png,jpg,webp,svg,gif', 'max:2048'];
        } elseif ($this->filled('org_signature_image') && is_string($this->input('org_signature_image'))) {
            $rules['org_signature_image'] = ['nullable', 'string', 'max:500'];
        }

        return $rules;
    }

    public function attributes(): array
    {
        return [
            'org_leader_name' => 'Nama Ketua / Direktur Yayasan',
            'org_leader_title' => 'Jabatan Pimpinan',
            'org_advisor_name' => 'Nama Pembina / Penasihat',
            'org_sharia_advisor' => 'Dewan Pengawas Syariah (DPS)',
            'org_stamp_image' => 'Stempel Resmi Yayasan',
            'org_signature_image' => 'Tanda Tangan Pimpinan',
        ];
    }

    public function messages(): array
    {
        return [
            'org_stamp_image.image' => 'File stempel resmi harus berupa gambar.',
            'org_stamp_image.mimes' => 'Format file stempel resmi harus berupa JPEG, PNG, JPG, WEBP, SVG, atau GIF.',
            'org_stamp_image.max' => 'Ukuran file stempel resmi tidak boleh melebihi 2 MB.',
            'org_signature_image.image' => 'File tanda tangan pimpinan harus berupa gambar.',
            'org_signature_image.mimes' => 'Format file tanda tangan pimpinan harus berupa JPEG, PNG, JPG, WEBP, SVG, atau GIF.',
            'org_signature_image.max' => 'Ukuran file tanda tangan pimpinan tidak boleh melebihi 2 MB.',
        ];
    }
}
