<?php

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_products_index_displays_seeded_catalog(): void
    {
        $this->seed(ProductSeeder::class);

        $response = $this->get('/billing/products');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Products')
            ->has('products', 6)
            ->where('metrics.total_products', 6)
            ->where('metrics.active_products', 4)
        );
    }

    public function test_products_index_filters_by_search_category_and_status(): void
    {
        $this->seed(ProductSeeder::class);

        $response = $this->get('/billing/products?search=SSL&category=Add-On+Lisensi&status=active');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Products')
            ->has('products', 1)
            ->where('products.0.sku', 'ADD-DOM-SSL')
        );
    }

    public function test_can_create_new_product(): void
    {
        $response = $this->post('/billing/products', [
            'name' => 'Lisensi Multi-Domain Starter',
            'sku' => 'prd-str-001',
            'category' => 'Paket Langganan',
            'billing_type' => 'monthly',
            'price' => 350000,
            'is_unlimited_stock' => false,
            'stock_quota' => 15,
            'status' => 'active',
            'description' => 'Paket starter untuk 2 domain website klien.',
        ]);

        $response->assertRedirect(route('billing.products.index'));
        $this->assertDatabaseHas('products', [
            'sku' => 'PRD-STR-001',
            'name' => 'Lisensi Multi-Domain Starter',
            'price' => 350000,
            'stock_quota' => 15,
        ]);
    }

    public function test_can_update_existing_product(): void
    {
        $product = Product::create([
            'sku' => 'MOD-TST-01',
            'name' => 'Modul Lama',
            'category' => 'Modul / Fitur',
            'billing_type' => 'monthly',
            'price' => 100000,
            'is_unlimited_stock' => false,
            'stock_quota' => 10,
            'status' => 'draft',
        ]);

        $response = $this->put("/billing/products/{$product->id}", [
            'name' => 'Modul Webhook Sync V2',
            'sku' => 'MOD-TST-01',
            'category' => 'Modul / Fitur',
            'billing_type' => 'annual',
            'price' => 950000,
            'is_unlimited_stock' => true,
            'stock_quota' => null,
            'status' => 'active',
            'description' => 'Diperbarui ke siklus tahunan unlimited.',
        ]);

        $response->assertRedirect(route('billing.products.index'));
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'name' => 'Modul Webhook Sync V2',
            'billing_type' => 'annual',
            'price' => 950000,
            'is_unlimited_stock' => true,
            'stock_quota' => null,
            'status' => 'active',
        ]);
    }

    public function test_can_toggle_product_status_and_delete(): void
    {
        $product = Product::create([
            'sku' => 'ADD-TGL-99',
            'name' => 'Add-On Backup Mingguan',
            'category' => 'Add-On Lisensi',
            'billing_type' => 'monthly',
            'price' => 150000,
            'is_unlimited_stock' => true,
            'status' => 'active',
        ]);

        $this->patch("/billing/products/{$product->id}/toggle-status")
            ->assertRedirect();
        $this->assertDatabaseHas('products', [
            'id' => $product->id,
            'status' => 'inactive',
        ]);

        $this->delete("/billing/products/{$product->id}")
            ->assertRedirect();
        $this->assertDatabaseMissing('products', [
            'id' => $product->id,
        ]);
    }
}
