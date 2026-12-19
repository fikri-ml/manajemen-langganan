<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class WhatsappSettingRepository
{
    /**
     * Database-stored WhatsApp setting keys.
     */
    protected array $settingDefinitions = [
        'wa_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status WhatsApp Sender',
            'description' => 'Aktifkan pengiriman pesan/notifikasi WhatsApp dari sistem',
        ],
        'wa_sender_number' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Nomor WhatsApp Pengirim',
            'description' => 'Nomor WhatsApp resmi pengirim notifikasi organisasi',
        ],
        'wa_api_token' => [
            'type' => 'encrypted',
            'default' => '',
            'label' => 'API Key / Token WhatsApp',
            'description' => 'API Key atau Token autentikasi WhatsApp Gateway (disimpan terenkripsi)',
        ],
    ];

    /**
     * Get all WhatsApp settings (database credentials + .env provider settings).
     */
    public function getSettings(): array
    {
        $dbSettings = Setting::getGroup('whatsapp');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $dbSettings) && $dbSettings[$key] !== null && $dbSettings[$key] !== ''
                ? $dbSettings[$key]
                : $def['default'];
        }

        // Provider and API URL are read strictly from .env / config
        $result['wa_provider'] = config('services.whatsapp.provider', env('WA_PROVIDER', 'fonnte'));
        $result['wa_api_url'] = config('services.whatsapp.api_url', env('WA_API_URL', 'https://api.fonnte.com'));
        $result['has_saved_token'] = ! empty($dbSettings['wa_api_token']);

        return $result;
    }

    /**
     * Save / update WhatsApp settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            if ($key === 'wa_api_token' && empty($data[$key])) {
                $existing = Setting::where('key', 'wa_api_token')->first();
                if ($existing && ! empty($existing->value)) {
                    continue;
                }
            }

            Setting::setValue(
                key: $key,
                value: $data[$key],
                group: 'whatsapp',
                type: $def['type'],
                label: $def['label'],
                description: $def['description']
            );
        }

        Setting::clearGroupCache('whatsapp');
    }
}
