<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\ClientSubscription;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ClientAuthController extends Controller
{
    /**
     * Show client login page.
     */
    public function showLoginForm(): Response
    {
        return Inertia::render('Client/Auth/Login');
    }

    /**
     * Quick-entry demo login for local/sandbox templating.
     */
    public function demoLogin(Request $request): RedirectResponse
    {
        if (Auth::check()) {
            return redirect()->route('client.billing.portal');
        }

        if (! app()->environment(['local', 'testing', 'staging'])) {
            abort(403, 'Demo login hanya tersedia di mode local/sandbox.');
        }

        $user = User::firstOrCreate(
            ['email' => 'demo.client@subsengine.test'],
            [
                'name' => 'PT Maju Karya Digital',
                'password' => 'demo-client-password',
                'role' => 'Member',
                'status' => 'Active',
            ]
        );

        Auth::login($user);
        $request->session()->regenerate();
        $this->linkGuestSubscriptionsToUser($user);

        return redirect()->route('client.billing.portal');
    }

    /**
     * Authenticate client/member user.
     */
    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ], [
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Password wajib diisi.',
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'Email atau password tidak sesuai.',
            ]);
        }

        $user = Auth::user();
        if ($user && method_exists($user, 'isActive') && ! $user->isActive()) {
            Auth::logout();
            throw ValidationException::withMessages([
                'email' => 'Akun Anda sedang dinonaktifkan.',
            ]);
        }

        $request->session()->regenerate();

        $this->linkGuestSubscriptionsToUser($user);

        return redirect()->intended(route('client.billing.portal'));
    }

    /**
     * Register a new client/member account and link existing guest subscriptions by email.
     */
    public function register(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
        ], [
            'name.required' => 'Nama lengkap / perusahaan wajib diisi.',
            'email.required' => 'Email wajib diisi.',
            'email.unique' => 'Email sudah terdaftar. Silakan masuk.',
            'password.required' => 'Password wajib diisi.',
            'password.min' => 'Password minimal 8 karakter.',
            'password.confirmed' => 'Konfirmasi password tidak cocok.',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => 'Member',
            'status' => 'Active',
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        $this->linkGuestSubscriptionsToUser($user);

        return redirect()->route('client.billing.portal');
    }

    /**
     * Log out the client user.
     */
    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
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
