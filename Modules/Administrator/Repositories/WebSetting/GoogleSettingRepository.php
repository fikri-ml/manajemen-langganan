<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class GoogleSettingRepository
{
    /**
     * Google OAuth setting definitions.
     */
    protected array $settingDefinitions = [
        'google_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status Login Google',
            'description' => 'Aktifkan fitur login menggunakan akun Google (OAuth)',
        ],
        'google_client_id' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Google Client ID',
            'description' => 'Client ID dari Google Cloud Console Credentials',
        ],
        'google_client_secret' => [
            'type' => 'encrypted',
            'default' => '',
            'label' => 'Google Client Secret',
            'description' => 'Client Secret dari Google Cloud Console (disimpan terenkripsi)',
        ],
        'google_redirect_url' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Google Redirect URI',
            'description' => 'Authorized redirect URI untuk Google OAuth Callback',
        ],
    ];

    /**
     * Get Google OAuth settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup('google');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        // Compute default redirect url if not set
        if (empty($result['google_redirect_url'])) {
            $result['google_redirect_url'] = url('/auth/google/callback');
        }

        $result['has_saved_secret'] = ! empty($db['google_client_secret']);

        return $result;
    }

    /**
     * Save / update Google OAuth settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            // Do not overwrite secret with empty string if already set
            if ($key === 'google_client_secret' && empty($data[$key])) {
                $existing = Setting::where('key', 'google_client_secret')->first();
                if ($existing && ! empty($existing->value)) {
                    continue;
                }
            }

            Setting::setValue(
                key: $key,
                value: $data[$key],
                group: 'google',
                type: $def['type'],
                label: $def['label'],
                description: $def['description']
            );
        }

        Setting::clearGroupCache('google');
    }
}
