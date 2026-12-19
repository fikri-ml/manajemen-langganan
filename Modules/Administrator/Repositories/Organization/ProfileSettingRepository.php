<?php

namespace Modules\Administrator\Repositories\Organization;

use App\Models\Setting;

class ProfileSettingRepository
{
    protected const GROUP = 'organization';

    /**
     * Profile & branding setting definitions.
     */
    protected array $settingDefinitions = [
        'org_name' => [
            'type' => 'string',
            'default' => 'PT SubsEngine Teknologi Indonesia',
            'label' => 'Nama Resmi Platform / Perusahaan',
            'description' => 'Nama resmi platform atau perusahaan sesuai akta pendirian',
        ],
        'org_brand_name' => [
            'type' => 'string',
            'default' => 'SubsEngine Platform',
            'label' => 'Nama Populer / Brand',
            'description' => 'Nama brand platform manajemen langganan dan lisensi',
        ],
        'org_tagline' => [
            'type' => 'string',
            'default' => 'Central License & Subscription Billing Platform',
            'label' => 'Tagline / Slogan',
            'description' => 'Slogan atau motto platform',
        ],
        'org_description' => [
            'type' => 'string',
            'default' => 'Platform manajemen langganan, penagihan otomatis, dan validasi lisensi website klien terpusat.',
            'label' => 'Profil Ringkas Platform',
            'description' => 'Deskripsi profil ringkas tentang fokus layanan platform',
        ],
        'org_vision' => [
            'type' => 'string',
            'default' => 'Menjadi platform manajemen langganan dan lisensi website klien yang andal, transparan, dan terotomatisasi.',
            'label' => 'Visi Platform',
            'description' => 'Pernyataan visi jangka panjang platform',
        ],
        'org_mission' => [
            'type' => 'string',
            'default' => "1. Menyediakan sistem billing langganan multi-durasi yang fleksibel.\n2. Menjamin keamanan validasi License Key dan domain binding real-time.\n3. Mengotomatisasi sinkronisasi pembayaran melalui Payment Gateway & Webhook.",
            'label' => 'Misi Platform',
            'description' => 'Daftar misi langkah strategis platform',
        ],
        'org_category_status' => [
            'type' => 'string',
            'default' => 'Platform SaaS / Lisensi',
            'label' => 'Tipe Layanan / Entitas',
            'description' => 'Tipe entitas layanan (Platform SaaS / Lisensi, Software House, Cloud Provider, Digital Agency)',
        ],
        'org_logo' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Logo Utama Platform',
            'description' => 'URL / path logo utama platform (format PNG/SVG transparan)',
        ],
        'org_logo_square' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Logo Kotak / Icon',
            'description' => 'URL / path logo icon bujursangkar untuk avatar & favicon',
        ],
    ];

    /**
     * Get profile & branding settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup(self::GROUP);

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Update profile & branding settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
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
