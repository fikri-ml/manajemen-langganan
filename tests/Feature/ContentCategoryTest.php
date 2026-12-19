<?php

namespace Tests\Feature;

use App\Models\ContentCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContentCategoryTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $role = \App\Models\Role::create([
            'name' => 'Superadmin',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->adminUser = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->adminUser->roles()->attach($role);
    }

    public function test_can_list_content_categories(): void
    {
        ContentCategory::create([
            'name' => 'Kemanusiaan',
            'slug' => 'kemanusiaan',
            'type' => 'campaign',
            'description' => 'Bantuan bencana',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('admin.content-categories.index'));

        $response->assertStatus(200);
    }

    public function test_can_create_content_category_with_ulid(): void
    {
        $response = $this->actingAs($this->adminUser)
            ->post(route('admin.content-categories.store'), [
                'name' => 'Edukasi Zakat',
                'slug' => 'edukasi-zakat',
                'type' => 'article',
                'description' => 'Artikel edukasi zakat',
                'icon' => 'ki-outline ki-book',
                'order' => 1,
                'is_active' => true,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('content_categories', [
            'name' => 'Edukasi Zakat',
            'slug' => 'edukasi-zakat',
            'type' => 'article',
            'is_active' => 1,
        ]);

        $category = ContentCategory::where('slug', 'edukasi-zakat')->first();
        $this->assertNotNull($category);
        $this->assertEquals(26, strlen($category->id)); // ULID length is 26
    }

    public function test_can_filter_content_categories_by_type(): void
    {
        ContentCategory::create([
            'name' => 'Kajian Rutin',
            'slug' => 'kajian-rutin',
            'type' => 'event',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->post(route('admin.content-categories.search'), [
                'type' => 'event',
            ]);

        $response->assertStatus(200);
    }

    public function test_can_update_content_category(): void
    {
        $category = ContentCategory::create([
            'name' => 'Qurban Pelosok',
            'slug' => 'qurban-pelosok',
            'type' => 'qurban',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->put(route('admin.content-categories.update', $category->id), [
                'name' => 'Qurban Pelosok Updated',
                'slug' => 'qurban-pelosok',
                'type' => 'qurban',
                'description' => 'Deskripsi baru',
                'is_active' => false,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('content_categories', [
            'id' => $category->id,
            'name' => 'Qurban Pelosok Updated',
            'is_active' => 0,
        ]);
    }

    public function test_can_delete_content_category(): void
    {
        $category = ContentCategory::create([
            'name' => 'Kategori Hapus',
            'slug' => 'kategori-hapus',
            'type' => 'general',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->delete(route('admin.content-categories.destroy', $category->id));

        $response->assertRedirect();

        $this->assertDatabaseMissing('content_categories', [
            'id' => $category->id,
        ]);
    }
}
