<?php

namespace Tests\Feature;

use App\Models\Action;
use App\Models\Menu;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\Administrator\Services\WebSetting\WebSettingService;
use Tests\TestCase;

class WebSettingTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $viewOnlyUser;
    protected User $noAccessUser;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Create Superadmin
        $superAdminRole = Role::create([
            'name' => 'Superadmin',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->superAdmin = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->superAdmin->roles()->attach($superAdminRole);

        // 2. Setup Menu and Permissions
        $viewAction = Action::firstOrCreate(['code' => 'view'], ['label' => 'View']);
        $editAction = Action::firstOrCreate(['code' => 'edit'], ['label' => 'Edit']);

        $menu = Menu::firstOrCreate(['slug' => 'web-settings'], [
            'name' => 'Pengaturan Web',
            'route' => 'admin.web-settings.index',
        ]);

        $viewPermission = Permission::firstOrCreate([
            'menu_id' => $menu->id,
            'action_id' => $viewAction->id,
            'name' => 'web-settings.view',
        ]);

        $editPermission = Permission::firstOrCreate([
            'menu_id' => $menu->id,
            'action_id' => $editAction->id,
            'name' => 'web-settings.edit',
        ]);

        // 3. User with view only
        $viewRole = Role::create([
            'name' => 'Web Setting Viewer',
            'slug' => 'web-setting-viewer',
            'is_superadmin' => false,
        ]);
        $viewRole->permissions()->attach($viewPermission);

        $this->viewOnlyUser = User::factory()->create();
        $this->viewOnlyUser->roles()->attach($viewRole);

        // 4. User without access
        $this->noAccessUser = User::factory()->create();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $response = $this->get(route('admin.web-settings.index'));
        $response->assertRedirect(route('login'));
    }

    public function test_user_without_permission_is_forbidden(): void
    {
        $response = $this->actingAs($this->noAccessUser)->get(route('admin.web-settings.index'));
        $response->assertStatus(403);
    }

    public function test_superadmin_can_view_web_settings_page(): void
    {
        $response = $this->actingAs($this->superAdmin)->get(route('admin.web-settings.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/WebSettings/Index')
            ->has('emailSettings')
            ->has('whatsappSettings')
            ->has('siteSettings')
            ->has('colorSettings')
            ->has('googleSettings')
            ->has('gtmSettings')
            ->has('metaSettings')
            ->has('tiktokSettings')
            ->has('emailPresets')
        );
    }

    public function test_view_only_user_can_access_web_settings_page(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->get(route('admin.web-settings.index'));
        $response->assertStatus(200);
    }

    public function test_view_only_user_cannot_update_settings(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->put(route('admin.web-settings.site.update'), [
            'site_title' => 'Hacked Title',
            'site_sitename' => 'hacked.com',
            'site_url' => 'https://hacked.com',
        ]);

        $response->assertStatus(403);
    }

    public function test_legacy_email_settings_url_redirects_to_web_settings(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/dns-admin/email-settings');
        $response->assertRedirect(route('admin.web-settings.index'));
    }

    public function test_superadmin_can_update_email_settings(): void
    {
        $payload = [
            'mail_active' => true,
            'mail_mailer' => 'smtp',
            'mail_host' => 'smtp.mailgun.org',
            'mail_port' => 587,
            'mail_username' => 'postmaster@mg.opendonasi.id',
            'mail_password' => 'secret_api_key_123',
            'mail_encryption' => 'tls',
            'mail_from_address' => 'donasi@opendonasi.id',
            'mail_from_name' => 'OpenDonasi Indonesia',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.email.update'), $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        // Check settings table
        $this->assertDatabaseHas('settings', [
            'group' => 'email',
            'key' => 'mail_host',
            'value' => 'smtp.mailgun.org',
        ]);

        $this->assertDatabaseHas('settings', [
            'group' => 'email',
            'key' => 'mail_from_address',
            'value' => 'donasi@opendonasi.id',
        ]);

        // Verify password is encrypted in database
        $passwordSetting = Setting::where('key', 'mail_password')->first();
        $this->assertNotNull($passwordSetting);
        $this->assertNotEquals('secret_api_key_123', $passwordSetting->value);
        $this->assertEquals('secret_api_key_123', $passwordSetting->getParsedValue());
    }

    public function test_updating_without_password_keeps_existing_password(): void
    {
        Setting::setValue('mail_password', 'original_password', 'email', 'encrypted');

        $payload = [
            'mail_active' => true,
            'mail_mailer' => 'smtp',
            'mail_host' => 'smtp.mailtrap.io',
            'mail_port' => 2525,
            'mail_username' => 'mailtrap_user',
            'mail_password' => '', // Left empty intentionally
            'mail_encryption' => 'tls',
            'mail_from_address' => 'info@opendonasi.id',
            'mail_from_name' => 'OpenDonasi',
        ];

        $this->actingAs($this->superAdmin)->put(route('admin.web-settings.email.update'), $payload);

        $passwordSetting = Setting::where('key', 'mail_password')->first();
        $this->assertEquals('original_password', $passwordSetting->getParsedValue());
    }

    public function test_dynamic_mail_configuration_overrides_runtime_config(): void
    {
        $payload = [
            'mail_active' => true,
            'mail_mailer' => 'smtp',
            'mail_host' => 'smtp.customdomain.id',
            'mail_port' => 465,
            'mail_username' => 'custom_user',
            'mail_password' => 'custom_pass',
            'mail_encryption' => 'ssl',
            'mail_from_address' => 'custom@domain.id',
            'mail_from_name' => 'Yayasan Custom',
        ];

        $this->actingAs($this->superAdmin)->put(route('admin.web-settings.email.update'), $payload);

        // Verify runtime config was updated
        $this->assertEquals('smtp', config('mail.default'));
        $this->assertEquals('smtp.customdomain.id', config('mail.mailers.smtp.host'));
        $this->assertEquals(465, config('mail.mailers.smtp.port'));
        $this->assertEquals('smtps', config('mail.mailers.smtp.scheme'));
        $this->assertEquals('custom@domain.id', config('mail.from.address'));
        $this->assertEquals('Yayasan Custom', config('mail.from.name'));
    }

    public function test_send_test_email_succeeds_with_mailer_fake(): void
    {
        Mail::fake();

        $response = $this->actingAs($this->superAdmin)->postJson(route('admin.web-settings.email.test-send'), [
            'recipient_email' => 'tester@opendonasi.id',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'recipient' => 'tester@opendonasi.id',
        ]);
    }

    public function test_superadmin_can_update_whatsapp_settings(): void
    {
        $payload = [
            'wa_active' => true,
            'wa_api_token' => 'test_token_12345',
            'wa_sender_number' => '081234567890',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.whatsapp.update'), $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('settings', [
            'group' => 'whatsapp',
            'key' => 'wa_sender_number',
            'value' => '081234567890',
        ]);

        $tokenSetting = Setting::where('key', 'wa_api_token')->first();
        $this->assertNotNull($tokenSetting);
        $this->assertEquals('test_token_12345', $tokenSetting->getParsedValue());
    }

    public function test_send_test_whatsapp_requires_valid_phone(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.test-send'), [
                'recipient_phone' => '123', // Too short
            ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['recipient_phone']);
    }

    public function test_superadmin_can_update_site_settings(): void
    {
        $payload = [
            'site_title' => 'Yayasan Amal Indonesia',
            'site_sitename' => 'amalindonesia.org',
            'site_url' => 'https://amalindonesia.org',
            'site_description' => 'Platform donasi resmi.',
            'site_keywords' => 'donasi, zakat, infaq',
            'site_type' => 'website',
            'site_author' => 'Amal Indonesia',
            'site_og_image' => 'https://amalindonesia.org/og-cover.png',
            'site_favicon' => 'https://amalindonesia.org/favicon.ico',
            'site_robots' => 'index, follow',
            'google_site_verification' => 'google_verification_token_12345',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.site.update'), $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertEquals('Yayasan Amal Indonesia', Setting::getValue('site_title'));
        $this->assertEquals('amalindonesia.org', Setting::getValue('site_sitename'));
        $this->assertEquals('https://amalindonesia.org', Setting::getValue('site_url'));
        $this->assertEquals('website', Setting::getValue('site_type'));
        $this->assertEquals('Platform donasi resmi.', Setting::getValue('site_description'));
        $this->assertEquals('donasi, zakat, infaq', Setting::getValue('site_keywords'));
        $this->assertEquals('Amal Indonesia', Setting::getValue('site_author'));
        $this->assertEquals('https://amalindonesia.org/og-cover.png', Setting::getValue('site_og_image'));
        $this->assertEquals('https://amalindonesia.org/favicon.ico', Setting::getValue('site_favicon'));
        $this->assertEquals('index, follow', Setting::getValue('site_robots'));
        $this->assertEquals('google_verification_token_12345', Setting::getValue('google_site_verification'));
    }

    public function test_get_whatsapp_qr_returns_qr_image_when_gateway_responds(): void
    {
        Http::fake([
            'https://api.fonnte.com/device' => Http::response([
                'status' => true,
                'device_status' => 'disconnect',
            ], 200),
            'https://api.fonnte.com/qr' => Http::response([
                'status' => true,
                'url' => 'iVBORw0KGgoAAAANSUhEUgAAARQAAAEUCAYAA...',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');
        Setting::setValue('wa_sender_number', '08123456789', 'whatsapp', 'string');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.qr'), [
                'whatsapp' => '08123456789',
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'qr_image' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARQAAAEUCAYAA...',
        ]);
    }

    public function test_get_whatsapp_qr_detects_already_connected_device(): void
    {
        Http::fake([
            'https://api.fonnte.com/device' => Http::response([
                'status' => true,
                'device_status' => 'connect',
                'device' => '628123456789',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.qr'));

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'connected',
            'connected' => true,
        ]);
    }

    public function test_get_whatsapp_qr_handles_free_device_limit_error(): void
    {
        Http::fake([
            'https://api.fonnte.com/device' => Http::response([
                'status' => true,
                'device_status' => 'disconnect',
            ], 200),
            'https://api.fonnte.com/qr' => Http::response([
                'status' => false,
                'reason' => 'free device already connected',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.qr'));

        $response->assertStatus(422);
        $response->assertJson([
            'status' => 'error',
            'error_type' => 'free_device_limit',
        ]);
    }

    public function test_send_test_whatsapp_fails_on_disconnected_device(): void
    {
        Http::fake([
            'https://api.fonnte.com/send' => Http::response([
                'status' => false,
                'reason' => 'request invalid on disconnected device',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.test-send'), [
                'recipient_phone' => '081234567890',
            ]);

        $response->assertStatus(422);
        $response->assertJson([
            'status' => 'error',
        ]);
    }

    public function test_check_whatsapp_device_status(): void
    {
        Http::fake([
            'https://api.fonnte.com/device' => Http::response([
                'status' => true,
                'device_status' => 'connect',
                'device' => '628123456789',
                'name' => 'Admin Fonnte',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.status'));

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'connected' => true,
            'device_status' => 'connect',
            'device' => '628123456789',
        ]);
    }

    public function test_disconnect_whatsapp_device(): void
    {
        Http::fake([
            'https://api.fonnte.com/disconnect' => Http::response([
                'status' => true,
                'detail' => 'device disconnected',
            ], 200),
        ]);

        Setting::setValue('wa_api_token', 'sample_secret_token_123', 'whatsapp', 'encrypted');

        $response = $this->actingAs($this->superAdmin)
            ->postJson(route('admin.web-settings.whatsapp.disconnect'));

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'message' => 'device disconnected',
        ]);
    }

    public function test_whatsapp_service_centralized_api_urls(): void
    {
        /** @var \Modules\Administrator\Services\WebSetting\WhatsappSettingService $service */
        $service = app(\Modules\Administrator\Services\WebSetting\WhatsappSettingService::class);

        $this->assertEquals('https://api.fonnte.com', $service->getBaseApiUrl());
        $this->assertEquals('https://api.fonnte.com/send', $service->buildApiUrl('/send'));
        $this->assertEquals('https://api.fonnte.com/qr', $service->buildApiUrl('/qr'));
        $this->assertEquals('https://api.fonnte.com/device', $service->buildApiUrl('/device'));
        $this->assertEquals('https://api.fonnte.com/disconnect', $service->buildApiUrl('/disconnect'));
    }

    public function test_web_settings_page_honors_tab_query_parameter(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->get(route('admin.web-settings.index', ['tab' => 'whatsapp']));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/WebSettings/Index')
            ->where('initialTab', 'whatsapp')
        );
    }

    public function test_web_settings_page_falls_back_to_email_for_invalid_tab(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->get(route('admin.web-settings.index', ['tab' => 'unknown-tab']));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/WebSettings/Index')
            ->where('initialTab', 'email')
        );
    }

    public function test_web_settings_page_defaults_to_email_when_no_tab_provided(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->get(route('admin.web-settings.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/WebSettings/Index')
            ->where('initialTab', 'email')
        );
    }

    public function test_superadmin_can_update_color_settings(): void
    {
        $payload = [
            'primary_color' => '#10B981',
            'secondary_color' => '#1F2937',
            'accent_color' => '#F59E0B',
            'body_bg_color' => '#F9FAFB',
            'card_bg_color' => '#FFFFFF',
            'navbar_bg_color' => '#FFFFFF',
            'footer_bg_color' => '#111827',
            'font_family' => 'Inter, sans-serif',
            'heading_font' => "'Plus Jakarta Sans', sans-serif",
            'border_radius' => '12px',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.color.update'), $payload);

        $response->assertRedirect();
        $this->assertEquals('#10B981', Setting::getValue('primary_color'));
        $this->assertEquals('#1F2937', Setting::getValue('secondary_color'));
        $this->assertEquals('#F59E0B', Setting::getValue('accent_color'));
        $this->assertEquals('#F9FAFB', Setting::getValue('body_bg_color'));
        $this->assertEquals('#FFFFFF', Setting::getValue('card_bg_color'));
        $this->assertEquals('#FFFFFF', Setting::getValue('navbar_bg_color'));
        $this->assertEquals('#111827', Setting::getValue('footer_bg_color'));
        $this->assertEquals('Inter, sans-serif', Setting::getValue('font_family'));
        $this->assertEquals("'Plus Jakarta Sans', sans-serif", Setting::getValue('heading_font'));
        $this->assertEquals('12px', Setting::getValue('border_radius'));
    }

    public function test_superadmin_can_update_google_settings(): void
    {
        $payload = [
            'google_active' => true,
            'google_client_id' => '123456789-google.apps.googleusercontent.com',
            'google_client_secret' => 'super_secret_google_key',
            'google_redirect_url' => 'https://opendonasi.id/auth/google/callback',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.google.update'), $payload);

        $response->assertRedirect();
        $this->assertTrue(Setting::getValue('google_active'));
        $this->assertEquals('123456789-google.apps.googleusercontent.com', Setting::getValue('google_client_id'));
        $this->assertEquals('super_secret_google_key', Setting::getValue('google_client_secret'));
        $this->assertEquals('https://opendonasi.id/auth/google/callback', Setting::getValue('google_redirect_url'));
    }

    public function test_superadmin_can_update_gtm_settings(): void
    {
        $payload = [
            'gtm_active' => true,
            'gtm_id' => 'GTM-TEST1234',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.gtm.update'), $payload);

        $response->assertRedirect();
        $this->assertTrue(Setting::getValue('gtm_active'));
        $this->assertEquals('GTM-TEST1234', Setting::getValue('gtm_id'));
    }

    public function test_superadmin_can_update_meta_pixel_settings(): void
    {
        $payload = [
            'meta_active' => true,
            'meta_pixel_id' => '987654321098765',
            'meta_access_token' => 'EAAB_test_capi_access_token_12345',
            'meta_test_code' => 'TEST99887',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.meta.update'), $payload);

        $response->assertRedirect();
        $this->assertTrue(Setting::getValue('meta_active'));
        $this->assertEquals('987654321098765', Setting::getValue('meta_pixel_id'));
        $this->assertEquals('EAAB_test_capi_access_token_12345', Setting::getValue('meta_access_token'));
        $this->assertEquals('TEST99887', Setting::getValue('meta_test_code'));
    }

    public function test_superadmin_can_update_tiktok_pixel_settings(): void
    {
        $payload = [
            'tiktok_active' => true,
            'tiktok_pixel_id' => 'C8A1BC2D3EF4G5HI',
            'tiktok_access_token' => 'TIKTOK_EVENT_API_ACCESS_TOKEN_123',
            'tiktok_test_code' => 'TEST_TIKTOK_99',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.web-settings.tiktok.update'), $payload);

        $response->assertRedirect();
        $this->assertTrue(Setting::getValue('tiktok_active'));
        $this->assertEquals('C8A1BC2D3EF4G5HI', Setting::getValue('tiktok_pixel_id'));
        $this->assertEquals('TIKTOK_EVENT_API_ACCESS_TOKEN_123', Setting::getValue('tiktok_access_token'));
        $this->assertEquals('TEST_TIKTOK_99', Setting::getValue('tiktok_test_code'));
    }

    public function test_web_settings_page_honors_tiktok_tab_parameter(): void
    {
        $response = $this->actingAs($this->superAdmin)
            ->get(route('admin.web-settings.index', ['tab' => 'tiktok']));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/WebSettings/Index')
            ->where('initialTab', 'tiktok')
        );
    }
}
