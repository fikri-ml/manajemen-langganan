<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BillingPortalTest extends TestCase
{
    public function test_root_renders_guest_catalog(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guest/Catalog')
        );
    }

    public function test_billing_portal_renders_ui_template(): void
    {
        $response = $this->get('/billing/portal');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Portal')
        );
    }

    public function test_billing_checkout_renders_ui_template(): void
    {
        $response = $this->get('/billing/checkout');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Checkout')
        );
    }

    public function test_billing_status_renders_ui_template_with_invoice_param(): void
    {
        $response = $this->get('/billing/status/INV-2026-0891');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Status')
            ->where('invoice', 'INV-2026-0891')
        );
    }
}
