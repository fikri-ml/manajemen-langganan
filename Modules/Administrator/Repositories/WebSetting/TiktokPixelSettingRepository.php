<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class TiktokPixelSettingRepository
{
    /**
     * TikTok Pixel setting definitions.
     */
    protected array $settingDefinitions = [
        'tiktok_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status TikTok Pixel',
            'description' => 'Aktifkan injeksi tracking TikTok Pixel ke layout website',
        ],
        'tiktok_pixel_id' => [
            'type' => 'string',
            'default' => '',
            'label' => 'TikTok Pixel ID',
            'description' => 'Pixel ID akun TikTok For Business Ads Manager (misal: C8A1BC2D3EF4G5HI)',
        ],
        'tiktok_access_token' => [
            'type' => 'encrypted',
            'default' => '',
            'label' => 'TikTok Events API Access Token',
            'description' => 'Access token TikTok Events API (server-side tracking, disimpan terenkripsi)',
        ],
        'tiktok_test_code' => [
            'type' => 'string',
            'default' => '',
            'label' => 'TikTok Test Event Code',
            'description' => 'Kode uji coba event (Test Event Code) dari TikTok Events Manager',
        ],
    ];

    /**
     * Get TikTok Pixel settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('tiktok');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        $result['has_saved_token'] = ! empty($db['tiktok_access_token']);

        return $result;
    }

    /**
     * Save / update TikTok Pixel settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            // Do not overwrite access token with empty string if already set
            if ($key === 'tiktok_access_token' && empty($data[$key])) {
                $existing = Setting::where('key', 'tiktok_access_token')->first();
                if ($existing && ! empty($existing->value)) {
                    continue;
                }
            }

            Setting::setValue(
                key: $key,
                value: $data[$key],
                group: 'tiktok',
                type: $def['type'],
                label: $def['label'],
                description: $def['description']
            );
        }

        Setting::clearGroupCache('tiktok');
    }
}
