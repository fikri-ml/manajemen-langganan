<?php

namespace Database\Seeders;

use App\Models\ClientLicense;
use App\Models\ClientSubscription;
use App\Models\PaymentMethod;
use App\Models\SubscriptionProduct;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientSubscriptionSeeder extends Seeder
{
    /**
     * Seed sample client subscriptions, licenses, and transactions (ACTIVE & GRACE_PERIOD).
     */
    public function run(): void
    {
        $demoUser = User::firstOrCreate(
            ['email' => 'demo.client@subsengine.test'],
            [
                'name' => 'PT Maju Karya Digital',
                'password' => 'demo-client-password',
                'role' => 'Member',
                'status' => 'Active',
            ]
        );

        $proProduct = SubscriptionProduct::where('sku', 'PRD-PRO-YRL')->first()
            ?? SubscriptionProduct::where('is_active', true)->firstOrFail();
        $basicProduct = SubscriptionProduct::where('sku', 'PRD-BSC-MTH')->first() ?? $proProduct;
        $addonProduct = SubscriptionProduct::where('sku', 'ADD-DOM-SSL')->first() ?? $proProduct;

        $paymentMethod = PaymentMethod::where('is_active', true)
            ->where('payment_provider_id', '!=', 'CASH_OFFLINE')
            ->first() ?? PaymentMethod::where('is_active', true)->first();

        // 1. GRACE_PERIOD (Demo Client owned by demo.client@subsengine.test)
        $subGrace = ClientSubscription::updateOrCreate(
            ['target_domain' => 'app.majukarya.co.id'],
            [
                'user_id' => $demoUser->id,
                'subscription_product_id' => $proProduct->id,
                'client_name' => 'PT Maju Karya Digital',
                'billing_email' => $demoUser->email,
                'duration_months' => 12,
                'amount' => $proProduct->price_12_months,
                'setup_fee' => 0,
                'status' => ClientSubscription::STATUS_GRACE_PERIOD,
                'starts_at' => now()->subYear(),
                'expires_at' => now()->subDays(2),
                'grace_ends_at' => now()->addDays(5),
                'auto_renew' => true,
            ]
        );

        ClientLicense::updateOrCreate(
            ['client_subscription_id' => $subGrace->id],
            [
                'license_key' => 'LIC-MKD0-2026-8841',
                'bound_domain' => $subGrace->target_domain,
                'status' => ClientLicense::STATUS_GRACE_PERIOD,
                'last_verified_at' => now()->subHours(2),
            ]
        );

        Transaction::updateOrCreate(
            ['transaction_number' => 'INV-20251209-PRO881'],
            [
                'donor_id' => $demoUser->id,
                'client_subscription_id' => $subGrace->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_provider_id' => $paymentMethod?->payment_provider_id ?? 'TRIPAY',
                'donor_name' => $subGrace->client_name,
                'donor_email' => $subGrace->billing_email,
                'amount' => $proProduct->price_12_months,
                'unique_code' => 0,
                'fee_amount' => 0,
                'total_amount' => $proProduct->price_12_months,
                'payment_status' => 'PAID',
                'paid_at' => now()->subYear(),
                'notes' => "Aktivasi {$proProduct->name} (12 bulan) - {$subGrace->target_domain}",
            ]
        );

        Transaction::updateOrCreate(
            ['transaction_number' => 'INV-REN-20261209-8841'],
            [
                'donor_id' => $demoUser->id,
                'client_subscription_id' => $subGrace->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_provider_id' => $paymentMethod?->payment_provider_id ?? 'TRIPAY',
                'donor_name' => $subGrace->client_name,
                'donor_email' => $subGrace->billing_email,
                'amount' => $proProduct->price_12_months,
                'unique_code' => 0,
                'fee_amount' => 0,
                'total_amount' => $proProduct->price_12_months,
                'payment_status' => 'PENDING',
                'expired_at' => now()->addDays(5),
                'notes' => "Perpanjangan {$proProduct->name} (12 bulan) - {$subGrace->target_domain}",
            ]
        );

        // 2. ACTIVE Basic
        $subActive1 = ClientSubscription::updateOrCreate(
            ['target_domain' => 'portal.bintangnusantara.id'],
            [
                'user_id' => null,
                'subscription_product_id' => $basicProduct->id,
                'client_name' => 'CV Bintang Nusantara',
                'billing_email' => 'billing@bintangnusantara.id',
                'duration_months' => 3,
                'amount' => $basicProduct->price_3_months,
                'setup_fee' => 0,
                'status' => ClientSubscription::STATUS_ACTIVE,
                'starts_at' => now()->subMonth(),
                'expires_at' => now()->addMonths(2),
                'grace_ends_at' => now()->addMonths(2)->addDays(7),
                'auto_renew' => false,
            ]
        );

        ClientLicense::updateOrCreate(
            ['client_subscription_id' => $subActive1->id],
            [
                'license_key' => 'LIC-BNT0-2026-4412',
                'bound_domain' => $subActive1->target_domain,
                'status' => ClientLicense::STATUS_ACTIVE,
                'last_verified_at' => now()->subMinutes(15),
            ]
        );

        Transaction::updateOrCreate(
            ['transaction_number' => 'INV-20261111-BSC204'],
            [
                'client_subscription_id' => $subActive1->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_provider_id' => $paymentMethod?->payment_provider_id ?? 'MOOTA',
                'donor_name' => $subActive1->client_name,
                'donor_email' => $subActive1->billing_email,
                'amount' => $basicProduct->price_3_months,
                'unique_code' => 0,
                'fee_amount' => 0,
                'total_amount' => $basicProduct->price_3_months,
                'payment_status' => 'PAID',
                'paid_at' => now()->subMonth(),
                'notes' => "Langganan {$basicProduct->name} (3 bulan) - {$subActive1->target_domain}",
            ]
        );

        // 3. ACTIVE Pro
        $subActive2 = ClientSubscription::updateOrCreate(
            ['target_domain' => 'web.sinarinovasi.co.id'],
            [
                'user_id' => null,
                'subscription_product_id' => $proProduct->id,
                'client_name' => 'PT Sinar Inovasi Mandiri',
                'billing_email' => 'finance@sinarinovasi.co.id',
                'duration_months' => 12,
                'amount' => $proProduct->price_12_months,
                'setup_fee' => 0,
                'status' => ClientSubscription::STATUS_ACTIVE,
                'starts_at' => now()->subMonths(2),
                'expires_at' => now()->addMonths(10),
                'grace_ends_at' => now()->addMonths(10)->addDays(7),
                'auto_renew' => true,
            ]
        );

        ClientLicense::updateOrCreate(
            ['client_subscription_id' => $subActive2->id],
            [
                'license_key' => 'LIC-SIN0-2026-7723',
                'bound_domain' => $subActive2->target_domain,
                'status' => ClientLicense::STATUS_ACTIVE,
                'last_verified_at' => now()->subMinutes(5),
            ]
        );

        Transaction::updateOrCreate(
            ['transaction_number' => 'INV-20261011-PRO723'],
            [
                'client_subscription_id' => $subActive2->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_provider_id' => $paymentMethod?->payment_provider_id ?? 'TRIPAY',
                'donor_name' => $subActive2->client_name,
                'donor_email' => $subActive2->billing_email,
                'amount' => $proProduct->price_12_months,
                'unique_code' => 0,
                'fee_amount' => 0,
                'total_amount' => $proProduct->price_12_months,
                'payment_status' => 'PAID',
                'paid_at' => now()->subMonths(2),
                'notes' => "Langganan {$proProduct->name} (12 bulan) - {$subActive2->target_domain}",
            ]
        );

        // 4. PENDING Add-On
        $subPending = ClientSubscription::updateOrCreate(
            ['target_domain' => 'cms.karyamandiri.id'],
            [
                'user_id' => null,
                'subscription_product_id' => $addonProduct->id,
                'client_name' => 'Karya Mandiri Tech',
                'billing_email' => 'ops@karyamandiri.id',
                'duration_months' => 12,
                'amount' => $addonProduct->price_12_months,
                'setup_fee' => 0,
                'status' => ClientSubscription::STATUS_PENDING,
                'auto_renew' => false,
            ]
        );

        Transaction::updateOrCreate(
            ['transaction_number' => 'INV-20261211-ADD091'],
            [
                'client_subscription_id' => $subPending->id,
                'payment_method_id' => $paymentMethod?->id,
                'payment_provider_id' => $paymentMethod?->payment_provider_id ?? 'DOKU',
                'donor_name' => $subPending->client_name,
                'donor_email' => $subPending->billing_email,
                'amount' => $addonProduct->price_12_months,
                'unique_code' => 0,
                'fee_amount' => 0,
                'total_amount' => $addonProduct->price_12_months,
                'payment_status' => 'PENDING',
                'expired_at' => now()->addHours(24),
                'notes' => "Langganan {$addonProduct->name} (12 bulan) - {$subPending->target_domain}",
            ]
        );
    }
}
