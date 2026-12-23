<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\ClientSubscription;
use App\Models\RegistrationOtp;
use App\Models\Transaction;
use App\Models\User;
use App\Services\Client\AffiliateService;
use App\Services\Client\CartService;
use App\Services\Client\ClientPasswordResetService;
use App\Services\Client\RegistrationOtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ClientAuthController extends Controller
{
    public function __construct(
        protected CartService $cartService,
        protected AffiliateService $affiliateService,
        protected RegistrationOtpService $registrationOtpService,
        protected ClientPasswordResetService $passwordResetService
    ) {}
    /**
     * Show client login page.
     */
    public function showLoginForm(): Response
    {
        return Inertia::render('Client/Auth/Login', [
            'canRegister' => true,
        ]);
    }

    /**
     * Show client registration page.
     */
    public function showRegisterForm(Request $request): Response
    {
        $pendingOtp = null;
        $otpId = $request->session()->get('pending_register_otp_id');

        if (is_string($otpId) && $otpId !== '') {
            $record = RegistrationOtp::query()
                ->where('id', $otpId)
                ->whereNull('verified_at')
                ->where('expires_at', '>', now())
                ->first();

            if ($record) {
                $cooldown = $record->resend_available_at && $record->resend_available_at->isFuture()
                    ? max(0, (int) now()->diffInSeconds($record->resend_available_at, false))
                    : 0;

                $pendingOtp = [
                    'otp_id' => $record->id,
                    'email' => $record->email,
                    'phone' => $record->phone,
                    'channel' => $record->channel,
                    'cooldown_seconds' => $cooldown,
                ];
            } else {
                $request->session()->forget('pending_register_otp_id');
            }
        }

        return Inertia::render('Client/Auth/Register', [
            'pendingOtp' => $pendingOtp,
        ]);
    }

    /**
     * Authenticate client/member user via email or normalized phone number.
     */
    public function login(Request $request): RedirectResponse
    {
        $rawLogin = trim((string) ($request->input('login') ?? $request->input('email') ?? ''));
        $request->merge(['login' => $rawLogin]);

        $credentials = $request->validate([
            'login' => 'required|string|max:255',
            'password' => 'required|string',
        ], [
            'login.required' => 'Email atau nomor HP wajib diisi.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $guestSessionId = $request->session()->getId();
        $user = $this->passwordResetService->resolveUserByLogin($credentials['login']);

        if (! $user || ! Hash::check($credentials['password'], (string) $user->password)) {
            throw ValidationException::withMessages([
                'login' => 'Email/nomor HP atau password tidak sesuai.',
            ]);
        }

        if (method_exists($user, 'isActive') && ! $user->isActive()) {
            throw ValidationException::withMessages([
                'login' => 'Akun Anda sedang dinonaktifkan.',
            ]);
        }

        Auth::guard('web')->login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        $this->cartService->mergeGuestCartToUser($guestSessionId, $user);
        $this->affiliateService->ensureForUser($user);
        $this->linkGuestSubscriptionsToUser($user);

        return redirect()->intended($this->resolvePostLoginRedirect($request));
    }

    /**
     * Show forgot password request form for client accounts.
     */
    public function showForgotPasswordForm(): Response
    {
        return Inertia::render('Client/Auth/ForgotPassword');
    }

    /**
     * Dispatch password reset verification code via email or WhatsApp.
     */
    public function sendPasswordResetCode(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'login' => 'required|string|max:255',
            'channel' => 'nullable|in:email,whatsapp',
        ], [
            'login.required' => 'Email atau nomor WhatsApp / HP wajib diisi.',
        ]);

        $this->passwordResetService->requestReset(
            $validated['login'],
            $validated['channel'] ?? null
        );

        return redirect()
            ->route('client.password.reset', ['login' => trim($validated['login'])])
            ->with('success', 'Jika akun ditemukan, kode verifikasi reset password telah dikirim.');
    }

    /**
     * Show password reset form for client accounts.
     */
    public function showResetPasswordForm(Request $request): Response
    {
        return Inertia::render('Client/Auth/ResetPassword', [
            'initialLogin' => (string) $request->query('login', ''),
        ]);
    }

    /**
     * Verify reset code and update client password.
     */
    public function resetPassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'login' => 'required|string|max:255',
            'code' => 'required|digits:6',
            'password' => 'required|string|min:8|confirmed',
        ], [
            'login.required' => 'Email atau nomor WhatsApp / HP wajib diisi.',
            'code.required' => 'Kode verifikasi 6 digit wajib diisi.',
            'code.digits' => 'Kode verifikasi harus terdiri dari 6 digit angka.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $this->passwordResetService->resetPassword(
            $validated['login'],
            $validated['code'],
            $validated['password']
        );

        return redirect()
            ->route('client.login')
            ->with('success', 'Password berhasil diperbarui. Silakan masuk dengan password baru Anda.');
    }

    /**
     * Step 1 of registration: validate user data and dispatch OTP via Email or WhatsApp.
     */
    public function requestRegisterOtp(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'phone' => 'required|string|min:9|max:30',
            'password' => 'required|string|min:8|confirmed',
            'channel' => 'nullable|in:email,whatsapp',
            'redirect' => 'nullable|string|max:255',
        ], [
            'name.required' => 'Nama lengkap / perusahaan wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.unique' => 'Email sudah terdaftar. Silakan masuk.',
            'phone.required' => 'Nomor WhatsApp / HP wajib diisi untuk verifikasi OTP.',
            'phone.min' => 'Nomor WhatsApp / HP minimal 9 karakter.',
            'password.required' => 'Password wajib diisi.',
            'password.min' => 'Password minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $channel = (string) ($validated['channel'] ?? 'email');
        $result = $this->registrationOtpService->requestOtp($validated, $channel);
        $record = $result['record'];

        $request->session()->put('pending_register_otp_id', $record->id);

        $payload = [
            'message' => $channel === 'whatsapp'
                ? 'Kode OTP telah dikirim ke nomor WhatsApp Anda.'
                : 'Kode OTP telah dikirim ke email Anda.',
            'otp_id' => $record->id,
            'email' => $record->email,
            'phone' => $record->phone,
            'channel' => $record->channel,
            'cooldown_seconds' => $result['cooldown_seconds'],
            'expires_in' => $result['expires_in'],
            'debug_otp' => $result['debug_otp'],
        ];

        if ($request->expectsJson()) {
            return response()->json($payload);
        }

        return redirect()->back()->with('success', $payload['message']);
    }

    /**
     * Resend registration OTP after cooldown expires.
     */
    public function resendRegisterOtp(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'otp_id' => 'required|string',
        ]);

        $result = $this->registrationOtpService->resendOtp($validated['otp_id']);
        $record = $result['record'];

        $payload = [
            'message' => 'Kode OTP baru telah dikirim ulang.',
            'otp_id' => $record->id,
            'cooldown_seconds' => $result['cooldown_seconds'],
            'expires_in' => $result['expires_in'],
            'debug_otp' => $result['debug_otp'],
        ];

        if ($request->expectsJson()) {
            return response()->json($payload);
        }

        return redirect()->back()->with('success', $payload['message']);
    }

    /**
     * Step 2 of registration: verify OTP, create & activate member account, merge cart & affiliate.
     */
    public function verifyRegisterOtp(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'otp_id' => 'required|string',
            'otp_code' => 'required|digits:6',
        ], [
            'otp_code.required' => 'Kode OTP 6 digit wajib diisi.',
            'otp_code.digits' => 'Kode OTP harus terdiri dari 6 digit angka.',
        ]);

        $record = $this->registrationOtpService->verifyOtp(
            $validated['otp_id'],
            $validated['otp_code']
        );

        $data = $record->payload ?? [];
        $guestSessionId = $request->session()->getId();

        $user = DB::transaction(function () use ($data) {
            if (User::where('email', $data['email'] ?? '')->exists()) {
                throw ValidationException::withMessages([
                    'otp_code' => 'Email sudah terdaftar. Silakan masuk melalui halaman login.',
                ]);
            }

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => $data['password_hash'],
                'role' => 'Member',
                'status' => 'Active',
            ]);

            $user->forceFill(['email_verified_at' => now()])->save();

            return $user;
        });

        Auth::guard('web')->login($user);
        $request->session()->regenerate();
        $request->session()->forget('pending_register_otp_id');

        $this->cartService->mergeGuestCartToUser($guestSessionId, $user);
        $this->affiliateService->ensureForUser($user);
        $this->linkGuestSubscriptionsToUser($user);

        return redirect()->intended($this->resolveRedirectTarget((string) ($data['redirect'] ?? '')));
    }

    /**
     * Legacy direct registration endpoint is guarded by OTP verification.
     */
    public function register(Request $request): RedirectResponse
    {
        throw ValidationException::withMessages([
            'otp_code' => 'Verifikasi OTP wajib diselesaikan sebelum mengaktifkan akun.',
        ]);
    }

    /**
     * Resolve safe internal redirect path after login/register, defaulting to client portal.
     */
    protected function resolvePostLoginRedirect(Request $request): string
    {
        return $this->resolveRedirectTarget((string) $request->input('redirect', ''));
    }

    protected function resolveRedirectTarget(string $rawRedirect): string
    {
        $redirect = trim($rawRedirect);

        if (
            $redirect !== ''
            && str_starts_with($redirect, '/')
            && ! str_starts_with($redirect, '//')
            && ! str_starts_with($redirect, '/dns-admin')
        ) {
            return $redirect;
        }

        return route('client.billing.portal');
    }

    /**
     * Log out the client user.
     */
    public function logout(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    /**
     * Attach unowned guest subscriptions/transactions matching user email.
     */
    protected function linkGuestSubscriptionsToUser(User $user): void
    {
        ClientSubscription::query()
            ->whereNull('user_id')
            ->where('billing_email', $user->email)
            ->update(['user_id' => $user->id]);

        Transaction::query()
            ->whereNull('donor_id')
            ->where('donor_email', $user->email)
            ->update(['donor_id' => $user->id]);
    }
}
