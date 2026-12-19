<?php

namespace Tests\Feature;

use App\Models\Action;
use App\Models\Faq;
use App\Models\Menu;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FaqTest extends TestCase
{
    use RefreshDatabase;

    protected User $superAdmin;
    protected User $viewOnlyUser;
    protected User $readOnlyUser;
    protected User $creatorUser;
    protected User $editorUser;
    protected User $updaterUser;
    protected User $deleterUser;
    protected User $unauthorizedUser;
    protected Faq $faq;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. RBAC setup
        $superAdminRole = Role::create([
            'name' => 'Super Administrator',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->superAdmin = User::factory()->create([
            'name' => 'Super Admin',
            'email' => 'superadmin@example.com',
            'role' => 'Superadmin',
        ]);
        $this->superAdmin->roles()->attach($superAdminRole);

        // Menu & Permissions for FAQs
        $menu = Menu::create([
            'name' => 'Tanya Jawab (FAQ)',
            'slug' => 'faqs',
            'route' => 'admin.faqs.index',
            'icon' => 'ki-outline ki-message-question',
            'order' => 4,
            'is_active' => true,
        ]);

        $viewAction = Action::firstOrCreate(['code' => 'view'], ['label' => 'View']);
        $readAction = Action::firstOrCreate(['code' => 'read'], ['label' => 'Read']);
        $createAction = Action::firstOrCreate(['code' => 'create'], ['label' => 'Create']);
        $editAction = Action::firstOrCreate(['code' => 'edit'], ['label' => 'Edit']);
        $updateAction = Action::firstOrCreate(['code' => 'update'], ['label' => 'Update']);
        $deleteAction = Action::firstOrCreate(['code' => 'delete'], ['label' => 'Delete']);

        $viewPerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $viewAction->id, 'name' => 'faqs.view']);
        $readPerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $readAction->id, 'name' => 'faqs.read']);
        $createPerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $createAction->id, 'name' => 'faqs.create']);
        $editPerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $editAction->id, 'name' => 'faqs.edit']);
        $updatePerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $updateAction->id, 'name' => 'faqs.update']);
        $deletePerm = Permission::create(['menu_id' => $menu->id, 'action_id' => $deleteAction->id, 'name' => 'faqs.delete']);

        // Roles & Users
        $viewRole = Role::create(['name' => 'FAQ Viewer', 'slug' => 'faq-viewer', 'is_superadmin' => false]);
        $viewRole->permissions()->attach($viewPerm);
        $this->viewOnlyUser = User::factory()->create(['name' => 'Viewer User', 'role' => 'Staff']);
        $this->viewOnlyUser->roles()->attach($viewRole);

        $readRole = Role::create(['name' => 'FAQ Reader', 'slug' => 'faq-reader', 'is_superadmin' => false]);
        $readRole->permissions()->attach($readPerm);
        $this->readOnlyUser = User::factory()->create(['name' => 'Reader User', 'role' => 'Staff']);
        $this->readOnlyUser->roles()->attach($readRole);

        $creatorRole = Role::create(['name' => 'FAQ Creator', 'slug' => 'faq-creator', 'is_superadmin' => false]);
        $creatorRole->permissions()->attach([$viewPerm->id, $createPerm->id]);
        $this->creatorUser = User::factory()->create(['name' => 'Creator User', 'role' => 'Staff']);
        $this->creatorUser->roles()->attach($creatorRole);

        $editorRole = Role::create(['name' => 'FAQ Editor', 'slug' => 'faq-editor', 'is_superadmin' => false]);
        $editorRole->permissions()->attach([$viewPerm->id, $editPerm->id]);
        $this->editorUser = User::factory()->create(['name' => 'Editor User', 'role' => 'Staff']);
        $this->editorUser->roles()->attach($editorRole);

        $updaterRole = Role::create(['name' => 'FAQ Updater', 'slug' => 'faq-updater', 'is_superadmin' => false]);
        $updaterRole->permissions()->attach([$viewPerm->id, $updatePerm->id]);
        $this->updaterUser = User::factory()->create(['name' => 'Updater User', 'role' => 'Staff']);
        $this->updaterUser->roles()->attach($updaterRole);

        $deleterRole = Role::create(['name' => 'FAQ Deleter', 'slug' => 'faq-deleter', 'is_superadmin' => false]);
        $deleterRole->permissions()->attach([$viewPerm->id, $deletePerm->id]);
        $this->deleterUser = User::factory()->create(['name' => 'Deleter User', 'role' => 'Staff']);
        $this->deleterUser->roles()->attach($deleterRole);

        $unauthRole = Role::create(['name' => 'No Access', 'slug' => 'no-access', 'is_superadmin' => false]);
        $this->unauthorizedUser = User::factory()->create(['name' => 'No Access User', 'role' => 'Staff']);
        $this->unauthorizedUser->roles()->attach($unauthRole);

        // 2. Initial FAQ Data
        $this->faq = Faq::create([
            'question' => 'Bagaimana cara konfirmasi donasi manual?',
            'answer' => 'Upload bukti transfer melalui form konfirmasi pada link tagihan donasi Anda.',
            'category' => ['Donasi', 'Manual'],
            'sort_order' => 1,
            'is_active' => true,
            'created_by_user_id' => $this->superAdmin->id,
        ]);
    }

    /* -------------------------------------------------------------------------- */
    /* RBAC & Authentication Tests                                                */
    /* -------------------------------------------------------------------------- */

    public function test_guest_is_redirected_to_login_on_index(): void
    {
        $response = $this->get(route('admin.faqs.index'));
        $response->assertRedirect(route('login'));
    }

    public function test_guest_cannot_store_update_or_delete_faq(): void
    {
        $this->post(route('admin.faqs.store'), ['question' => 'Q', 'answer' => 'A'])
            ->assertRedirect(route('login'));

        $this->put(route('admin.faqs.update', $this->faq->id), ['question' => 'Q', 'answer' => 'A'])
            ->assertRedirect(route('login'));

        $this->delete(route('admin.faqs.destroy', $this->faq->id))
            ->assertRedirect(route('login'));
    }

    public function test_unauthorized_user_receives_403_forbidden_on_index_and_search(): void
    {
        $this->actingAs($this->unauthorizedUser)
            ->get(route('admin.faqs.index'))
            ->assertStatus(403);

        $this->actingAs($this->unauthorizedUser)
            ->post(route('admin.faqs.search'), ['search' => 'donasi'])
            ->assertStatus(403);
    }

    public function test_user_with_view_permission_can_access_faq_index(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->get(route('admin.faqs.index'));
        $response->assertStatus(200);

        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Faqs/Index')
            ->has('faqs.data')
            ->has('categoryTags')
            ->has('filters')
        );
    }

    public function test_user_with_read_permission_can_access_faq_index(): void
    {
        $response = $this->actingAs($this->readOnlyUser)->get(route('admin.faqs.index'));
        $response->assertStatus(200);

        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Faqs/Index')
            ->has('faqs.data')
        );
    }

    public function test_user_without_create_permission_cannot_create_faq(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->post(route('admin.faqs.store'), [
            'question' => 'Unauthorized Question',
            'answer' => 'Unauthorized Answer',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error', fn ($msg) => str_contains($msg, 'faqs.create'));
        $this->assertDatabaseMissing('faqs', ['question' => 'Unauthorized Question']);
    }

    public function test_user_without_edit_permission_cannot_update_faq(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->put(route('admin.faqs.update', $this->faq->id), [
            'question' => 'Hacked Question',
            'answer' => 'Hacked Answer',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error', fn ($msg) => str_contains($msg, 'faqs.edit'));
        $this->assertEquals('Bagaimana cara konfirmasi donasi manual?', $this->faq->fresh()->question);
    }

    public function test_user_without_delete_permission_cannot_delete_faq(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->delete(route('admin.faqs.destroy', $this->faq->id));

        $response->assertRedirect();
        $response->assertSessionHas('error', fn ($msg) => str_contains($msg, 'faqs.delete'));
        $this->assertDatabaseHas('faqs', ['id' => $this->faq->id]);
    }

    public function test_superadmin_can_perform_all_faq_operations_without_explicit_permissions(): void
    {
        // 1. Superadmin can access index & search
        $this->actingAs($this->superAdmin)
            ->get(route('admin.faqs.index'))
            ->assertStatus(200);

        // 2. Superadmin can create
        $createResponse = $this->actingAs($this->superAdmin)->post(route('admin.faqs.store'), [
            'question' => 'Pertanyaan Superadmin',
            'answer' => 'Jawaban Superadmin',
            'category' => ['Superadmin', 'General'],
        ]);
        $createResponse->assertRedirect();
        $createResponse->assertSessionHas('success');
        $newFaq = Faq::where('question', 'Pertanyaan Superadmin')->firstOrFail();

        // 3. Superadmin can update
        $updateResponse = $this->actingAs($this->superAdmin)->put(route('admin.faqs.update', $newFaq->id), [
            'question' => 'Pertanyaan Superadmin (Updated)',
            'answer' => 'Jawaban Superadmin (Updated)',
            'category' => ['Superadmin'],
        ]);
        $updateResponse->assertRedirect();
        $updateResponse->assertSessionHas('success');
        $this->assertEquals('Pertanyaan Superadmin (Updated)', $newFaq->fresh()->question);

        // 4. Superadmin can delete
        $deleteResponse = $this->actingAs($this->superAdmin)->delete(route('admin.faqs.destroy', $newFaq->id));
        $deleteResponse->assertRedirect();
        $deleteResponse->assertSessionHas('success');
        $this->assertDatabaseMissing('faqs', ['id' => $newFaq->id]);
    }

    /* -------------------------------------------------------------------------- */
    /* CRUD & Business Logic Tests                                                */
    /* -------------------------------------------------------------------------- */

    public function test_can_search_faqs_via_post_endpoint_by_question(): void
    {
        $response = $this->actingAs($this->viewOnlyUser)->post(route('admin.faqs.search'), [
            'search' => 'konfirmasi',
            'per_page' => 10,
        ]);

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Faqs/Index')
            ->where('faqs.data.0.question', 'Bagaimana cara konfirmasi donasi manual?')
        );
    }

    public function test_can_search_faqs_by_answer_and_tags(): void
    {
        // Search by answer snippet
        $responseAnswer = $this->actingAs($this->viewOnlyUser)->post(route('admin.faqs.search'), [
            'search' => 'link tagihan',
        ]);
        $responseAnswer->assertStatus(200);
        $responseAnswer->assertInertia(fn (Assert $page) => $page
            ->where('faqs.total', 1)
            ->where('faqs.data.0.id', $this->faq->id)
        );

        // Search by tag
        $responseTag = $this->actingAs($this->viewOnlyUser)->post(route('admin.faqs.search'), [
            'search' => 'Manual',
        ]);
        $responseTag->assertStatus(200);
        $responseTag->assertInertia(fn (Assert $page) => $page
            ->where('faqs.total', 1)
            ->where('faqs.data.0.id', $this->faq->id)
        );
    }

    public function test_can_paginate_faqs_with_custom_per_page(): void
    {
        // Create 6 more FAQs
        for ($i = 1; $i <= 6; $i++) {
            Faq::create([
                'question' => "Pertanyaan Tambahan #{$i}",
                'answer' => "Jawaban Tambahan #{$i}",
                'category' => ['Umum'],
                'sort_order' => $i + 1,
                'is_active' => true,
            ]);
        }

        $response = $this->actingAs($this->viewOnlyUser)->post(route('admin.faqs.search'), [
            'per_page' => 5,
        ]);

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->where('faqs.per_page', 5)
            ->has('faqs.data', 5)
            ->where('faqs.total', 7)
        );
    }

    public function test_can_create_faq_successfully_with_array_tags(): void
    {
        $response = $this->actingAs($this->creatorUser)->post(route('admin.faqs.store'), [
            'question' => 'Apakah ada batas minimal donasi?',
            'answer' => 'Minimal donasi adalah Rp 10.000 untuk transaksi online.',
            'category' => ['Nominal', 'Donasi'],
            'sort_order' => 2,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('faqs', [
            'question' => 'Apakah ada batas minimal donasi?',
            'is_active' => 1,
            'sort_order' => 2,
        ]);

        $createdFaq = Faq::where('question', 'Apakah ada batas minimal donasi?')->firstOrFail();
        $this->assertEquals(['Nominal', 'Donasi'], $createdFaq->category);
        $this->assertEquals($this->creatorUser->id, $createdFaq->created_by_user_id);
    }

    public function test_can_create_faq_with_comma_separated_string_tags(): void
    {
        $response = $this->actingAs($this->creatorUser)->post(route('admin.faqs.store'), [
            'question' => 'Berapa lama proses verifikasi pembayaran?',
            'answer' => 'Verifikasi pembayaran otomatis berjalan dalam 1-5 menit.',
            'category' => 'Verifikasi, Pembayaran, Otomatis',
            'sort_order' => 3,
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $createdFaq = Faq::where('question', 'Berapa lama proses verifikasi pembayaran?')->firstOrFail();
        $this->assertEquals(['Verifikasi', 'Pembayaran', 'Otomatis'], $createdFaq->category);
    }

    public function test_faq_creation_validation_fails_when_required_fields_missing(): void
    {
        $response = $this->actingAs($this->creatorUser)->post(route('admin.faqs.store'), [
            'question' => '',
            'answer' => '',
        ]);

        $response->assertSessionHasErrors(['question', 'answer']);
    }

    public function test_faq_creation_validation_fails_when_question_exceeds_max_length(): void
    {
        $longQuestion = str_repeat('a', 501);
        $response = $this->actingAs($this->creatorUser)->post(route('admin.faqs.store'), [
            'question' => $longQuestion,
            'answer' => 'Jawaban valid',
        ]);

        $response->assertSessionHasErrors(['question']);
    }

    public function test_can_update_faq_successfully(): void
    {
        $response = $this->actingAs($this->editorUser)->put(route('admin.faqs.update', $this->faq->id), [
            'question' => 'Bagaimana cara konfirmasi donasi manual (Diperbarui)?',
            'answer' => 'Kirimkan bukti transfer via WhatsApp atau link tagihan.',
            'category' => ['Donasi Update', 'Bantuan'],
            'sort_order' => 5,
            'is_active' => false,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('faqs', [
            'id' => $this->faq->id,
            'question' => 'Bagaimana cara konfirmasi donasi manual (Diperbarui)?',
            'sort_order' => 5,
            'is_active' => 0,
        ]);
        $this->assertEquals(['Donasi Update', 'Bantuan'], $this->faq->fresh()->category);
    }

    public function test_user_with_update_permission_can_update_faq(): void
    {
        $response = $this->actingAs($this->updaterUser)->put(route('admin.faqs.update', $this->faq->id), [
            'question' => 'Pertanyaan diupdate oleh updater permission',
            'answer' => 'Jawaban diupdate oleh updater permission',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $this->assertEquals('Pertanyaan diupdate oleh updater permission', $this->faq->fresh()->question);
    }

    public function test_can_toggle_faq_active_status(): void
    {
        $this->assertTrue($this->faq->is_active);

        // Deactivate
        $this->actingAs($this->editorUser)->put(route('admin.faqs.update', $this->faq->id), [
            'question' => $this->faq->question,
            'answer' => $this->faq->answer,
            'is_active' => false,
        ]);
        $this->assertFalse($this->faq->fresh()->is_active);

        // Reactivate
        $this->actingAs($this->editorUser)->put(route('admin.faqs.update', $this->faq->id), [
            'question' => $this->faq->question,
            'answer' => $this->faq->answer,
            'is_active' => true,
        ]);
        $this->assertTrue($this->faq->fresh()->is_active);
    }

    public function test_can_delete_faq_successfully(): void
    {
        $response = $this->actingAs($this->deleterUser)->delete(route('admin.faqs.destroy', $this->faq->id));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseMissing('faqs', [
            'id' => $this->faq->id,
        ]);
    }
}
