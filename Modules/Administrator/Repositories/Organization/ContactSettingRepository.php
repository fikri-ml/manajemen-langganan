<?php

namespace Modules\Administrator\Repositories\Organization;

use App\Models\Setting;

class ContactSettingRepository
{
    protected const GROUP = 'organization';

    /**
     * Contact, address, dynamic schedules & social media setting definitions.
     */
    protected array $settingDefinitions = [
        'org_email' => [
            'type' => 'string',
            'default' => 'billing@subsengine.id',
            'label' => 'Email Resmi',
            'description' => 'Alamat email korespondensi billing & support resmi platform',
        ],
        'org_phone' => [
            'type' => 'string',
            'default' => '(021) 50881234',
            'label' => 'Telepon Kantor',
            'description' => 'Nomor telepon kantor operasional',
        ],
        'org_whatsapp_cs' => [
            'type' => 'string',
            'default' => '081234567890',
            'label' => 'WhatsApp CS Layanan Klien',
            'description' => 'Nomor WhatsApp resmi layanan klien & billing',
        ],
        'org_address' => [
            'type' => 'string',
            'default' => 'Jl. Jenderal Sudirman Kav. 52-53, Senayan, Kebayoran Baru',
            'label' => 'Alamat Lengkap Kantor Pusat',
            'description' => 'Alamat fisik kantor pusat perusahaan',
        ],
        'org_city' => [
            'type' => 'string',
            'default' => 'Jakarta Selatan',
            'label' => 'Kota / Kabupaten',
            'description' => 'Kota / Kabupaten domisili kantor',
        ],
        'org_province' => [
            'type' => 'string',
            'default' => 'DKI Jakarta',
            'label' => 'Provinsi',
            'description' => 'Provinsi domisili kantor',
        ],
        'org_postal_code' => [
            'type' => 'string',
            'default' => '12190',
            'label' => 'Kode Pos',
            'description' => 'Kode pos kantor',
        ],
        'org_maps_url' => [
            'type' => 'string',
            'default' => 'https://maps.google.com',
            'label' => 'Tautan Google Maps',
            'description' => 'Link lokasi Google Maps kantor perusahaan',
        ],
        'org_office_hours' => [
            'type' => 'string',
            'default' => 'Senin - Kamis: 08.00 - 16.30 WIB | Jumat: 08.00 - 16.00 WIB',
            'label' => 'Jam Layanan Operasional (Ringkasan)',
            'description' => 'Ringkasan jam operasional untuk tampilan footer dan notifikasi',
        ],
        'org_office_schedules' => [
            'type' => 'json',
            'default' => [
                [
                    'id' => 'sch_1',
                    'day_range' => 'Senin - Kamis',
                    'start_time' => '08:00',
                    'end_time' => '16:30',
                    'timezone' => 'WIB',
                    'status' => 'open',
                    'note' => '',
                ],
                [
                    'id' => 'sch_2',
                    'day_range' => 'Jumat',
                    'start_time' => '08:00',
                    'end_time' => '16:00',
                    'timezone' => 'WIB',
                    'status' => 'open',
                    'note' => 'Istirahat Shalat Jumat 11.30 - 13.00 WIB',
                ],
                [
                    'id' => 'sch_3',
                    'day_range' => 'Sabtu',
                    'start_time' => '08:00',
                    'end_time' => '13:00',
                    'timezone' => 'WIB',
                    'status' => 'limited',
                    'note' => 'Layanan Support Teknis & Billing Terbatas',
                ],
                [
                    'id' => 'sch_4',
                    'day_range' => 'Ahad & Libur Nasional',
                    'start_time' => '',
                    'end_time' => '',
                    'timezone' => 'WIB',
                    'status' => 'closed',
                    'note' => 'Tutup (Monitoring Otomatis & Webhook 24/7 Tetap Aktif)',
                ],
            ],
            'label' => 'Jadwal Jam Layanan Operasional Lengkap',
            'description' => 'Daftar jadwal jam operasional dinamis per kelompok hari',
        ],
        'org_social_instagram' => [
            'type' => 'string',
            'default' => 'https://instagram.com/subsengine.id',
            'label' => 'Akun Instagram',
            'description' => 'Akun Instagram resmi platform',
        ],
        'org_social_youtube' => [
            'type' => 'string',
            'default' => 'https://youtube.com/@subsengine',
            'label' => 'Channel YouTube',
            'description' => 'Channel YouTube resmi tutorial & rilisan platform',
        ],
        'org_social_tiktok' => [
            'type' => 'string',
            'default' => 'https://tiktok.com/@subsengine',
            'label' => 'Akun TikTok',
            'description' => 'Akun TikTok resmi platform',
        ],
        'org_social_facebook' => [
            'type' => 'string',
            'default' => 'https://facebook.com/subsengine.id',
            'label' => 'Halaman Facebook',
            'description' => 'Halaman Facebook resmi platform',
        ],
    ];

    /**
     * Get contact & location settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup(self::GROUP);

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $val = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];

            if ($key === 'org_office_schedules') {
                if (is_string($val)) {
                    $decoded = json_decode($val, true);
                    $val = is_array($decoded) ? $decoded : $def['default'];
                }
                if (!is_array($val) || empty($val)) {
                    $val = $def['default'];
                }
            }

            $result[$key] = $val;
        }

        return $result;
    }

    /**
     * Update contact & location settings.
     */
    public function updateSettings(array $data): void
    {
        // Auto-generate or sync org_office_hours summary if schedules provided and hours not manually overridden
        if (isset($data['org_office_schedules']) && is_array($data['org_office_schedules']) && empty($data['org_office_hours'])) {
            $summaryParts = [];
            foreach ($data['org_office_schedules'] as $sch) {
                $day = trim($sch['day_range'] ?? '');
                if (empty($day)) continue;

                $status = $sch['status'] ?? 'open';
                if ($status === 'closed') {
                    $summaryParts[] = "{$day}: Tutup";
                } elseif (!empty($sch['start_time']) && !empty($sch['end_time'])) {
                    $tz = !empty($sch['timezone']) ? ' ' . $sch['timezone'] : ' WIB';
                    $summaryParts[] = "{$day}: {$sch['start_time']} - {$sch['end_time']}{$tz}";
                }
            }
            if (!empty($summaryParts)) {
                $data['org_office_hours'] = implode(' | ', $summaryParts);
            }
        }

        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                $val = $data[$key];
                if ($def['type'] === 'json' && is_string($val)) {
                    $val = json_decode($val, true) ?? $val;
                }

                Setting::setValue(
                    key: $key,
                    value: $val,
                    group: self::GROUP,
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        Setting::clearGroupCache(self::GROUP);
    }
}
