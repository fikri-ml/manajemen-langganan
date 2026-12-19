<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class ColorSettingRepository
{
    /**
     * Color configuration definitions.
     */
    protected array $settingDefinitions = [
        'primary_color' => [
            'type' => 'string',
            'default' => '#2563EB',
            'label' => 'Primary Brand Color',
            'description' => 'Warna identitas corporate utama dan elemen interaktif website',
        ],
        'secondary_color' => [
            'type' => 'string',
            'default' => '#0F172A',
            'label' => 'Secondary Color',
            'description' => 'Warna sekunder dan kontras gelap antarmuka website',
        ],
        'accent_color' => [
            'type' => 'string',
            'default' => '#F97316',
            'label' => 'Accent / CTA Color',
            'description' => 'Warna tombol aksi utama (Call to Action / Donasi Sekarang) dan badge mendesak',
        ],
        'body_bg_color' => [
            'type' => 'string',
            'default' => '#F8FAFC',
            'label' => 'Body Background Color',
            'description' => 'Warna latar belakang keseluruhan halaman website',
        ],
        'card_bg_color' => [
            'type' => 'string',
            'default' => '#FFFFFF',
            'label' => 'Card / Surface Color',
            'description' => 'Warna latar belakang kartu program donasi dan wadah konten builder',
        ],
        'navbar_bg_color' => [
            'type' => 'string',
            'default' => '#FFFFFF',
            'label' => 'Navbar Background Color',
            'description' => 'Warna latar belakang menu navigasi bagian atas (header)',
        ],
        'footer_bg_color' => [
            'type' => 'string',
            'default' => '#0F172A',
            'label' => 'Footer Background Color',
            'description' => 'Warna latar belakang area footer bawah website',
        ],
        'font_family' => [
            'type' => 'string',
            'default' => 'Inter, sans-serif',
            'label' => 'Body Font Family',
            'description' => 'Font utama untuk teks konten, paragraf, deskripsi, dan form',
        ],
        'heading_font' => [
            'type' => 'string',
            'default' => "'Plus Jakarta Sans', sans-serif",
            'label' => 'Heading Font Family',
            'description' => 'Font khusus untuk judul kampanye, heading banner, dan title',
        ],
        'border_radius' => [
            'type' => 'string',
            'default' => '8px',
            'label' => 'Border Radius Style',
            'description' => 'Kelengkungan sudut tombol, kartu, dan wadah elemen (4px, 8px, 12px, 16px, 9999px)',
        ],
    ];

    /**
     * Get Color settings from database with fallbacks.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('color');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Save / update Color settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
                    group: 'color',
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        Setting::clearGroupCache('color');
    }
}
