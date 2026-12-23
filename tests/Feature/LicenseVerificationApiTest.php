<?php

namespace Tests\Feature;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\SubscriptionProduct;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class LicenseVerificationApiTest extends TestCase
{
    use DatabaseTransactions;

    protected function createLicenseForProduct(SubscriptionProduct $product, string $boundDomain, array $subOverrides = []): array
    {
        $member = User::factory()->create(['role' => 'Member', 'status' => 'Active']);

        $sub = ClientSubscription::create(array_merge([
            'user_id' => $member->id,
            'subscription_product_id' => $product->id,
            'client_name' => $member->name,
            'billing_email' => $member->email,
            'target_domain' => $boundDomain,
            'duration_months' => 12,
            'amount' => $product->price_12_months ?: $product->price_1_month,
            'setup_fee' => 0,
            'status' => ClientSubscription::STATUS_ACTIVE,
            'starts_at' => now()->subDays(10),
            'expires_at' => now()->addMonths(11),
            'grace_ends_at' => now()->addMonths(11)->addDays(7),
        ], $subOverrides));

        $license = ClientLicense::create([
            'client_subscription_id' => $sub->id,
            'license_key' => ClientLicense::generateUniqueKey(),
            'bound_domain' => $boundDomain,
            'status' => ClientLicense::STATUS_ACTIVE,
            'last_verified_at' => null,
        ]);

        return [$sub, $license];
    }

    public function test_domain_normalization_and_invalid_key_and_domain_mismatch(): void
    {
        $singleProduct = SubscriptionProduct::where('sku', 'PRD-BSC-MTH')->first()
            ?? SubscriptionProduct::create([
                'sku' => 'TST-SINGLE-' . strtoupper(Str::random(4)),
                'name' => 'Single Domain Test',
                'slug' => 'single-domain-' . strtolower(Str::random(4)),
                'category' => 'Paket Langganan',
                'short_description' => '1 domain website klien terikat eksklusif',
                'features' => ['1 domain website klien terikat eksklusif'],
                'price_1_month' => 100000,
                'quota_limit' => 1,
                'is_active' => true,
            ]);

        [$sub, $license] = $this->createLicenseForProduct($singleProduct, 'app.single.id');

        // 1. invalid_key -> 404
        $this->postJson('/api/v1/license/verify', [
            'license_key' => 'LIC-DOES-NOT-EXIST',
            'domain' => 'app.single.id',
        ])->assertStatus(404)
            ->assertJson([
                'valid' => false,
                'code' => 'invalid_key',
            ]);

        // 2. domain_mismatch (and subdomain on single-domain package) -> 403, does not update last_verified_at or leak bound_domain
        $mismatchRes = $this->postJson('/api/v1/license/verify', [
            'license_key' => $license->license_key,
            'domain' => 'sub.app.single.id',
        ])->assertStatus(403)
            ->assertJson([
                'valid' => false,
                'code' => 'domain_mismatch',
            ]);

        $this->assertArrayNotHasKey('bound_domain', $mismatchRes->json());
        $this->assertNull($license->fresh()->last_verified_at);

        // 3. Exact match with uppercase, scheme, port, path, query -> normalized & valid (200), updates last_verified_at
        $okRes = $this->postJson('/api/v1/license/verify', [
            'license_key' => strtolower($license->license_key),
            'domain' => 'HTTPS://App.Single.ID:8443/dashboard?foo=bar',
        ])->assertOk()
            ->assertJson([
                'valid' => true,
                'code' => 'active',
                'status' => 'ACTIVE',
                'bound_domain' => 'app.single.id',
            ]);

        $this->assertNotNull($okRes->json('verified_at'));
        $this->assertNotNull($license->fresh()->last_verified_at);
    }

