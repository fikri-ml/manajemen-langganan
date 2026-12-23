<?php

namespace Modules\Administrator\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AdminResetPasswordNotification extends Notification
{
    public function __construct(
        public string $token,
        public string $resetUrl
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $appName = config('app.name', 'SUBSENGINE // BILLING');

        return (new MailMessage)
            ->subject("Reset Password Admin - {$appName}")
            ->greeting('Halo Administrator,')
            ->line("Kami menerima permintaan reset password untuk akun administrator Anda di {$appName}.")
            ->action('Reset Password Admin', $this->resetUrl)
            ->line('Tautan ini hanya berlaku selama 60 menit dan hanya dapat digunakan satu kali.')
            ->line('Jika Anda tidak meminta reset password, abaikan email ini.');
    }
}
