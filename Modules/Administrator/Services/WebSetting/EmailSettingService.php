<?php

namespace Modules\Administrator\Services\WebSetting;

use App\Models\Setting;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Modules\Administrator\Repositories\WebSetting\EmailSettingRepository;

class EmailSettingService
{
    public function __construct(
        protected EmailSettingRepository $repository
    ) {}

    /**
     * Get email configuration for display in form.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update email configuration and apply changes immediately.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
        $this->applyMailConfig();
    }

    /**
     * Apply database email configuration to Laravel's runtime mail config.
     */
    public function applyMailConfig(): void
    {
        try {
            if (! Schema::hasTable('settings')) {
                return;
            }

            $settings = Setting::getGroup('email');

            // If database mail is not active or empty, keep using standard .env config
            if (empty($settings['mail_active'])) {
                return;
            }

            $mailer = ! empty($settings['mail_mailer']) ? $settings['mail_mailer'] : 'smtp';
            $host = $settings['mail_host'] ?? config('mail.mailers.smtp.host');
            $port = ! empty($settings['mail_port']) ? (int) $settings['mail_port'] : 587;
            $username = $settings['mail_username'] ?? null;
            $password = $settings['mail_password'] ?? null;
            $encryption = strtolower((string) ($settings['mail_encryption'] ?? 'tls'));

            $scheme = match ($encryption) {
                'ssl' => 'smtps',
                'none' => null,
                default => ($port === 465 ? 'smtps' : null),
            };

            $fromAddress = ! empty($settings['mail_from_address'])
                ? $settings['mail_from_address']
                : config('mail.from.address');

            $fromName = ! empty($settings['mail_from_name'])
                ? $settings['mail_from_name']
                : config('mail.from.name');

            config([
                'mail.default' => $mailer,
                'mail.mailers.smtp.transport' => 'smtp',
                'mail.mailers.smtp.host' => $host,
                'mail.mailers.smtp.port' => $port,
                'mail.mailers.smtp.scheme' => $scheme,
                'mail.mailers.smtp.username' => $username,
                'mail.mailers.smtp.password' => $password,
                'mail.from.address' => $fromAddress,
                'mail.from.name' => $fromName,
            ]);

            // Purge cached instances so Laravel rebuilds the transport with the new config
            Mail::purge('smtp');
            Mail::purge();
        } catch (\Throwable $e) {
            Log::warning('Gagal mengaplikasikan konfigurasi email dari database: ' . $e->getMessage());
        }
    }

    /**
     * Send a test email using the currently configured SMTP parameters.
     */
    public function sendTestEmail(string $recipientEmail): array
    {
        $this->applyMailConfig();

        $appName = config('mail.from.name') ?: config('app.name', 'OpenDonasi');
        $fromEmail = config('mail.from.address');
        $host = config('mail.mailers.smtp.host');
        $port = config('mail.mailers.smtp.port');
        $mailer = config('mail.default');

        try {
            $subject = "Uji Coba Pengiriman Email - {$appName}";
            $sentAt = now()->translatedFormat('d F Y H:i:s');

            $htmlContent = "
                <div style='font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;'>
                    <div style='text-align: center; padding-bottom: 20px; border-bottom: 2px solid #3b82f6;'>
                        <h2 style='color: #1e293b; margin: 0;'>Konfigurasi Email Berhasil!</h2>
                        <p style='color: #64748b; margin: 5px 0 0;'>Pesan Uji Coba dari {$appName}</p>
                    </div>
                    <div style='padding: 20px 0;'>
                        <p style='color: #334155; font-size: 15px;'>Halo,</p>
                        <p style='color: #334155; font-size: 15px; line-height: 1.6;'>
                            Selamat! Email ini adalah bukti bahwa konfigurasi server email (SMTP) pada sistem <strong>{$appName}</strong> telah terhubung dan berfungsi dengan baik tanpa menggunakan file <code>.env</code>.
                        </p>
                        <div style='background-color: #f8fafc; border-left: 4px solid #10b981; padding: 12px 16px; margin: 20px 0; border-radius: 4px;'>
                            <h4 style='margin: 0 0 8px; color: #0f172a;'>Detail Koneksi:</h4>
                            <ul style='margin: 0; padding-left: 20px; color: #475569; font-size: 14px;'>
                                <li><strong>Mailer Driver:</strong> {$mailer}</li>
                                <li><strong>SMTP Host:</strong> {$host}</li>
                                <li><strong>SMTP Port:</strong> {$port}</li>
                                <li><strong>From Address:</strong> {$fromEmail}</li>
                                <li><strong>Waktu Kirim:</strong> {$sentAt}</li>
                            </ul>
                        </div>
                    </div>
                    <div style='text-align: center; padding-top: 15px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px;'>
                        &copy; " . date('Y') . " {$appName}. Dikirim secara otomatis dari modul Administrator.
                    </div>
                </div>
            ";

            Mail::html($htmlContent, function ($message) use ($recipientEmail, $subject, $fromEmail, $appName) {
                $message->to($recipientEmail)
                    ->subject($subject);

                if (! empty($fromEmail)) {
                    $message->from($fromEmail, $appName);
                }
            });

            return [
                'status' => 'success',
                'message' => "Email uji coba berhasil dikirim ke {$recipientEmail}.",
                'recipient' => $recipientEmail,
                'sent_at' => $sentAt,
                'details' => [
                    'mailer' => $mailer,
                    'host' => $host,
                    'port' => $port,
                    'from' => "{$appName} <{$fromEmail}>",
                ],
            ];
        } catch (\Throwable $e) {
            Log::error('Pengiriman email uji coba gagal: ' . $e->getMessage(), [
                'exception' => $e,
                'recipient' => $recipientEmail,
            ]);

            return [
                'status' => 'error',
                'message' => 'Gagal mengirim email uji coba: ' . $e->getMessage(),
                'error_code' => $e->getCode(),
            ];
        }
    }
}
