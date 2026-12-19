<?php

namespace Modules\Administrator\Controllers\WebSetting;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Requests\WebSetting\ColorSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\EmailSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\GoogleSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\GtmSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\MetaPixelSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\SendTestEmailRequest;
use Modules\Administrator\Requests\WebSetting\SendTestWhatsappRequest;
use Modules\Administrator\Requests\WebSetting\SiteSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\TiktokPixelSettingUpdateRequest;
use Modules\Administrator\Requests\WebSetting\WhatsappSettingUpdateRequest;
use Modules\Administrator\Services\WebSetting\WebSettingService;

class WebSettingController extends Controller
{
    public function __construct(
        protected WebSettingService $service
    ) {}

    /**
     * Display the Web Settings page with tabbed view (Email, WhatsApp, Site, Color, etc.).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $hasPermission = $user && (
            $user->isSuperAdmin()
            || $user->hasPermissionTo('web-settings.view')
            || $user->hasPermissionTo('web-settings.read')
            || $user->hasPermissionTo('email-settings.view')
            || $user->hasPermissionTo('email-settings.read')
        );

        if (! $hasPermission) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengakses Pengaturan Web Settings.');
        }

        $emailSettings = $this->service->getEmailSettings();
        $whatsappSettings = $this->service->getWhatsappSettings();
        $siteSettings = $this->service->getSiteSettings();
        $colorSettings = $this->service->getColorSettings();
        $googleSettings = $this->service->getGoogleSettings();
        $gtmSettings = $this->service->getGtmSettings();
        $metaSettings = $this->service->getMetaPixelSettings();
        $tiktokSettings = $this->service->getTiktokPixelSettings();

        $allowedTabs = ['color', 'site', 'whatsapp', 'email', 'google', 'gtm', 'meta', 'tiktok'];
        $activeTab = $request->query('tab', 'email');
        if (! in_array($activeTab, $allowedTabs, true)) {
            $activeTab = 'email';
        }

        $emailPresets = [
            [
                'id' => 'gmail',
                'name' => 'Gmail SMTP',
                'brand' => 'Google',
                'icon' => 'ki-outline ki-google',
                'color' => '#EA4335',
                'badge' => 'TLS 587',
                'host' => 'smtp.gmail.com',
                'port' => 587,
                'encryption' => 'tls',
                'mailer' => 'smtp',
                'note' => 'Gunakan App Password 16-digit dari Google Security.',
            ],
            [
                'id' => 'google_workspace',
                'name' => 'Google Workspace',
                'brand' => 'Workspace',
                'icon' => 'ki-outline ki-shield-tick',
                'color' => '#4285F4',
                'badge' => 'SSL 465',
                'host' => 'smtp.gmail.com',
                'port' => 465,
                'encryption' => 'ssl',
                'mailer' => 'smtp',
                'note' => 'Enkripsi SSL Port 465 khusus domain Google Workspace.',
            ],
            [
                'id' => 'mailtrap',
                'name' => 'Mailtrap Sandbox',
                'brand' => 'Mailtrap',
                'icon' => 'ki-outline ki-directbox-default',
                'color' => '#10B981',
                'badge' => 'Port 2525',
                'host' => 'sandbox.smtp.mailtrap.io',
                'port' => 2525,
                'encryption' => 'tls',
                'mailer' => 'smtp',
                'note' => 'Simulasi & sandbox pengujian email tanpa terkirim keluar.',
            ],
            [
                'id' => 'cpanel',
                'name' => 'cPanel / Webmail',
                'brand' => 'Webmail',
                'icon' => 'ki-outline ki-server',
                'color' => '#F59E0B',
                'badge' => 'SSL 465',
                'host' => 'mail.' . $request->getHost(),
                'port' => 465,
                'encryption' => 'ssl',
                'mailer' => 'smtp',
                'note' => 'Server email bawaan hosting / cPanel organisasi.',
            ],
            [
                'id' => 'outlook',
                'name' => 'Microsoft 365',
                'brand' => 'Outlook',
                'icon' => 'ki-outline ki-windows',
                'color' => '#0078D4',
                'badge' => 'TLS 587',
                'host' => 'smtp.office365.com',
                'port' => 587,
                'encryption' => 'tls',
                'mailer' => 'smtp',
                'note' => 'Autentikasi akun korporat Microsoft Office 365.',
            ],
        ];

        return Inertia::render('Admin/WebSettings/Index', [
            'initialTab' => $activeTab,
            'emailSettings' => $emailSettings,
            'whatsappSettings' => $whatsappSettings,
            'siteSettings' => $siteSettings,
            'colorSettings' => $colorSettings,
            'googleSettings' => $googleSettings,
            'gtmSettings' => $gtmSettings,
            'metaSettings' => $metaSettings,
            'tiktokSettings' => $tiktokSettings,
            'emailPresets' => $emailPresets,
            'appName' => config('app.name'),
        ]);
    }

    /**
     * Update email configuration settings.
     */
    public function updateEmail(EmailSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan email.');
        }

