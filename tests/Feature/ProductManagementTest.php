<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProductManagementTest extends TestCase
{
    public function test_admin_root_redirects_to_admin_products(): void
    {
        $response = $this->get('/admin');

        $response->assertRedirect(route('admin.products.index'));
    }

    public function test_products_page_renders_under_admin_area_without_database_dependency(): void
    {
        $response = $this->get('/admin/products');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Products')
        );
    }
}
