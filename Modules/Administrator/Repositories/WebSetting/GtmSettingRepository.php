<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class GtmSettingRepository
{
    /**
     * GTM setting definitions.
     */
    protected array $settingDefinitions = [
        'gtm_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status Google Tag Manager',
            'description' => 'Aktifkan injeksi Google Tag Manager container ke layout web',
        ],
        'gtm_id' => [
            'type' => 'string',
            'default' => '',
            'label' => 'GTM Container ID',
            'description' => 'Container ID dari Google Tag Manager (misal: GTM-XXXXXXX)',
        ],
    ];

    /**
     * Get GTM settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('gtm');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Save / update GTM settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
                    group: 'gtm',
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        Setting::clearGroupCache('gtm');
    }
}
