<?php

namespace App\Services\Client;

use App\Models\RegistrationOtp;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Modules\Administrator\Services\WebSetting\EmailSettingService;
use Modules\Administrator\Services\WebSetting\WhatsappSettingService;

class RegistrationOtpService
{
    public const TTL_MINUTES = 5;
    public const RESEND_COOLDOWN_SECONDS = 60;
    public const MAX_ATTEMPTS = 5;

    public function __construct(
        protected EmailSettingService $emailSettingService,
        protected WhatsappSettingService $whatsappSettingService
    ) {}

    public function requestOtp(array $validated, string $channel = 'email'): array
    {
        $email = strtolower(trim($validated['email']));
        $phone = trim($validated['phone']);
        $channel = in_array($channel, ['email', 'whatsapp'], true) ? $channel : 'email';

        $activeCooldown = RegistrationOtp::query()
            ->where('email', $email)
            ->whereNull('verified_at')
            ->where('resend_available_at', '>', now())
            ->first();

        if ($activeCooldown) {
            $remaining = max(1, (int) now()->diffInSeconds($activeCooldown->resend_available_at, false));
            throw ValidationException::withMessages([
                'otp' => "Mohon tunggu {$remaining} detik sebelum meminta OTP baru.",
            ]);
        }

        RegistrationOtp::query()
            ->where('email', $email)
            ->whereNull('verified_at')
            ->delete();

        $otp = (string) random_int(100000, 999999);

        $record = RegistrationOtp::create([
            'email' => $email,
            'phone' => $phone,
            'channel' => $channel,
            'code_hash' => Hash::make($otp),
            'payload' => [
                'name' => trim($validated['name']),
                'email' => $email,
                'phone' => $phone,
                'password_hash' => Hash::make($validated['password']),
                'redirect' => trim((string) ($validated['redirect'] ?? '')),
            ],
            'attempts' => 0,
            'expires_at' => now()->addMinutes(self::TTL_MINUTES),
            'resend_available_at' => now()->addSeconds(self::RESEND_COOLDOWN_SECONDS),
        ]);

        $this->dispatchOtp($record, $otp);

        return [
            'record' => $record,
            'cooldown_seconds' => self::RESEND_COOLDOWN_SECONDS,
            'expires_in' => self::TTL_MINUTES * 60,
            'debug_otp' => app()->environment(['local', 'testing']) ? $otp : null,
        ];
    }

    public function resendOtp(string $otpId): array
    {
        $record = RegistrationOtp::query()
            ->where('id', $otpId)
            ->whereNull('verified_at')
            ->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'otp_code' => 'Sesi registrasi OTP tidak ditemukan. Silakan isi ulang data pendaftaran.',
            ]);
        }

        if ($record->resend_available_at && $record->resend_available_at->isFuture()) {
            $remaining = max(1, (int) now()->diffInSeconds($record->resend_available_at, false));
            throw ValidationException::withMessages([
                'otp_code' => "Mohon tunggu {$remaining} detik untuk mengirim ulang OTP.",
            ]);
        }

        $otp = (string) random_int(100000, 999999);

        $record->update([
            'code_hash' => Hash::make($otp),
            'attempts' => 0,
            'expires_at' => now()->addMinutes(self::TTL_MINUTES),
            'resend_available_at' => now()->addSeconds(self::RESEND_COOLDOWN_SECONDS),
        ]);

        $this->dispatchOtp($record->fresh(), $otp);

        return [
            'record' => $record->fresh(),
            'cooldown_seconds' => self::RESEND_COOLDOWN_SECONDS,
            'expires_in' => self::TTL_MINUTES * 60,
            'debug_otp' => app()->environment(['local', 'testing']) ? $otp : null,
        ];
    }

    public function verifyOtp(string $otpId, string $code): RegistrationOtp
    {
        $record = RegistrationOtp::query()
            ->where('id', $otpId)
            ->whereNull('verified_at')
            ->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'otp_code' => 'Sesi OTP tidak valid atau sudah digunakan.',
            ]);
        }

        if ($record->expires_at->isPast()) {
            throw ValidationException::withMessages([
                'otp_code' => 'Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode OTP.',
            ]);
        }

        if ($record->attempts >= self::MAX_ATTEMPTS) {
            throw ValidationException::withMessages([
                'otp_code' => 'Terlalu banyak percobaan OTP gagal. Silakan kirim ulang kode OTP baru.',
            ]);
        }

        if (! Hash::check(trim($code), $record->code_hash)) {
            $record->increment('attempts');
            throw ValidationException::withMessages([
                'otp_code' => 'Kode OTP tidak sesuai.',
            ]);
        }

        $record->update([
            'verified_at' => now(),
        ]);

        return $record->fresh();
    }

    protected function dispatchOtp(RegistrationOtp $record, string $otp): void
    {
        $appName = config('app.name', 'SUBSENGINE // BILLING');

        if ($record->channel === 'whatsapp') {
            $message = "*{$appName}*\n\nKode OTP pendaftaran akun Anda: *{$otp}*\nBerlaku selama " . self::TTL_MINUTES . " menit. Jangan bagikan kode ini kepada siapa pun.";

            try {
                $res = $this->whatsappSettingService->sendTestWhatsapp($record->phone, $message);
                if (($res['status'] ?? '') !== 'success') {
                    Log::info("Fallback WA OTP [{$record->phone}]: {$otp} (" . ($res['message'] ?? 'gateway unavailable') . ')');
                }
            } catch (\Throwable $e) {
                Log::warning("Gagal mengirim WA OTP ke {$record->phone}: " . $e->getMessage());
            }

            return;
        }

        try {
            $this->emailSettingService->applyMailConfig();
            $subject = "Kode OTP Pendaftaran - {$appName}";
            $html = "
                <div style='font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 2px solid #111111; padding: 24px; background: #ffffff;'>
                    <h2 style='margin: 0 0 8px; color: #111111;'>Verifikasi Pendaftaran Akun</h2>
                    <p style='margin: 0 0 16px; color: #333333; font-size: 14px;'>
                        Gunakan kode OTP berikut untuk mengaktifkan akun Anda di <strong>{$appName}</strong>:
                    </p>
                    <div style='font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 18px; background: #F5D547; border: 2px solid #111111; text-align: center; color: #111111;'>
                        {$otp}
                    </div>
                    <p style='margin: 16px 0 0; color: #555555; font-size: 12px;'>
                        Kode ini berlaku selama " . self::TTL_MINUTES . " menit. Abaikan email ini jika Anda tidak merasa mendaftar.
                    </p>
                </div>
            ";

            Mail::html($html, function ($mail) use ($record, $subject) {
                $mail->to($record->email)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning("Gagal mengirim Email OTP ke {$record->email}: " . $e->getMessage());
        }
    }
}
