<?php

namespace Modules\Administrator\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Notifications\AdminResetPasswordNotification;
use Modules\Administrator\Services\WebSetting\EmailSettingService;

class AdminPasswordResetController extends Controller
{
    public function __construct(
        protected EmailSettingService $emailSettingService
    ) {}

    public function showLinkRequestForm(): Response
    {
        return Inertia::render('Admin/Auth/ForgotPassword');
    }

    public function sendResetLinkEmail(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'email' => 'required|email|max:255',
        ], [
            'email.required' => 'Email administrator wajib diisi.',
            'email.email' => 'Format email tidak valid.',
        ]);

        $genericMessage = 'Jika email terdaftar sebagai akun administrator aktif, tautan reset password telah dikirim.';

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [strtolower(trim($validated['email']))])
            ->first();

        if ($user && $user->canAccessAdminPanel()) {
            $broker = Password::broker('admins');

            if (! $broker->getRepository()->recentlyCreatedToken($user)) {
                $token = $broker->createToken($user);
                $resetUrl = url(route('admin.password.reset', [
                    'token' => $token,
                    'email' => $user->email,
                ], false));

                try {
                    $this->emailSettingService->applyMailConfig();
                    $user->notify(new AdminResetPasswordNotification($token, $resetUrl));
                } catch (\Throwable $e) {
                    Log::warning("Gagal mengirim email reset password admin ke {$user->email}: " . $e->getMessage());
                }
            }
        }

        return back()->with('success', $genericMessage);
    }

    public function showResetForm(Request $request, string $token): Response
    {
        return Inertia::render('Admin/Auth/ResetPassword', [
            'token' => $token,
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function reset(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'token' => 'required|string',
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:8|confirmed',
        ], [
            'token.required' => 'Token reset password tidak valid.',
            'email.required' => 'Email administrator wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Password baru wajib diisi.',
            'password.min' => 'Password baru minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $genericError = 'Token reset password tidak valid atau sudah kedaluwarsa.';

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [strtolower(trim($validated['email']))])
            ->first();

        if (! $user || ! $user->canAccessAdminPanel()) {
            throw ValidationException::withMessages([
                'email' => $genericError,
            ]);
        }

        $status = Password::broker('admins')->reset(
            [
                'email' => $user->email,
                'password' => $validated['password'],
                'password_confirmation' => (string) $request->input('password_confirmation', ''),
                'token' => $validated['token'],
            ],
            function (User $u, string $password) {
                $u->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($u));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => $genericError,
            ]);
        }

        return redirect()
            ->route('login')
            ->with('success', 'Password admin berhasil diperbarui. Silakan masuk dengan password baru Anda.');
    }
}
