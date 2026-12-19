<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class ContactSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'org_email' => ['nullable', 'email', 'max:150'],
            'org_phone' => ['nullable', 'string', 'max:50'],
            'org_whatsapp_cs' => ['nullable', 'string', 'max:50'],
            'org_address' => ['nullable', 'string', 'max:500'],
            'org_city' => ['nullable', 'string', 'max:100'],
            'org_province' => ['nullable', 'string', 'max:100'],
            'org_postal_code' => ['nullable', 'string', 'max:20'],
            'org_maps_url' => ['nullable', 'string', 'max:500'],
            'org_office_hours' => ['nullable', 'string', 'max:500'],
            'org_office_schedules' => ['nullable'],
            'org_social_instagram' => ['nullable', 'string', 'max:255'],
            'org_social_youtube' => ['nullable', 'string', 'max:255'],
            'org_social_tiktok' => ['nullable', 'string', 'max:255'],
            'org_social_facebook' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function attributes(): array
    {
        return [
            'org_email' => 'Email Resmi',
            'org_phone' => 'Telepon Kantor',
            'org_whatsapp_cs' => 'WhatsApp CS',
            'org_address' => 'Alamat Lengkap',
            'org_city' => 'Kota / Kabupaten',
            'org_province' => 'Provinsi',
            'org_postal_code' => 'Kode Pos',
            'org_maps_url' => 'Tautan Google Maps',
            'org_office_hours' => 'Jam Layanan Operasional',
            'org_social_instagram' => 'Akun Instagram',
            'org_social_youtube' => 'Channel YouTube',
            'org_social_tiktok' => 'Akun TikTok',
            'org_social_facebook' => 'Halaman Facebook',
        ];
    }
}
