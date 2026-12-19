<?php

namespace Tests\Feature;

use App\Models\Action;
use App\Models\Menu;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrganizationSettingTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $viewOnlyUser;
    protected User $noAccessUser;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');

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

        // 2. Setup Menu and Permissions for settings
        $viewAction = Action::firstOrCreate(['code' => 'view'], ['label' => 'View']);
        $editAction = Action::firstOrCreate(['code' => 'edit'], ['label' => 'Edit']);

        $menu = Menu::firstOrCreate(['slug' => 'settings'], [
            'name' => 'Identitas & Legalitas',
            'route' => 'admin.settings',
        ]);

        $viewPermission = Permission::firstOrCreate([
            'menu_id' => $menu->id,
            'action_id' => $viewAction->id,
            'name' => 'settings.view',
        ]);

        $editPermission = Permission::firstOrCreate([
            'menu_id' => $menu->id,
            'action_id' => $editAction->id,
            'name' => 'settings.edit',
        ]);

        // 3. User with view only
        $viewRole = Role::create([
            'name' => 'Staff Viewer',
            'slug' => 'staff-viewer',
            'is_superadmin' => false,
        ]);
        $viewRole->permissions()->attach($viewPermission);

        $this->viewOnlyUser = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->viewOnlyUser->roles()->attach($viewRole);

        // 4. User without any settings access
        $noAccessRole = Role::create([
            'name' => 'No Access Staff',
            'slug' => 'no-access-staff',
            'is_superadmin' => false,
        ]);
        $this->noAccessUser = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->noAccessUser->roles()->attach($noAccessRole);
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $response = $this->get('/dns-admin/settings');
        $response->assertRedirect('/dns-admin/login');
    }

    public function test_user_without_permission_receives_403(): void
    {
        $response = $this->actingAs($this->noAccessUser)->get(route('admin.settings'));
        $response->assertStatus(403);
    }

    public function test_superadmin_can_access_organization_settings_page(): void
    {
        $response = $this->actingAs($this->superAdmin)->get(route('admin.settings'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Organization/Settings')
            ->has('organizationSettings')
            ->where('canEdit', true)
            ->where('initialTab', 'profile')
        );
    }

    public function test_view_only_user_can_view_with_can_edit_false(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->get(route('admin.settings'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Organization/Settings')
            ->has('organizationSettings')
            ->where('canEdit', false)
        );
    }

    public function test_view_only_user_cannot_update_organization_settings(): void
    {
        $payload = [
            'org_name' => 'Unauthorized Foundation Name',
        ];

        $response = $this->actingAs($this->viewOnlyUser)
            ->put(route('admin.settings.profile'), $payload);

        $response->assertStatus(403);
    }

    public function test_superadmin_can_update_profile_settings(): void
    {
        $payload = [
            'org_name' => 'Yayasan Amal Mulia Nusantara',
            'org_brand_name' => 'AmalMulia ID',
            'org_tagline' => 'Bersama Mengukir Senyuman Yatim',
            'org_description' => 'Lembaga sosial mandiri.',
            'org_vision' => 'Visi lembaga terpercaya.',
            'org_mission' => 'Misi lembaga amanah.',
            'org_category_status' => 'Lembaga Amil Zakat (LAZ)',
            'org_logo' => 'https://amalmulia.org/logo.png',
            'org_logo_square' => 'https://amalmulia.org/icon.png',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.profile'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'profile']));
        $response->assertSessionHas('success');

        $this->assertEquals('Yayasan Amal Mulia Nusantara', Setting::getValue('org_name'));
        $this->assertEquals('AmalMulia ID', Setting::getValue('org_brand_name'));
        $this->assertEquals('https://amalmulia.org/logo.png', Setting::getValue('org_logo'));
    }

    public function test_superadmin_can_upload_profile_logo_images(): void
    {
        $logoFile = UploadedFile::fake()->image('logo.png', 600, 200);
        $squareFile = UploadedFile::fake()->image('square.png', 400, 400);

        $payload = [
            'org_name' => 'Yayasan Amal Mulia Nusantara',
            'org_logo' => $logoFile,
            'org_logo_square' => $squareFile,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.profile'), array_merge($payload, ['_method' => 'put']));

        $response->assertRedirect(route('admin.settings', ['tab' => 'profile']));
        $response->assertSessionHas('success');

        $savedLogo = Setting::getValue('org_logo');
        $savedSquare = Setting::getValue('org_logo_square');

        $this->assertNotEmpty($savedLogo);
        $this->assertStringEndsWith('.webp', $savedLogo);
        Storage::disk('public')->assertExists($savedLogo);

        $this->assertNotEmpty($savedSquare);
        $this->assertStringEndsWith('.webp', $savedSquare);
        Storage::disk('public')->assertExists($savedSquare);
    }

    public function test_superadmin_can_remove_uploaded_profile_logos(): void
    {
        Setting::setValue('org_logo', 'uploads/organization/old-logo.webp', 'organization');
        Storage::disk('public')->put('uploads/organization/old-logo.webp', 'dummy-data');

        $payload = [
            'org_name' => 'Yayasan Amal Mulia Nusantara',
            'remove_org_logo' => true,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.profile'), array_merge($payload, ['_method' => 'put']));

        $response->assertRedirect(route('admin.settings', ['tab' => 'profile']));
        $this->assertEquals('', Setting::getValue('org_logo'));
        Storage::disk('public')->assertMissing('uploads/organization/old-logo.webp');
    }

    public function test_superadmin_can_update_legal_settings(): void
    {
        $payload = [
            'org_deed_number' => 'No. 88 Notaris Ridwan, SH',
            'org_deed_date' => '2021-05-10',
            'org_kemenkumham_number' => 'AHU-0099887.AH.01.04.Tahun 2021',
            'org_pub_license_number' => '555/PUB/KEMSOS/2024',
            'org_npwp' => '02.987.654.3-210.000',
            'org_nib' => '9876543210987',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.legal'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'legal']));
        $response->assertSessionHas('success');

        $this->assertEquals('AHU-0099887.AH.01.04.Tahun 2021', Setting::getValue('org_kemenkumham_number'));
        $this->assertEquals('02.987.654.3-210.000', Setting::getValue('org_npwp'));
    }

    public function test_superadmin_can_update_contact_settings(): void
    {
        $payload = [
            'org_email' => 'kontak@amalmulia.org',
            'org_phone' => '(021) 12345678',
            'org_whatsapp_cs' => '081122334455',
            'org_address' => 'Gedung Kebaikan Lt. 3, Jl. Thamrin No. 45',
            'org_city' => 'Jakarta Pusat',
            'org_province' => 'DKI Jakarta',
            'org_postal_code' => '10350',
            'org_maps_url' => 'https://maps.google.com/?q=jakarta',
            'org_office_hours' => 'Senin - Sabtu, 08.00 - 16.30 WIB',
            'org_social_instagram' => 'https://instagram.com/amalmulia.id',
            'org_social_youtube' => 'https://youtube.com/@amalmulia',
            'org_social_tiktok' => 'https://tiktok.com/@amalmulia',
            'org_social_facebook' => 'https://facebook.com/amalmulia',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.contact'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'contact']));
        $response->assertSessionHas('success');

        $this->assertEquals('081122334455', Setting::getValue('org_whatsapp_cs'));
        $this->assertEquals('kontak@amalmulia.org', Setting::getValue('org_email'));
    }

    public function test_superadmin_can_update_officials_settings(): void
    {
        $payload = [
            'org_leader_name' => 'Dr. Ir. H. Bambang Gunawan, MBA',
            'org_leader_title' => 'Direktur Eksekutif',
            'org_advisor_name' => 'Prof. Dr. H. Subagyo',
            'org_sharia_advisor' => 'KH. Abdul Wahid, MA',
            'org_stamp_image' => 'https://amalmulia.org/stempel.png',
            'org_signature_image' => 'https://amalmulia.org/ttd.png',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.officials'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));
        $response->assertSessionHas('success');

        $this->assertEquals('Dr. Ir. H. Bambang Gunawan, MBA', Setting::getValue('org_leader_name'));
        $this->assertEquals('https://amalmulia.org/stempel.png', Setting::getValue('org_stamp_image'));
        $this->assertEquals('https://amalmulia.org/ttd.png', Setting::getValue('org_signature_image'));
    }

    public function test_superadmin_can_upload_officials_stamp_and_signature_images(): void
    {
        $stampFile = UploadedFile::fake()->image('stempel.png', 300, 300);
        $sigFile = UploadedFile::fake()->image('ttd.png', 400, 200);

        $payload = [
            'org_leader_name' => 'Dr. Ir. H. Bambang Gunawan, MBA',
            'org_stamp_image' => $stampFile,
            'org_signature_image' => $sigFile,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.officials'), array_merge($payload, ['_method' => 'put']));

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));
        $response->assertSessionHas('success');

        $savedStamp = Setting::getValue('org_stamp_image');
        $savedSig = Setting::getValue('org_signature_image');

        $this->assertNotEmpty($savedStamp);
        $this->assertStringEndsWith('.webp', $savedStamp);
        Storage::disk('public')->assertExists($savedStamp);

        $this->assertNotEmpty($savedSig);
        $this->assertStringEndsWith('.webp', $savedSig);
        Storage::disk('public')->assertExists($savedSig);
    }

    public function test_superadmin_can_remove_uploaded_officials_images(): void
    {
        Setting::setValue('org_stamp_image', 'uploads/organization/old-stamp.webp', 'organization');
        Storage::disk('public')->put('uploads/organization/old-stamp.webp', 'dummy-data');

        $payload = [
            'remove_org_stamp_image' => true,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.officials'), array_merge($payload, ['_method' => 'put']));

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));
        $this->assertEquals('', Setting::getValue('org_stamp_image'));
        Storage::disk('public')->assertMissing('uploads/organization/old-stamp.webp');
    }

    public function test_superadmin_can_update_organization_settings_via_batch_endpoint(): void
    {
        $payload = [
            'org_name' => 'Yayasan Amal Mulia Nusantara',
            'org_kemenkumham_number' => 'AHU-0099887.AH.01.04.Tahun 2021',
            'org_whatsapp_cs' => '081122334455',
            'org_leader_name' => 'Dr. Ir. H. Bambang Gunawan, MBA',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.update'), $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertEquals('Yayasan Amal Mulia Nusantara', Setting::getValue('org_name'));
        $this->assertEquals('AHU-0099887.AH.01.04.Tahun 2021', Setting::getValue('org_kemenkumham_number'));
        $this->assertEquals('081122334455', Setting::getValue('org_whatsapp_cs'));
        $this->assertEquals('Dr. Ir. H. Bambang Gunawan, MBA', Setting::getValue('org_leader_name'));
    }

    public function test_legacy_organization_settings_url_redirects_to_settings(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/dns-admin/organization/settings');
        $response->assertRedirect(route('admin.settings'));
    }

    public function test_superadmin_can_add_dynamic_official_member_with_photo(): void
    {
        $photoFile = UploadedFile::fake()->image('foto_ustadz.jpg', 400, 400);

        $payload = [
            'name' => 'Ustadz Muhammad Hanif, Lc.',
            'position' => 'Direktur Program & Pendayagunaan',
            'category' => 'Manajemen Pelaksana',
            'order' => 4,
            'photo_file' => $photoFile,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.officials.member.save'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));
        $response->assertSessionHas('success');

        $officials = Setting::getValue('org_officials');
        $this->assertIsArray($officials);

        $found = collect($officials)->firstWhere('name', 'Ustadz Muhammad Hanif, Lc.');
        $this->assertNotNull($found);
        $this->assertEquals('Direktur Program & Pendayagunaan', $found['position']);
        $this->assertEquals('Manajemen Pelaksana', $found['category']);
        $this->assertNotEmpty($found['photo']);
        $this->assertStringEndsWith('.webp', $found['photo']);
        Storage::disk('public')->assertExists($found['photo']);
    }

    public function test_superadmin_can_update_official_member_and_sync_signatory(): void
    {
        $payload = [
            'id' => 'off_ketua',
            'name' => 'K.H. Ahmad Syarifuddin Akbar, M.Ag',
            'position' => 'Ketua Umum Yayasan',
            'category' => 'Pengurus Harian',
            'is_signatory' => true,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->post(route('admin.settings.officials.member.save'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));

        $officials = Setting::getValue('org_officials');
        $found = collect($officials)->firstWhere('id', 'off_ketua');
        $this->assertNotNull($found);
        $this->assertEquals('K.H. Ahmad Syarifuddin Akbar, M.Ag', $found['name']);
        $this->assertEquals('Ketua Umum Yayasan', $found['position']);

        // Assert synced to receipt signatory
        $this->assertEquals('K.H. Ahmad Syarifuddin Akbar, M.Ag', Setting::getValue('org_leader_name'));
        $this->assertEquals('Ketua Umum Yayasan', Setting::getValue('org_leader_title'));
    }

    public function test_superadmin_can_delete_official_member_and_cleanup_photo(): void
    {
        $fakePhotoPath = 'uploads/organization/officials/to_delete.webp';
        Storage::disk('public')->put($fakePhotoPath, 'fake-image-content');

        $officials = [
            [
                'id' => 'off_target_delete',
                'name' => 'Pejabat Akan Dihapus',
                'position' => 'Staff Humas',
                'category' => 'Manajemen Pelaksana',
                'photo' => $fakePhotoPath,
                'order' => 10,
            ],
        ];
        Setting::setValue('org_officials', $officials, 'organization', 'json');

        $response = $this->actingAs($this->superAdmin)
            ->delete(route('admin.settings.officials.member.delete', 'off_target_delete'));

        $response->assertRedirect(route('admin.settings', ['tab' => 'officials']));
        $response->assertSessionHas('success');

        $updatedOfficials = Setting::getValue('org_officials');
        $this->assertNull(collect($updatedOfficials)->firstWhere('id', 'off_target_delete'));
        Storage::disk('public')->assertMissing($fakePhotoPath);
    }

    public function test_superadmin_can_update_dynamic_office_schedules(): void
    {
        $customSchedules = [
            [
                'id' => 'sch_1',
                'day_range' => 'Senin - Kamis',
                'start_time' => '07:30',
                'end_time' => '16:00',
                'timezone' => 'WIB',
                'status' => 'open',
                'note' => 'Pelayanan Terpadu',
            ],
            [
                'id' => 'sch_2',
                'day_range' => 'Jumat',
                'start_time' => '07:30',
                'end_time' => '15:30',
                'timezone' => 'WIB',
                'status' => 'open',
                'note' => 'Istirahat Shalat Jumat 11.30 - 13.00',
            ],
            [
                'id' => 'sch_3',
                'day_range' => 'Sabtu - Ahad',
                'start_time' => '',
                'end_time' => '',
                'timezone' => 'WIB',
                'status' => 'closed',
                'note' => 'Tutup (CS Online via WhatsApp)',
            ],
        ];

        $payload = [
            'org_email' => 'sekretariat@amalmulia.org',
            'org_phone' => '(021) 98765432',
            'org_office_schedules' => $customSchedules,
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.contact'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'contact']));
        $response->assertSessionHas('success');

        $savedSchedules = Setting::getValue('org_office_schedules');
        $this->assertIsArray($savedSchedules);
        $this->assertCount(3, $savedSchedules);
        $this->assertEquals('Senin - Kamis', $savedSchedules[0]['day_range']);
        $this->assertEquals('07:30', $savedSchedules[0]['start_time']);

        // Assert auto-generated concise summary in org_office_hours
        $hoursSummary = Setting::getValue('org_office_hours');
        $this->assertStringContainsString('Senin - Kamis: 07:30 - 16:00 WIB', $hoursSummary);
        $this->assertStringContainsString('Jumat: 07:30 - 15:30 WIB', $hoursSummary);
        $this->assertStringContainsString('Sabtu - Ahad: Tutup', $hoursSummary);
    }

    public function test_superadmin_can_access_policies_tab(): void
    {
        $response = $this->actingAs($this->superAdmin)->get(route('admin.settings', ['tab' => 'policies']));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Organization/Settings')
            ->where('initialTab', 'policies')
            ->has('organizationSettings.org_terms_conditions')
            ->has('organizationSettings.org_privacy_policy')
            ->has('organizationSettings.org_disclaimer')
        );
    }

    public function test_superadmin_can_update_policies_settings(): void
    {
        $payload = [
            'org_terms_conditions' => '<h3>Ketentuan Khusus</h3><p>Donatur wajib mengikuti peraturan donasi.</p>',
            'org_privacy_policy' => '<h3>Kebijakan Privasi Khusus</h3><p>Data dilindungi dengan enkripsi tinggi.</p>',
            'org_disclaimer' => '<h3>Sanggahan Khusus</h3><p>Yayasan bertindak sebagai amil.</p>',
            'org_terms_updated_at' => '2026-10-17',
        ];

        $response = $this->actingAs($this->superAdmin)
            ->put(route('admin.settings.policies'), $payload);

        $response->assertRedirect(route('admin.settings', ['tab' => 'policies']));
        $response->assertSessionHas('success');

        $this->assertEquals($payload['org_terms_conditions'], Setting::getValue('org_terms_conditions'));
        $this->assertEquals($payload['org_privacy_policy'], Setting::getValue('org_privacy_policy'));
        $this->assertEquals($payload['org_disclaimer'], Setting::getValue('org_disclaimer'));
        $this->assertEquals('2026-10-17', Setting::getValue('org_terms_updated_at'));
    }

    public function test_user_with_view_permission_cannot_update_policies(): void
    {
        $payload = [
            'org_terms_conditions' => 'Hacked terms',
        ];

        $response = $this->actingAs($this->viewOnlyUser)
            ->put(route('admin.settings.policies'), $payload);

        $response->assertStatus(403);
    }
}