    public function test_multi_subdomain_package_allows_child_subdomains(): void
    {
        $multiProduct = SubscriptionProduct::where('sku', 'PRD-PRO-YRL')->first()
            ?? SubscriptionProduct::create([
                'sku' => 'TST-MULTI-' . strtoupper(Str::random(4)),
                'name' => 'Multi Subdomain Test',
                'slug' => 'multi-sub-' . strtolower(Str::random(4)),
                'category' => 'Paket Langganan',
                'short_description' => 'Hingga 3 subdomain terikat',
                'features' => ['Hingga 3 subdomain website klien terikat'],
                'price_12_months' => 5000000,
                'quota_limit' => 3,
                'is_active' => true,
            ]);

        [$sub, $license] = $this->createLicenseForProduct($multiProduct, 'majukarya.co.id');

        $this->postJson('/api/v1/license/verify', [
            'license_key' => $license->license_key,
            'domain' => 'https://portal.majukarya.co.id:443/login',
        ])->assertOk()
            ->assertJson([
                'valid' => true,
                'code' => 'active',
                'status' => 'ACTIVE',
            ]);

        // Unrelated domain still rejected
        $this->postJson('/api/v1/license/verify', [
            'license_key' => $license->license_key,
            'domain' => 'evilmajukarya.co.id',
        ])->assertStatus(403)
            ->assertJson(['code' => 'domain_mismatch']);
    }

    public function test_grace_period_expired_and_admin_suspend_reflect_immediately(): void
    {
        $product = SubscriptionProduct::where('is_active', true)->firstOrFail();

        // Grace period -> valid: true, code: grace_period, updates last_verified_at
        [$graceSub, $graceLic] = $this->createLicenseForProduct($product, 'grace.example.id', [
            'status' => ClientSubscription::STATUS_GRACE_PERIOD,
            'expires_at' => now()->subDays(2),
            'grace_ends_at' => now()->addDays(5),
        ]);

        $this->postJson('/api/v1/license/verify', [
            'license_key' => $graceLic->license_key,
            'domain' => 'grace.example.id',
        ])->assertOk()
            ->assertJson([
                'valid' => true,
                'code' => 'grace_period',
                'status' => 'GRACE_PERIOD',
            ]);
        $this->assertNotNull($graceLic->fresh()->last_verified_at);

        // Expired -> 403, valid: false, code: expired, does NOT update last_verified_at
        [$expSub, $expLic] = $this->createLicenseForProduct($product, 'expired.example.id', [
            'status' => ClientSubscription::STATUS_ACTIVE,
            'expires_at' => now()->subDays(10),
            'grace_ends_at' => now()->subDays(3),
        ]);

        $this->postJson('/api/v1/license/verify', [
            'license_key' => $expLic->license_key,
            'domain' => 'expired.example.id',
        ])->assertStatus(403)
            ->assertJson([
                'valid' => false,
                'code' => 'expired',
                'status' => 'EXPIRED',
            ]);
        $this->assertNull($expLic->fresh()->last_verified_at);

        // Active -> Admin clicks Tangguhkan -> next verify returns suspended (403) without updating last_verified_at
        [$actSub, $actLic] = $this->createLicenseForProduct($product, 'suspend.example.id');
        $this->postJson('/api/v1/license/verify', [
            'license_key' => $actLic->license_key,
            'domain' => 'suspend.example.id',
        ])->assertOk();
        $verifiedBeforeSuspend = $actLic->fresh()->last_verified_at;

        $superadmin = User::where('email', 'superadmin@subsengine.id')->firstOrFail();
        $this->actingAs($superadmin, 'admin')
            ->patch("/dns-admin/licenses/{$actLic->id}/status", [
                'status' => ClientLicense::STATUS_SUSPENDED,
            ])
            ->assertRedirect();

        $this->postJson('/api/v1/license/verify', [
            'license_key' => $actLic->license_key,
            'domain' => 'suspend.example.id',
        ])->assertStatus(403)
            ->assertJson([
                'valid' => false,
                'code' => 'suspended',
                'status' => 'SUSPENDED',
            ]);

        $this->assertSame(
            $verifiedBeforeSuspend?->toIso8601String(),
            $actLic->fresh()->last_verified_at?->toIso8601String()
        );
    }
}
