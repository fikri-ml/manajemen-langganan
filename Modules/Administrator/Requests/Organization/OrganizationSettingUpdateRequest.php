<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class OrganizationSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Identitas
            'org_name' => ['nullable', 'string', 'max:255'],
            'org_brand_name' => ['nullable', 'string', 'max:255'],
            'org_tagline' => ['nullable', 'string', 'max:255'],
            'org_description' => ['nullable', 'string', 'max:2000'],
            'org_vision' => ['nullable', 'string', 'max:2000'],
            'org_mission' => ['nullable', 'string', 'max:3000'],
            'org_logo' => ['nullable', 'string', 'max:500'],
            'org_logo_square' => ['nullable', 'string', 'max:500'],

            // Legalitas
            'org_deed_number' => ['nullable', 'string', 'max:150'],
            'org_deed_date' => ['nullable', 'string', 'max:50'],
            'org_kemenkumham_number' => ['nullable', 'string', 'max:150'],
            'org_pub_license_number' => ['nullable', 'string', 'max:150'],
            'org_npwp' => ['nullable', 'string', 'max:50'],
            'org_nib' => ['nullable', 'string', 'max:100'],
            'org_category_status' => ['nullable', 'string', 'max:100'],

            // Kontak & Lokasi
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

            // Pengurus & Dokumen Resmi
            'org_leader_name' => ['nullable', 'string', 'max:150'],
            'org_leader_title' => ['nullable', 'string', 'max:100'],
            'org_advisor_name' => ['nullable', 'string', 'max:150'],
            'org_sharia_advisor' => ['nullable', 'string', 'max:150'],
            'org_stamp_image' => ['nullable', 'string', 'max:500'],
            'org_signature_image' => ['nullable', 'string', 'max:500'],

            // Media Sosial
            'org_social_instagram' => ['nullable', 'string', 'max:255'],
            'org_social_youtube' => ['nullable', 'string', 'max:255'],
            'org_social_tiktok' => ['nullable', 'string', 'max:255'],
            'org_social_facebook' => ['nullable', 'string', 'max:255'],
        ];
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
            'org_logo' => 'Logo Utama Organisasi',
            'org_logo_square' => 'Logo Kotak / Icon',
            'org_deed_number' => 'Nomor Akta Notaris',
            'org_deed_date' => 'Tanggal Akta Pendirian',
            'org_kemenkumham_number' => 'Nomor SK Kemenkumham',
            'org_pub_license_number' => 'Nomor Izin PUB Kemensos',
            'org_npwp' => 'NPWP Yayasan',
            'org_nib' => 'Nomor Induk Berusaha (NIB)',
            'org_category_status' => 'Kategori / Status Lembaga',
            'org_email' => 'Email Resmi',
            'org_phone' => 'Telepon Kantor',
            'org_whatsapp_cs' => 'WhatsApp CS',
            'org_address' => 'Alamat Lengkap',
            'org_city' => 'Kota / Kabupaten',
            'org_province' => 'Provinsi',
            'org_postal_code' => 'Kode Pos',
            'org_maps_url' => 'Tautan Google Maps',
            'org_office_hours' => 'Jam Layanan Operasional',
            'org_leader_name' => 'Nama Ketua Yayasan',
            'org_leader_title' => 'Jabatan Pimpinan',
            'org_advisor_name' => 'Nama Pembina',
            'org_sharia_advisor' => 'Dewan Pengawas Syariah',
            'org_stamp_image' => 'Stempel Resmi',
            'org_signature_image' => 'Tanda Tangan Pimpinan',
            'org_social_instagram' => 'Akun Instagram',
            'org_social_youtube' => 'Channel YouTube',
            'org_social_tiktok' => 'Akun TikTok',
            'org_social_facebook' => 'Halaman Facebook',
        ];
    }
}
