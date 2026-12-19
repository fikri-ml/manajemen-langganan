<?php

namespace Modules\Administrator\Repositories\WebSetting;

use App\Models\Setting;

class EmailSettingRepository
{
    /**
     * Default email setting keys and metadata.
     */
    protected array $settingDefinitions = [
        'mail_active' => [
            'type' => 'boolean',
            'default' => false,
            'label' => 'Status Konfigurasi Database',
            'description' => 'Gunakan konfigurasi email dari form/database ini (mengabaikan nilai .env)',
        ],
        'mail_mailer' => [
            'type' => 'string',
            'default' => 'smtp',
            'label' => 'Mail Driver / Mailer',
            'description' => 'Protokol pengiriman email (smtp, sendmail, log)',
        ],
        'mail_host' => [
            'type' => 'string',
            'default' => '',
            'label' => 'SMTP Host',
            'description' => 'Alamat server SMTP (contoh: smtp.gmail.com, mail.domain.com)',
        ],
        'mail_port' => [
            'type' => 'integer',
            'default' => 587,
            'label' => 'SMTP Port',
            'description' => 'Port server SMTP (contoh: 587 untuk TLS, 465 untuk SSL)',
        ],
        'mail_username' => [
            'type' => 'string',
            'default' => '',
            'label' => 'SMTP Username',
            'description' => 'Username atau email login SMTP',
        ],
        'mail_password' => [
            'type' => 'encrypted',
            'default' => '',
            'label' => 'SMTP Password',
            'description' => 'Password atau App Password SMTP (tersimpan terenkripsi)',
        ],
        'mail_encryption' => [
            'type' => 'string',
            'default' => 'tls',
            'label' => 'Enkripsi',
            'description' => 'Jenis enkripsi koneksi (tls, ssl, none)',
        ],
        'mail_from_address' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Email Pengirim (From Address)',
            'description' => 'Alamat email pengirim yang tampil pada pesan penerima',
        ],
        'mail_from_name' => [
            'type' => 'string',
            'default' => '',
            'label' => 'Nama Pengirim (From Name)',
            'description' => 'Nama institusi/pengirim yang tampil pada pesan penerima',
        ],
    ];

    /**
     * Get all email settings with sensible defaults or current env values.
     */
    public function getSettings(): array
    {
        $dbSettings = Setting::getGroup('email');

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $fallback = $this->getEnvFallback($key, $def['default']);
            $result[$key] = array_key_exists($key, $dbSettings) && $dbSettings[$key] !== null && $dbSettings[$key] !== ''
                ? $dbSettings[$key]
                : $fallback;
        }

        $hasSavedPassword = ! empty($dbSettings['mail_password']) || ! empty(config('mail.mailers.smtp.password'));
        $result['has_saved_password'] = $hasSavedPassword;

        return $result;
    }

    /**
     * Save / update email settings in database.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (! array_key_exists($key, $data)) {
                continue;
            }

            if ($key === 'mail_password' && empty($data[$key])) {
                $existing = Setting::where('key', 'mail_password')->first();
                if ($existing && ! empty($existing->value)) {
                    continue;
                }
            }

            Setting::setValue(
                key: $key,
                value: $data[$key],
                group: 'email',
                type: $def['type'],
                label: $def['label'],
                description: $def['description']
            );
        }

        Setting::clearGroupCache('email');
    }

    /**
     * Get fallback value from current config / .env.
     */
    protected function getEnvFallback(string $key, mixed $default): mixed
    {
        return match ($key) {
            'mail_mailer' => config('mail.default', 'smtp'),
            'mail_host' => config('mail.mailers.smtp.host', '127.0.0.1'),
            'mail_port' => (int) config('mail.mailers.smtp.port', 587),
            'mail_username' => config('mail.mailers.smtp.username', ''),
            'mail_password' => config('mail.mailers.smtp.password', ''),
            'mail_encryption' => config('mail.mailers.smtp.scheme') === 'smtps' ? 'ssl' : 'tls',
            'mail_from_address' => config('mail.from.address', 'noreply@' . request()->getHost()),
            'mail_from_name' => config('mail.from.name', config('app.name', 'OpenDonasi')),
            'mail_active' => false,
            default => $default,
        };
    }
}
