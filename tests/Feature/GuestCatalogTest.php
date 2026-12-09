<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GuestCatalogTest extends TestCase
{
    public function test_guest_catalog_page_renders_without_database_dependency(): void
    {
        $response = $this->get('/catalog');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guest/Catalog')
        );
    }

    public function test_guest_product_detail_page_renders_with_slug_prop(): void
    {
        $response = $this->get('/catalog/lisensi-website-klien-paket-pro-tahunan');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guest/ProductDetail')
            ->where('slug', 'lisensi-website-klien-paket-pro-tahunan')
        );
    }
}
