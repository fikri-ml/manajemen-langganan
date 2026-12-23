<?php

namespace App\Services\Client;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Modules\Administrator\Services\WebSetting\EmailSettingService;
use Modules\Administrator\Services\WebSetting\WhatsappSettingService;

class ClientPasswordResetService
{
    public const TTL_MINUTES = 10;
    public const MAX_ATTEMPTS = 5;

    public function __construct(
        protected EmailSettingService $emailSettingService,
        protected WhatsappSettingService $whatsappSettingService
    ) {}

    /**
     * Resolve a member/client user by either email address or normalized phone number.
     */
    public function resolveUserByLogin(string $rawLogin): ?User
    {
        $login = trim($rawLogin);
        if ($login === '') {
            return null;
        }

        if (str_contains($login, '@') || filter_var($login, FILTER_VALIDATE_EMAIL)) {
            return User::query()
                ->whereRaw('LOWER(email) = ?', [strtolower($login)])
                ->first();
        }

        $digits = preg_replace('/\D+/', '', $login) ?? '';
        if (strlen($digits) < 8) {
            return null;
        }

        if (str_starts_with($digits, '0')) {
            $localZero = $digits;
            $e164 = '62' . substr($digits, 1);
        } elseif (str_starts_with($digits, '62')) {
            $e164 = $digits;
            $localZero = '0' . substr($digits, 2);
        } elseif (str_starts_with($digits, '8')) {
            $e164 = '62' . $digits;
            $localZero = '0' . $digits;
        } else {
            $e164 = $digits;
            $localZero = $digits;
        }

        $candidates = array_values(array_unique([
            $login,
            $digits,
            $localZero,
            $e164,
            '+' . $e164,
        ]));

        $user = User::query()
            ->whereIn('phone', $candidates)
            ->first();

        if ($user) {
            return $user;
        }

        return User::query()
            ->whereNotNull('phone')
            ->whereRaw(
                "REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', ''), '+', '') IN (?, ?)",
                [$e164, $localZero]
            )
            ->first();
    }

    /**
     * Generate and dispatch a single-use 6-digit password reset code.
     * Silently returns when the account does not exist or is inactive (non-enumerating).
     */
    public function requestReset(string $rawLogin, ?string $preferredChannel = null): void
    {
        $user = $this->resolveUserByLogin($rawLogin);
        if (! $user || (method_exists($user, 'isActive') && ! $user->isActive())) {
            return;
        }

        $code = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($code),
                'created_at' => now(),
            ]
        );

        Cache::forget($this->attemptCacheKey($user->email));

        $loginTrimmed = trim($rawLogin);
        $isPhoneInput = ! str_contains($loginTrimmed, '@') && ! filter_var($loginTrimmed, FILTER_VALIDATE_EMAIL);
        $useWhatsapp = ($preferredChannel === 'whatsapp' || ($preferredChannel === null && $isPhoneInput))
            && ! empty($user->phone);

        $appName = config('app.name', 'SUBSENGINE // BILLING');

        if ($useWhatsapp) {
            $message = "*{$appName}*\n\nKode reset password akun Anda: *{$code}*\nBerlaku selama " . self::TTL_MINUTES . ' menit. Jangan bagikan kode ini kepada siapa pun.';

            try {
                $res = $this->whatsappSettingService->sendTestWhatsapp((string) $user->phone, $message);
                if (($res['status'] ?? '') !== 'success') {
                    Log::info("Fallback WA Reset Password [{$user->phone}]: {$code} (" . ($res['message'] ?? 'gateway unavailable') . ')');
                }
            } catch (\Throwable $e) {
                Log::warning("Gagal mengirim WA Reset Password ke {$user->phone}: " . $e->getMessage());
            }

            return;
        }

        try {
            $this->emailSettingService->applyMailConfig();
            $subject = "Kode Reset Password - {$appName}";
            $html = "
                <div style='font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; border: 2px solid #111111; padding: 24px; background: #ffffff;'>
                    <h2 style='margin: 0 0 8px; color: #111111;'>Reset Password Akun</h2>
                    <p style='margin: 0 0 16px; color: #333333; font-size: 14px;'>
                        Gunakan kode verifikasi berikut untuk mengatur ulang password akun Anda di <strong>{$appName}</strong>:
                    </p>
                    <div style='font-family: monospace; font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 18px; background: #F5D547; border: 2px solid #111111; text-align: center; color: #111111;'>
                        {$code}
                    </div>
                    <p style='margin: 16px 0 0; color: #555555; font-size: 12px;'>
                        Kode ini berlaku selama " . self::TTL_MINUTES . " menit dan hanya dapat digunakan satu kali. Abaikan email ini jika Anda tidak meminta reset password.
                    </p>
                </div>
            ";

            Mail::html($html, function ($mail) use ($user, $subject) {
                $mail->to($user->email)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning("Gagal mengirim Email Reset Password ke {$user->email}: " . $e->getMessage());
        }
    }

    /**
     * Verify reset code and update the user's password atomically.
     */
    public function resetPassword(string $rawLogin, string $code, string $newPassword): void
    {
        $genericError = 'Kode reset tidak valid atau sudah kedaluwarsa.';
        $user = $this->resolveUserByLogin($rawLogin);

        if (! $user || (method_exists($user, 'isActive') && ! $user->isActive())) {
            throw ValidationException::withMessages([
                'code' => $genericError,
            ]);
        }

        $record = DB::table('password_reset_tokens')
            ->where('email', $user->email)
            ->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'code' => $genericError,
            ]);
        }

        $attemptKey = $this->attemptCacheKey($user->email);

        if (! $record->created_at || Carbon::parse($record->created_at)->addMinutes(self::TTL_MINUTES)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            Cache::forget($attemptKey);

            throw ValidationException::withMessages([
                'code' => $genericError,
            ]);
        }

        $attempts = (int) Cache::get($attemptKey, 0);
        if ($attempts >= self::MAX_ATTEMPTS) {
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            Cache::forget($attemptKey);

            throw ValidationException::withMessages([
                'code' => 'Terlalu banyak percobaan gagal. Silakan minta kode reset baru.',
            ]);
        }

        if (! Hash::check(trim($code), (string) $record->token)) {
            $nextAttempts = $attempts + 1;
            Cache::put($attemptKey, $nextAttempts, now()->addMinutes(self::TTL_MINUTES));

            if ($nextAttempts >= self::MAX_ATTEMPTS) {
                DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            }

            throw ValidationException::withMessages([
                'code' => $genericError,
            ]);
        }

        DB::transaction(function () use ($user, $newPassword, $attemptKey) {
            $user->forceFill([
                'password' => Hash::make($newPassword),
                'remember_token' => Str::random(60),
            ])->save();

            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            Cache::forget($attemptKey);
        });
    }

    protected function attemptCacheKey(string $email): string
    {
        return 'client_password_reset_attempts:' . sha1(strtolower(trim($email)));
    }
}
