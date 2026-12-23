<?php

namespace Modules\Administrator\Controllers\ClientLicense;

use App\Http\Controllers\Controller;
use App\Models\ClientLicense;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Services\ClientLicense\ClientLicenseService;

class ClientLicenseController extends Controller
{
    public function __construct(
        protected ClientLicenseService $licenseService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user('admin');
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('licenses.view') && ! $user->hasPermissionTo('licenses.read')) {
            abort(403, 'Anda tidak memiliki hak akses (licenses.view) untuk mengelola Lisensi.');
        }

        $filters = $request->only('search', 'status', 'per_page');
        $licenses = $this->licenseService->list($filters);

        return Inertia::render('Admin/Licenses/Index', [
            'licenses' => $licenses,
            'filters' => $filters,
        ]);
    }

    public function updateStatus(Request $request, ClientLicense $license): RedirectResponse
    {
        $user = $request->user('admin');
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('licenses.edit') && ! $user->hasPermissionTo('licenses.update')) {
            return redirect()->back()->with('error', 'Anda tidak memiliki hak akses (licenses.edit) untuk mengubah status lisensi.');
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in([
                ClientLicense::STATUS_ACTIVE,
                ClientLicense::STATUS_GRACE_PERIOD,
                ClientLicense::STATUS_SUSPENDED,
                ClientLicense::STATUS_REVOKED,
            ])],
        ]);

        $updated = $this->licenseService->updateStatus($license, $validated['status']);

        return redirect()->back()->with('success', "Status lisensi {$updated->license_key} diperbarui menjadi {$updated->status}.");
    }
}
