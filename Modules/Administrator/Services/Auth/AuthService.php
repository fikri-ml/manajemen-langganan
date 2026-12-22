<?php

namespace Modules\Administrator\Services\Auth;

use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Modules\Administrator\Repositories\User\UserRepository;

class AuthService
{
    public function __construct(
        protected UserRepository $userRepository
    ) {}

    /**
     * Authenticate admin user with credentials.
     *
     * @param  array{email: string, password: string}  $credentials
     *
     * @throws ValidationException
     */
    public function login(array $credentials, bool $remember = false): bool
    {
        $user = $this->userRepository->findByEmail($credentials['email']);

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => __('Kredensial yang Anda masukkan tidak cocok dengan data kami.'),
            ]);
        }

        if ($user->status !== 'Active') {
            throw ValidationException::withMessages([
                'email' => __('Akun Anda dalam status non-aktif. Silakan hubungi Owner.'),
            ]);
        }

        if (! $user->canAccessAdminPanel()) {
            throw ValidationException::withMessages([
                'email' => __('Akun Anda tidak memiliki hak akses ke Admin Console.'),
            ]);
        }

        if (! Auth::guard('admin')->attempt($credentials, $remember)) {
            throw ValidationException::withMessages([
                'password' => __('Password yang Anda masukkan salah.'),
            ]);
        }

        $user->update([
            'last_login_at' => now(),
        ]);

        session()->regenerate();

        return true;
    }

    /**
     * Logout current admin session.
     */
    public function logout(): void
    {
        Auth::guard('admin')->logout();
        session()->regenerateToken();
    }
}
