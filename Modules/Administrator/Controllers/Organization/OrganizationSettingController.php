<?php

namespace Modules\Administrator\Controllers\Organization;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\Organization\ContactSettingUpdateRequest;
use Modules\Administrator\Requests\Organization\LegalSettingUpdateRequest;
use Modules\Administrator\Requests\Organization\OfficialMemberSaveRequest;
use Modules\Administrator\Requests\Organization\OfficialsSettingUpdateRequest;
use Modules\Administrator\Requests\Organization\OrganizationSettingUpdateRequest;
use Modules\Administrator\Requests\Organization\PolicySettingUpdateRequest;
use Modules\Administrator\Requests\Organization\ProfileSettingUpdateRequest;
use Modules\Administrator\Services\Organization\OrganizationSettingService;

class OrganizationSettingController extends Controller
{
    public function __construct(
        protected OrganizationSettingService $service
    ) {}

    /**
     * Display the Organization Profile and Legal settings page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $hasPermission = $user && (
            $user->isSuperAdmin()
            || $user->hasPermissionTo('settings.view')
            || $user->hasPermissionTo('settings.read')
            || $user->hasPermissionTo('web-settings.view')
        );

        if (! $hasPermission) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengakses Pengaturan Profil Yayasan.');
        }

        $canEdit = $user && (
            $user->isSuperAdmin()
            || $user->hasPermissionTo('settings.edit')
            || $user->hasPermissionTo('web-settings.edit')
        );

        $allowedTabs = ['profile', 'legal', 'contact', 'officials', 'policies'];
        $activeTab = $request->query('tab', 'profile');
        if (! in_array($activeTab, $allowedTabs, true)) {
            $activeTab = 'profile';
        }

        $organizationSettings = $this->service->getSettings();

        return Inertia::render('Admin/Organization/Settings', [
            'initialTab' => $activeTab,
            'organizationSettings' => $organizationSettings,
            'canEdit' => $canEdit,
        ]);
    }

    /**
     * Update organization profile & branding settings.
     */
    public function updateProfile(ProfileSettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updateProfileSettings($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'profile'])
            ->with('success', 'Profil & Identitas Yayasan berhasil disimpan.');
    }

    /**
     * Update organization legal & licensing settings.
     */
    public function updateLegal(LegalSettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updateLegalSettings($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'legal'])
            ->with('success', 'Legalitas & Perizinan Yayasan berhasil disimpan.');
    }

    /**
     * Update organization contact & location settings.
     */
    public function updateContact(ContactSettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updateContactSettings($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'contact'])
            ->with('success', 'Kontak & Alamat Kantor Yayasan berhasil disimpan.');
    }

    /**
     * Update organization officials & receipt settings.
     */
    public function updateOfficials(OfficialsSettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updateOfficialsSettings($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'officials'])
            ->with('success', 'Pengurus & Dokumen Kuitansi Yayasan berhasil disimpan.');
    }

    /**
     * Update organization terms, privacy policy & disclaimer settings.
     */
    public function updatePolicies(PolicySettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updatePolicySettings($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'policies'])
            ->with('success', 'Kebijakan & Ketentuan Layanan Yayasan berhasil disimpan.');
    }

    /**
     * Save an official member (create or update) with photo.
     */
    public function saveOfficialMember(OfficialMemberSaveRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->saveOfficialMember($request->validated());

        return redirect()->route('admin.settings', ['tab' => 'officials'])
            ->with('success', 'Data pengurus berhasil disimpan.');
    }

    /**
     * Delete an official member by ID.
     */
    public function deleteOfficialMember(Request $request, string $id): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->deleteOfficialMember($id);

        return redirect()->route('admin.settings', ['tab' => 'officials'])
            ->with('success', 'Data pengurus berhasil dihapus.');
    }

    /**
     * Fallback / batch update for organization settings.
     */
    public function update(OrganizationSettingUpdateRequest $request): RedirectResponse
    {
        $this->ensureCanEdit($request);

        $this->service->updateSettings($request->validated());

        return redirect()->back()->with('success', 'Profil dan legalitas yayasan berhasil disimpan.');
    }

    /**
     * Helper to verify edit authorization.
     */
    protected function ensureCanEdit(Request $request): void
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('settings.edit') && ! $user->hasPermissionTo('web-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah Pengaturan Profil Yayasan.');
        }
    }
}
