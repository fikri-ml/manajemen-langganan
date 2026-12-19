<?php

namespace Modules\Administrator\Controllers\Profile;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\Profile\ProfilePasswordRequest;
use Modules\Administrator\Requests\Profile\ProfileUpdateRequest;
use Modules\Administrator\Services\Profile\ProfileService;

class ProfileController extends Controller
{
    public function __construct(
        protected ProfileService $profileService
    ) {}

    /**
     * Display user profile page with overview, settings, and security tabs.
     */
    public function index(Request $request): Response
    {
        $profile = $this->profileService->getProfile($request->user());

        return Inertia::render('Admin/Profile/Index', [
            'profile' => $profile,
            'initialTab' => $request->query('tab', 'overview'),
        ]);
    }

    /**
     * Update user profile information (name, email, phone, avatar).
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        try {
            $this->profileService->updateProfile(
                user: $request->user(),
                data: $request->validated(),
                avatarFile: $request->file('avatar')
            );

            return redirect()->route('admin.profile.index', ['tab' => 'settings'])->with('success', 'Profil akun Anda berhasil diperbarui.');
        } catch (\Throwable $e) {
            return redirect()->route('admin.profile.index', ['tab' => 'settings'])->with('error', 'Gagal memperbarui profil: ' . $e->getMessage());
        }
    }

    /**
     * Update user password.
     */
    public function updatePassword(ProfilePasswordRequest $request): RedirectResponse
    {
        try {
            $this->profileService->updatePassword(
                user: $request->user(),
                plainPassword: $request->validated('password')
            );

            return redirect()->route('admin.profile.index', ['tab' => 'security'])->with('success', 'Password Anda berhasil diperbarui.');
        } catch (\Throwable $e) {
            return redirect()->route('admin.profile.index', ['tab' => 'security'])->with('error', 'Gagal memperbarui password: ' . $e->getMessage());
        }
    }
}
