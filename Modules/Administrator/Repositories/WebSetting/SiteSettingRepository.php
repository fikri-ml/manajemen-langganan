<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class SiteSettingRepository
{
    /**
     * Site configuration definitions.
     */
    protected array $settingDefinitions = [
        'site_title' => [
            'type' => 'string',
            'default' => 'SUBSENGINE // BILLING — SubsEngine Platform',
            'label' => 'Title Website',
            'description' => 'Judul utama website untuk meta title tag pada search engine',
        ],
        'site_sitename' => [
            'type' => 'string',
            'default' => 'subsengine.id',
            'label' => 'Sitename',
            'description' => 'Nama brand atau domain situs untuk Open Graph site_name',
        ],
        'site_url' => [
            'type' => 'string',
            'default' => 'https://subsengine.id/',
            'label' => 'Canonical URL',
            'description' => 'Alamat web resmi rujukan utama (canonical URL)',
        ],
        'site_type' => [
            'type' => 'string',
            'default' => 'website',
            'label' => 'Open Graph Type',
            'description' => 'Tipe entitas website untuk protokol Open Graph (website, organization, product)',
        ],
        'site_description' => [
            'type' => 'string',
            'default' => 'Platform manajemen langganan, invoice otomatis, dan validasi lisensi website klien terpusat.',
            'label' => 'Meta Description',
            'description' => 'Deskripsi ringkas rangkuman website di hasil pencarian Google',
        ],
        'site_keywords' => [
            'type' => 'string',
            'default' => 'Subscription, Billing, License Key, SaaS, Website Klien, Payment Gateway, Webhook',
            'label' => 'Meta Keywords',
            'description' => 'Daftar kata kunci pencarian yang dipisahkan dengan tanda koma',
        ],
        'site_author' => [
            'type' => 'string',
            'default' => 'SubsEngine Platform',
            'label' => 'Author / Publisher',
            'description' => 'Nama penerbit atau pemilik entitas website',
        ],
        'site_og_image' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Social Share Image (OG Image)',
            'description' => 'URL gambar thumbnail pratinjau saat dibagikan ke WhatsApp dan media sosial',
        ],
        'site_favicon' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Favicon Website',
            'description' => 'URL ikon situs yang tampil di tab browser dan hasil pencarian Google',
        ],
        'site_robots' => [
            'type' => 'string',
            'default' => 'index, follow',
            'label' => 'Robots Indexing',
            'description' => 'Petunjuk perayapan untuk Googlebot (index, follow vs noindex, nofollow)',
        ],
        'google_site_verification' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Google Search Console Verification',
            'description' => 'Kode verifikasi HTML meta tag Google Search Console',
        ],
    ];

    /**
     * Get Site settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('site');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Save / update Site settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
                    group: 'site',
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        Setting::clearGroupCache('site');
    }
}
