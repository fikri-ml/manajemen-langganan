<?php

namespace Tests\Feature;

use App\Models\Action;
use App\Models\Menu;
use App\Models\PaymentBank;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\PaymentSeeder;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PaymentManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $viewerUser;
    protected User $creatorUser;
    protected User $editorUser;
    protected User $deleterUser;
    protected User $noAccessUser;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');

        // 1. Seed Master RBAC and Payment Data
        $this->seed(RbacSeeder::class);
        $this->seed(PaymentSeeder::class);

        // 2. Setup Superadmin
        $superAdminRole = Role::where('slug', 'superadmin')->first();
        $this->superAdmin = User::factory()->create([
            'name' => 'Super Administrator',
            'email' => 'superadmin_payment_test@opendonasi.id',
            'role' => 'Administrator',
        ]);
        $this->superAdmin->roles()->attach($superAdminRole);

        // 3. Permissions for Payments
        $viewPerm = Permission::where('name', 'payments.view')->first();
        $createPerm = Permission::where('name', 'payments.create')->first();
        $editPerm = Permission::where('name', 'payments.edit')->first();
        $deletePerm = Permission::where('name', 'payments.delete')->first();

        // 4. Role: Viewer (View Only)
        $viewerRole = Role::create([
            'name' => 'Payment Viewer',
            'slug' => 'payment-viewer',
            'is_superadmin' => false,
        ]);
        if ($viewPerm) {
            $viewerRole->permissions()->attach($viewPerm->id);
        }
        $this->viewerUser = User::factory()->create(['name' => 'Payment Viewer User']);
        $this->viewerUser->roles()->attach($viewerRole);

        // 5. Role: Creator (View + Create)
        $creatorRole = Role::create([
            'name' => 'Payment Creator',
            'slug' => 'payment-creator',
            'is_superadmin' => false,
        ]);
        if ($viewPerm && $createPerm) {
            $creatorRole->permissions()->attach([$viewPerm->id, $createPerm->id]);
        }
        $this->creatorUser = User::factory()->create(['name' => 'Payment Creator User']);
        $this->creatorUser->roles()->attach($creatorRole);

        // 6. Role: Editor (View + Edit)
        $editorRole = Role::create([
            'name' => 'Payment Editor',
            'slug' => 'payment-editor',
            'is_superadmin' => false,
        ]);
        if ($viewPerm && $editPerm) {
            $editorRole->permissions()->attach([$viewPerm->id, $editPerm->id]);
        }
        $this->editorUser = User::factory()->create(['name' => 'Payment Editor User']);
        $this->editorUser->roles()->attach($editorRole);

        // 7. Role: Deleter (View + Delete)
        $deleterRole = Role::create([
            'name' => 'Payment Deleter',
            'slug' => 'payment-deleter',
            'is_superadmin' => false,
        ]);
        if ($viewPerm && $deletePerm) {
            $deleterRole->permissions()->attach([$viewPerm->id, $deletePerm->id]);
        }
        $this->deleterUser = User::factory()->create(['name' => 'Payment Deleter User']);
        $this->deleterUser->roles()->attach($deleterRole);

        // 8. User without any payment access
        $noAccessRole = Role::create([
            'name' => 'No Access Payment',
            'slug' => 'no-access-payment',
            'is_superadmin' => false,
        ]);
        $this->noAccessUser = User::factory()->create(['name' => 'No Access Payment User']);
        $this->noAccessUser->roles()->attach($noAccessRole);
    }

    /* -------------------------------------------------------------------------- */
    /* 1. AUTHENTICATION & RBAC TESTS                                             */
    /* -------------------------------------------------------------------------- */

    public function test_guest_is_redirected_to_login(): void
    {
        $response = $this->get('/dns-admin/payments');
        $response->assertRedirect('/dns-admin/login');
    }

    public function test_user_without_permission_receives_403(): void
    {
        $response = $this->actingAs($this->noAccessUser)->get('/dns-admin/payments');
        $response->assertStatus(403);
    }

    public function test_user_with_view_permission_can_access_page_with_view_only_flags(): void
    {
        $response = $this->actingAs($this->viewerUser)->get('/dns-admin/payments');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Payments/Index')
            ->has('categories')
            ->has('providers')
            ->has('methods')
            ->has('banks')
            ->has('webhookUrls')
            ->where('canCreate', false)
            ->where('canEdit', false)
            ->where('canDelete', false)
        );
    }

    public function test_superadmin_receives_full_crud_permission_flags(): void
    {
        $response = $this->actingAs($this->superAdmin)->get('/dns-admin/payments');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Payments/Index')
            ->where('canCreate', true)
            ->where('canEdit', true)
            ->where('canDelete', true)
        );
    }

    public function test_user_without_create_permission_cannot_create_bank(): void
    {
        $response = $this->actingAs($this->viewerUser)->post('/dns-admin/payments/banks', [
            'id' => 'BANK_NEW',
            'name' => 'Bank Baru Tanpa Izin',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_banks', ['id' => 'BANK_NEW']);
    }

    public function test_user_without_edit_permission_cannot_update_bank(): void
    {
        $response = $this->actingAs($this->viewerUser)->put('/dns-admin/payments/banks/BCA', [
            'id' => 'BCA',
            'name' => 'BCA Modifikasi Ilegal',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_banks', ['name' => 'BCA Modifikasi Ilegal']);
    }

    public function test_user_without_delete_permission_cannot_delete_bank(): void
    {
        $response = $this->actingAs($this->viewerUser)->delete('/dns-admin/payments/banks/BCA');

        $response->assertSessionHas('error');
        $this->assertDatabaseHas('payment_banks', ['id' => 'BCA']);
    }

    public function test_user_without_create_permission_cannot_create_category(): void
    {
        $response = $this->actingAs($this->viewerUser)->post('/dns-admin/payments/categories', [
            'id' => 'CAT_NEW',
            'name' => 'Kategori Baru Tanpa Izin',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_categories', ['id' => 'CAT_NEW']);
    }

    public function test_user_without_edit_permission_cannot_update_category(): void
    {
        $response = $this->actingAs($this->viewerUser)->put('/dns-admin/payments/categories/CASH', [
            'id' => 'CASH',
            'name' => 'Kategori Diubah Ilegal',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_categories', ['name' => 'Kategori Diubah Ilegal']);
    }

    public function test_user_without_delete_permission_cannot_delete_category(): void
    {
        $response = $this->actingAs($this->viewerUser)->delete('/dns-admin/payments/categories/CASH');

        $response->assertSessionHas('error');
        $this->assertDatabaseHas('payment_categories', ['id' => 'CASH']);
    }

    public function test_user_without_create_permission_cannot_create_method(): void
    {
        $response = $this->actingAs($this->viewerUser)->post('/dns-admin/payments/methods', [
            'payment_category_id' => 'CASH',
            'payment_provider_id' => 'CASH_OFFLINE',
            'name' => 'Metode Tanpa Izin',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_methods', ['name' => 'Metode Tanpa Izin']);
    }

    public function test_user_without_edit_permission_cannot_update_method(): void
    {
        $method = PaymentMethod::first();
        $this->assertNotNull($method);

        $response = $this->actingAs($this->viewerUser)->put('/dns-admin/payments/methods/' . $method->id, [
            'payment_category_id' => $method->payment_category_id,
            'payment_provider_id' => $method->payment_provider_id,
            'name' => 'Nama Metode Diubah Ilegal',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_methods', ['name' => 'Nama Metode Diubah Ilegal']);
    }

    public function test_user_without_delete_permission_cannot_delete_method(): void
    {
        $method = PaymentMethod::first();
        $this->assertNotNull($method);

        $response = $this->actingAs($this->viewerUser)->delete('/dns-admin/payments/methods/' . $method->id);

        $response->assertSessionHas('error');
        $this->assertNotSoftDeleted('payment_methods', ['id' => $method->id]);
    }

    public function test_user_without_edit_permission_cannot_update_provider(): void
    {
        $response = $this->actingAs($this->viewerUser)->put('/dns-admin/payments/providers/TRIPAY', [
            'name' => 'Tripay Hacked Name',
        ]);

        $response->assertSessionHas('error');
        $this->assertDatabaseMissing('payment_providers', ['name' => 'Tripay Hacked Name']);
    }

    /* -------------------------------------------------------------------------- */
    /* 2. MASTER BANK FUNCTIONAL TESTS                                            */
    /* -------------------------------------------------------------------------- */

    public function test_creator_can_create_bank_with_logo_upload(): void
    {
        $file = UploadedFile::fake()->image('cimb_logo.png', 300, 300);

        $response = $this->actingAs($this->creatorUser)->post('/dns-admin/payments/banks', [
            'id' => 'CIMB',
            'name' => 'Bank CIMB Niaga',
            'logo' => $file,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_banks', [
            'id' => 'CIMB',
            'name' => 'Bank CIMB Niaga',
            'is_active' => 1,
        ]);

        $bank = PaymentBank::find('CIMB');
        $this->assertNotNull($bank->logo);
    }

    public function test_create_bank_validation_rejects_duplicate_id(): void
    {
        $response = $this->actingAs($this->creatorUser)->post('/dns-admin/payments/banks', [
            'id' => 'BCA', // already seeded in database
            'name' => 'Bank Central Asia Duplikat',
        ]);

        $response->assertSessionHasErrors(['id']);
    }

    public function test_editor_can_update_bank_details(): void
    {
        $response = $this->actingAs($this->editorUser)->put('/dns-admin/payments/banks/BCA', [
            'id' => 'BCA',
            'name' => 'Bank Central Asia (BCA) Updated',
            'is_active' => false,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_banks', [
            'id' => 'BCA',
            'name' => 'Bank Central Asia (BCA) Updated',
            'is_active' => 0,
        ]);
    }

    public function test_deleter_can_delete_bank(): void
    {
        $bank = PaymentBank::create([
            'id' => 'BANK_TEMPORARY',
            'name' => 'Bank Sementara',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->deleterUser)->delete('/dns-admin/payments/banks/BANK_TEMPORARY');

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('payment_banks', ['id' => 'BANK_TEMPORARY']);
    }

    /* -------------------------------------------------------------------------- */
    /* 3. PAYMENT CATEGORY FUNCTIONAL TESTS                                       */
    /* -------------------------------------------------------------------------- */

    public function test_creator_can_create_payment_category(): void
    {
        $response = $this->actingAs($this->creatorUser)->post('/dns-admin/payments/categories', [
            'id' => 'CREDIT_CARD',
            'name' => 'Kartu Kredit / Debit Online',
            'description' => 'Menerima pembayaran visa & mastercard',
            'sort_order' => 6,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_categories', [
            'id' => 'CREDIT_CARD',
            'name' => 'Kartu Kredit / Debit Online',
            'sort_order' => 6,
            'is_active' => 1,
        ]);
    }

    public function test_create_category_validation_rejects_duplicate_id(): void
    {
        $response = $this->actingAs($this->creatorUser)->post('/dns-admin/payments/categories', [
            'id' => 'VIRTUAL_ACCOUNT', // already seeded
            'name' => 'Virtual Account Duplikat',
        ]);

        $response->assertSessionHasErrors(['id']);
    }

    public function test_editor_can_update_payment_category(): void
    {
        $response = $this->actingAs($this->editorUser)->put('/dns-admin/payments/categories/VIRTUAL_ACCOUNT', [
            'id' => 'VIRTUAL_ACCOUNT',
            'name' => 'Virtual Account Nasional (BCA, Mandiri, BRI)',
            'description' => 'Deskripsi diperbarui',
            'sort_order' => 2,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_categories', [
            'id' => 'VIRTUAL_ACCOUNT',
            'name' => 'Virtual Account Nasional (BCA, Mandiri, BRI)',
            'sort_order' => 2,
        ]);
    }

    public function test_deleter_can_delete_payment_category(): void
    {
        $category = PaymentCategory::create([
            'id' => 'CAT_DELETE_TEST',
            'name' => 'Kategori Uji Hapus',
            'sort_order' => 99,
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->deleterUser)->delete('/dns-admin/payments/categories/CAT_DELETE_TEST');

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertSoftDeleted('payment_categories', ['id' => 'CAT_DELETE_TEST']);
    }

    /* -------------------------------------------------------------------------- */
    /* 4. PAYMENT METHOD FUNCTIONAL TESTS                                         */
    /* -------------------------------------------------------------------------- */

    public function test_creator_can_create_payment_method_with_instruction_channels(): void
    {
        $instructions = [
            [
                'title' => 'm-BCA',
                'steps' => [
                    'Buka aplikasi BCA Mobile.',
                    'Pilih menu m-Transfer lalu transfer ke {nomor_rekening}.',
                    'Masukkan nominal {nominal} lalu konfirmasi PIN.',
                ],
            ],
            [
                'title' => 'ATM BCA',
                'steps' => [
                    'Masukkan kartu ATM dan PIN.',
                    'Pilih Transaksi Lainnya > Transfer.',
                ],
            ],
        ];

        $response = $this->actingAs($this->creatorUser)->post('/dns-admin/payments/methods', [
            'payment_category_id' => 'VIRTUAL_ACCOUNT',
            'payment_provider_id' => 'TRIPAY',
            'payment_bank_id' => 'BCA',
            'name' => 'BCA Virtual Account Official',
            'code' => 'bca_va_official_test',
            'fee_type' => 'FLAT',
            'fee_flat' => 4500,
            'fee_percent' => 0,
            'fee_bearer' => 'DONOR',
            'min_amount' => 10000,
            'max_amount' => 50000000,
            'instructions' => $instructions,
            'sort_order' => 1,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_methods', [
            'code' => 'bca_va_official_test',
            'name' => 'BCA Virtual Account Official',
            'fee_flat' => 4500,
            'fee_bearer' => 'DONOR',
            'min_amount' => 10000,
        ]);

        $method = PaymentMethod::where('code', 'bca_va_official_test')->first();
        $this->assertNotNull($method);
        $this->assertStringContainsString('m-BCA', $method->instructions);
    }

    public function test_editor_can_update_payment_method_and_routing(): void
    {
        $method = PaymentMethod::where('code', 'bca_va_tripay')->first();
        $this->assertNotNull($method);

        $response = $this->actingAs($this->editorUser)->put('/dns-admin/payments/methods/' . $method->id, [
            'payment_category_id' => $method->payment_category_id,
            'payment_provider_id' => $method->payment_provider_id,
            'payment_bank_id' => $method->payment_bank_id,
            'name' => 'BCA VA Special Updated',
            'code' => 'bca_va_tripay',
            'fee_type' => 'PERCENT',
            'fee_flat' => 0,
            'fee_percent' => 1.5,
            'fee_bearer' => 'ORGANIZATION',
            'min_amount' => 20000,
            'is_active' => false,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('payment_methods', [
            'id' => $method->id,
            'name' => 'BCA VA Special Updated',
            'fee_percent' => 1.5,
            'fee_bearer' => 'ORGANIZATION',
            'min_amount' => 20000,
            'is_active' => 0,
        ]);
    }

    public function test_deleter_can_delete_payment_method_with_soft_delete(): void
    {
        $method = PaymentMethod::create([
            'payment_category_id' => 'VIRTUAL_ACCOUNT',
            'payment_provider_id' => 'TRIPAY',
            'payment_bank_id' => 'BCA',
            'name' => 'Temporary Method to Delete',
            'code' => 'temp_va_to_delete',
            'fee_type' => 'FLAT',
            'fee_flat' => 1000,
            'fee_percent' => 0,
            'fee_bearer' => 'DONOR',
            'min_amount' => 10000,
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->deleterUser)->delete('/dns-admin/payments/methods/' . $method->id);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertSoftDeleted('payment_methods', ['id' => $method->id]);
    }

    /* -------------------------------------------------------------------------- */
    /* 5. GATEWAY PROVIDER FUNCTIONAL TESTS                                       */
    /* -------------------------------------------------------------------------- */

    public function test_editor_can_update_gateway_provider_configuration(): void
    {
        $provider = PaymentProvider::find('TRIPAY');
        $this->assertNotNull($provider);

        $response = $this->actingAs($this->editorUser)->put('/dns-admin/payments/providers/TRIPAY', [
            'name' => 'Tripay Payment Gateway Production',
            'is_active' => true,
            'config' => [
                'merchant_code' => 'LIVE-T12345',
                'mode' => 'production',
                'api_key' => 'LIVE-API-KEY-987654321',
            ],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $provider->refresh();
        $this->assertEquals('Tripay Payment Gateway Production', $provider->name);
        $this->assertEquals('LIVE-T12345', $provider->config['merchant_code']);
        $this->assertEquals('production', $provider->config['mode']);
    }

    /* -------------------------------------------------------------------------- */
    /* 6. WEBHOOK RECEIVER URLS TEST                                              */
    /* -------------------------------------------------------------------------- */

    public function test_webhook_urls_contain_all_required_gateway_callbacks(): void
    {
        $response = $this->actingAs($this->viewerUser)->get('/dns-admin/payments');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->has('webhookUrls.MOOTA')
            ->has('webhookUrls.TRIPAY')
            ->has('webhookUrls.DOKU')
            ->has('webhookUrls.MIDTRANS')
            ->where('webhookUrls.MOOTA', fn ($url) => str_contains($url, '/api/v1/payments/callback/moota'))
            ->where('webhookUrls.TRIPAY', fn ($url) => str_contains($url, '/api/v1/payments/callback/tripay'))
            ->where('webhookUrls.DOKU', fn ($url) => str_contains($url, '/api/v1/payments/callback/doku'))
            ->where('webhookUrls.MIDTRANS', fn ($url) => str_contains($url, '/api/v1/payments/callback/midtrans'))
        );
    }
}
