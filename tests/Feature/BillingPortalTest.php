<?php

namespace Tests\Feature;

use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BillingPortalTest extends TestCase
{
    public function test_root_redirects_to_billing_portal(): void
    {
        $response = $this->get('/');

        $response->assertRedirect(route('billing.portal'));
    }

    public function test_billing_portal_renders_client_subscription_data(): void
    {
        $response = $this->get('/billing/portal');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Portal')
            ->where('client.company_name', 'PT Maju Karya Digital')
            ->where('subscription.license_key', 'LIC-MKD-2026-8841')
            ->where('subscription.domain', 'app.majukarya.co.id')
            ->has('invoices', 4)
        );
    }

    public function test_billing_checkout_renders_plans_and_defaults(): void
    {
        $response = $this->get('/billing/checkout');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Checkout')
            ->has('plans', 3)
            ->has('paymentMethods', 2)
        );
    }

    public function test_checkout_submission_redirects_to_activation_status(): void
    {
        $response = $this->post('/billing/checkout', [
            'plan' => 'pro',
            'cycle' => 'annual',
            'company_name' => 'PT Maju Karya Digital',
            'billing_email' => 'billing@majukarya.co.id',
            'domain' => 'app.majukarya.co.id',
            'payment_method' => 'autodebit',
        ]);

        $response->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertStringContainsString('/billing/status/INV-2026-', $location);
    }

    public function test_billing_status_renders_four_activation_stages(): void
    {
        $response = $this->get('/billing/status/INV-2026-0891');

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Billing/Status')
            ->where('order.invoice', 'INV-2026-0891')
            ->has('stages', 4)
        );
    }
}