        $this->service->updateEmailSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan konfigurasi email berhasil disimpan.');
    }

    /**
     * Send test email to verify SMTP connection.
     */
    public function sendTestEmail(SendTestEmailRequest $request): JsonResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.view') && ! $user->hasPermissionTo('email-settings.view')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki hak akses untuk melakukan uji coba kirim email.',
            ], 403);
        }

        $result = $this->service->sendTestEmail($request->validated('recipient_email'));

        $httpStatus = $result['status'] === 'success' ? 200 : 422;

        return response()->json($result, $httpStatus);
    }

    /**
     * Alias for sendTestEmail.
     */
    public function sendTest(SendTestEmailRequest $request): JsonResponse
    {
        return $this->sendTestEmail($request);
    }

    /**
     * Update WhatsApp configuration settings.
     */
    public function updateWhatsapp(WhatsappSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan WhatsApp.');
        }

        $this->service->updateWhatsappSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan WhatsApp Sender berhasil disimpan.');
    }

    /**
     * Send test WhatsApp message.
     */
    public function sendTestWhatsapp(SendTestWhatsappRequest $request): JsonResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.view') && ! $user->hasPermissionTo('email-settings.view')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki hak akses untuk melakukan uji coba kirim WhatsApp.',
            ], 403);
        }

        $result = $this->service->sendTestWhatsapp(
            $request->validated('recipient_phone'),
            $request->validated('message')
        );

        $httpStatus = $result['status'] === 'success' ? 200 : 422;

        return response()->json($result, $httpStatus);
    }

    /**
     * Get WhatsApp QR Code to connect device via gateway (Fonnte).
     */
    public function getWhatsappQr(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.view') && ! $user->hasPermissionTo('email-settings.view')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki hak akses untuk fitur ini.',
            ], 403);
        }

        $result = $this->service->getWhatsappQr(
            $request->input('whatsapp'),
            $request->input('token')
        );

        $httpStatus = ($result['status'] === 'success' || $result['status'] === 'connected') ? 200 : 422;

        return response()->json($result, $httpStatus);
    }

    /**
     * Check WhatsApp device status (Fonnte).
     */
    public function getWhatsappStatus(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.view') && ! $user->hasPermissionTo('email-settings.view')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki hak akses untuk fitur ini.',
            ], 403);
        }

        $result = $this->service->getWhatsappDeviceStatus($request->input('token'));

        $httpStatus = $result['status'] === 'success' ? 200 : 422;

        return response()->json($result, $httpStatus);
    }

    /**
     * Disconnect WhatsApp device from gateway (Fonnte).
     */
    public function disconnectWhatsapp(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            return response()->json([
                'status' => 'error',
                'message' => 'Anda tidak memiliki hak akses untuk fitur ini.',
            ], 403);
        }

        $result = $this->service->disconnectWhatsappDevice($request->input('token'));

        $httpStatus = $result['status'] === 'success' ? 200 : 422;

        return response()->json($result, $httpStatus);
    }

    /**
     * Update Site configuration settings.
     */
    public function updateSite(SiteSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan Site.');
        }

        $this->service->updateSiteSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan Site Configuration berhasil disimpan.');
    }

    /**
     * Update Color configuration settings.
     */
    public function updateColor(ColorSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan Warna.');
        }

        $this->service->updateColorSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan Warna Website berhasil disimpan.');
    }

    /**
     * Update Google OAuth configuration settings.
     */
    public function updateGoogle(GoogleSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan Login Google.');
        }

        $this->service->updateGoogleSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan Google OAuth berhasil disimpan.');
    }

    /**
     * Update Google Tag Manager (GTM) configuration settings.
     */
    public function updateGtm(GtmSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan GTM.');
        }

        $this->service->updateGtmSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan Google Tag Manager berhasil disimpan.');
    }

    /**
     * Update Meta Pixel configuration settings.
     */
    public function updateMeta(MetaPixelSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan Meta Pixel.');
        }

        $this->service->updateMetaPixelSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan Meta Pixel berhasil disimpan.');
    }

    /**
     * Update TikTok Pixel configuration settings.
     */
    public function updateTiktok(TiktokPixelSettingUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        if ($user && ! $user->isSuperAdmin() && ! $user->hasPermissionTo('web-settings.edit') && ! $user->hasPermissionTo('email-settings.edit')) {
            abort(403, 'Anda tidak memiliki hak akses untuk mengubah pengaturan TikTok Pixel.');
        }

        $this->service->updateTiktokPixelSettings($request->validated());

        return redirect()->back()->with('success', 'Pengaturan TikTok Pixel berhasil disimpan.');
    }
}
