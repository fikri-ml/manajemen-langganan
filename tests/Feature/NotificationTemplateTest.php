<?php

namespace Tests\Feature;

use App\Models\Action;
use App\Models\Menu;
use App\Models\NotificationTemplate;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class NotificationTemplateTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $viewOnlyUser;
    protected User $noAccessUser;
    protected NotificationTemplate $template;

    protected function setUp(): void
    {
        parent::setUp();

        $superAdminRole = Role::create([
            'name' => 'Superadmin',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->superAdmin = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->superAdmin->roles()->attach($superAdminRole);

        // Regular user with view-only permission
        $viewAction = Action::firstOrCreate(['code' => 'view'], ['label' => 'View']);
        $menu = Menu::firstOrCreate(['slug' => 'notifications'], ['name' => 'Pengaturan Pesan', 'route' => 'admin.notifications.index']);
        $viewPermission = Permission::firstOrCreate([
            'menu_id' => $menu->id,
            'action_id' => $viewAction->id,
            'name' => 'notifications.view',
        ]);

        $viewRole = Role::create([
            'name' => 'Staff Viewer',
            'slug' => 'staff-viewer',
            'is_superadmin' => false,
        ]);
        $viewRole->permissions()->attach($viewPermission);

        $this->viewOnlyUser = User::factory()->create();
        $this->viewOnlyUser->roles()->attach($viewRole);

        // User without any permissions
        $this->noAccessUser = User::factory()->create();

        $this->template = NotificationTemplate::create([
            'event_key' => 'donation_commitment',
            'name' => 'Komitmen Donasi',
            'description' => 'Notifikasi saat komitmen dibuat',
            'is_active' => true,
            'is_whatsapp_enabled' => true,
            'is_email_enabled' => true,
            'whatsapp_body' => 'Halo {donor_name}, invoice {invoice_number}',
            'email_subject' => 'Tagihan Donasi {invoice_number}',
            'email_body' => '<p>Halo {donor_name}</p>',
            'available_variables' => [
                '{donor_name}' => 'Nama Donatur',
                '{invoice_number}' => 'Nomor Invoice',
            ],
            'sort_order' => 1,
        ]);
    }

    public function test_unauthenticated_user_cannot_access_notifications(): void
    {
        $response = $this->get(route('admin.notifications.index'));
        $response->assertRedirect(route('login'));
    }

    public function test_user_without_permission_cannot_access_notifications(): void
    {
        $response = $this->actingAs($this->noAccessUser)->get(route('admin.notifications.index'));
        $response->assertStatus(403);
    }

    public function test_user_with_view_permission_can_access_notifications_index(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->get(route('admin.notifications.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Notifications/Index')
            ->has('templates.data')
            ->has('stats')
            ->has('filters')
        );
    }

    public function test_can_search_and_filter_notifications(): void
    {
        $response = $this->actingAs($this->superAdmin)->post(route('admin.notifications.search'), [
            'search' => 'Komitmen',
            'channel' => 'All',
            'per_page' => 10,
        ]);

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Notifications/Index')
            ->has('templates.data', 1)
        );
    }

    public function test_user_without_edit_permission_cannot_update_notification(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->put(
            route('admin.notifications.update', $this->template),
            [
                'is_whatsapp_enabled' => true,
                'is_email_enabled' => false,
            ]
        );

        $response->assertStatus(403);
    }

    public function test_can_update_notification_template_channels(): void
    {
        $response = $this->actingAs($this->superAdmin)->put(
            route('admin.notifications.update', $this->template),
            [
                'is_whatsapp_enabled' => true,
                'is_email_enabled' => false,
                'whatsapp_body' => 'Pesan WhatsApp Baru {donor_name}',
                'email_subject' => 'Subjek Email Baru',
                'email_body' => '<p>Body Email Baru</p>',
            ]
        );

        $response->assertRedirect();
        $this->assertDatabaseHas('notification_templates', [
            'id' => $this->template->id,
            'is_whatsapp_enabled' => true,
            'is_email_enabled' => false,
            'is_active' => true,
            'whatsapp_body' => 'Pesan WhatsApp Baru {donor_name}',
        ]);
    }

    public function test_disabling_both_channels_sets_is_active_to_false(): void
    {
        $response = $this->actingAs($this->superAdmin)->put(
            route('admin.notifications.update', $this->template),
            [
                'is_whatsapp_enabled' => false,
                'is_email_enabled' => false,
                'whatsapp_body' => 'WA Body',
                'email_subject' => 'Subject',
                'email_body' => 'Body',
            ]
        );

        $response->assertRedirect();
        $this->assertDatabaseHas('notification_templates', [
            'id' => $this->template->id,
            'is_whatsapp_enabled' => false,
            'is_email_enabled' => false,
            'is_active' => false,
        ]);
    }

    public function test_can_toggle_channel_via_toggle_endpoint(): void
    {
        $response = $this->actingAs($this->superAdmin)->post(
            route('admin.notifications.toggle', $this->template),
            [
                'channel' => 'whatsapp',
                'enabled' => false,
            ]
        );

        $response->assertRedirect();
        $this->assertDatabaseHas('notification_templates', [
            'id' => $this->template->id,
            'is_whatsapp_enabled' => false,
        ]);
    }

    public function test_can_run_simulation_test_send(): void
    {
        $response = $this->actingAs($this->superAdmin)->postJson(
            route('admin.notifications.test-send', $this->template),
            [
                'channel' => 'whatsapp',
                'recipient' => '08123456789',
            ]
        );

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'channel' => 'whatsapp',
            'recipient' => '08123456789',
        ]);
    }

    public function test_can_run_email_simulation_test_send_with_layout(): void
    {
        \Illuminate\Support\Facades\Mail::fake();

        $response = $this->actingAs($this->superAdmin)->postJson(
            route('admin.notifications.test-send', $this->template),
            [
                'channel' => 'email',
                'recipient' => 'test@example.com',
            ]
        );

        $response->assertStatus(200);
        $response->assertJson([
            'status' => 'success',
            'channel' => 'email',
            'recipient' => 'test@example.com',
        ]);
        $this->assertNotEmpty($response->json('html_preview'));
        $this->assertStringContainsString('Semua hak dilindungi', $response->json('html_preview'));
    }
}
