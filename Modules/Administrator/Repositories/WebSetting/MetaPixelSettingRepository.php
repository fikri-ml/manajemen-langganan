<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class MetaPixelSettingRepository
{
    /**
     * Meta Pixel setting definitions.
     */
    protected array $settingDefinitions = [
        'meta_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status Meta Pixel',
            'description' => 'Aktifkan injeksi tracking Meta Pixel (Facebook Ads) ke layout web',
        ],
        'meta_pixel_id' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Meta Pixel ID',
            'description' => 'Pixel ID akun Meta Business Ads (misal: 123456789012345)',
        ],
        'meta_access_token' => [
            'type' => 'encrypted',
            'default' => '',
            'label' => 'Meta Conversions API Access Token',
            'description' => 'Access token Conversions API (CAPI) dari Meta Events Manager (disimpan terenkripsi)',
        ],
        'meta_test_code' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Meta Test Event Code',
            'description' => 'Kode uji coba event (Test Events Code) dari Meta Events Manager',
        ],
    ];

    /**
     * Get Meta Pixel settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('meta');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        $result['has_saved_token'] = ! empty($db['meta_access_token']);

        return $result;
    }

    /**
     * Save / update Meta Pixel settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            // Do not overwrite access token with empty string if already set
            if ($key === 'meta_access_token' && empty($data[$key])) {
                $existing = Setting::where('key', 'meta_access_token')->first();
                if ($existing && ! empty($existing->value)) {
                    continue;
                }
            }

            Setting::setValue(
                key: $key,
                value: $data[$key],
                group: 'meta',
                type: $def['type'],
                label: $def['label'],
                description: $def['description']
            );
        }

        Setting::clearGroupCache('meta');
    }
}
