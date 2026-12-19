<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use App\Models\Transaction;
use App\Services\Payment\PaymentGatewayManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentGatewaySystemTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\DatabaseSeeder::class);
        $this->seed(\Database\Seeders\PaymentSeeder::class);
    }

    public function test_it_creates_offline_cash_transaction_and_auto_approves()
    {
        $campaign = Campaign::first();
        $cashMethod = PaymentMethod::where('code', 'cash_manual')->first();

        $transaction = Transaction::create([
            'transaction_number' => 'INV-CASH-001',
            'campaign_id' => $campaign?->id,
            'donor_name' => 'Donatur Hamba Allah',
            'donor_phone' => '081234567890',
            'amount' => 50000,
            'total_amount' => 50000,
            'payment_status' => 'PENDING',
        ]);

        $manager = app(PaymentGatewayManager::class);
        $processed = $manager->processTransaction($transaction, $cashMethod, ['received_by' => 'Kasir Masjid']);

        $this->assertEquals('PAID', $processed->payment_status);
        $this->assertNotNull($processed->paid_at);
        $this->assertStringStartsWith('CASH-', $processed->provider_reference);
    }

    public function test_it_creates_moota_bank_transfer_with_unique_code()
    {
        $campaign = Campaign::first();
        $mootaMethod = PaymentMethod::where('code', 'bca_moota')->first();

        $transaction = Transaction::create([
            'transaction_number' => 'INV-MOOTA-002',
            'campaign_id' => $campaign?->id,
            'donor_name' => 'Ahmad Fulani',
            'donor_phone' => '081987654321',
            'amount' => 100000,
            'total_amount' => 100000,
            'payment_status' => 'PENDING',
        ]);

        $manager = app(PaymentGatewayManager::class);
        $processed = $manager->processTransaction($transaction, $mootaMethod);

        $this->assertEquals('PENDING', $processed->payment_status);
        $this->assertGreaterThan(0, $processed->unique_code);
        $this->assertEquals($transaction->amount + $processed->unique_code, $processed->total_amount);
        $this->assertEquals('Bank Central Asia (BCA)', $processed->payment_instructions['bank_name'] ?? '');
    }

    public function test_it_handles_moota_webhook_matching_mutation()
    {
        $mootaMethod = PaymentMethod::where('code', 'bca_moota')->first();

        $transaction = Transaction::create([
            'transaction_number' => 'INV-MOOTA-MATCH-003',
            'donor_name' => 'Siti Hajar',
            'amount' => 200000,
            'unique_code' => 347,
            'total_amount' => 200347,
            'payment_status' => 'PENDING',
        ]);

        $driver = app(PaymentGatewayManager::class)->driver('MOOTA');
        $callbackResult = $driver->handleCallback([
            [
                'mutation_id' => 'MUT-999',
                'amount' => 200347,
                'type' => 'CR',
                'description' => 'TRANSFER VIA BCA SITI HAJAR',
            ],
        ]);

        $this->assertEquals('PAID', $callbackResult['status']);
        $this->assertEquals('INV-MOOTA-MATCH-003', $callbackResult['transaction_number']);
    }

    public function test_master_bank_and_logo_inheritance()
    {
        $bank = \App\Models\PaymentBank::find('BCA');
        $this->assertNotNull($bank);
        $this->assertEquals('/images/payments/bca.svg', $bank->logo);

        $method = PaymentMethod::where('code', 'bca_va_tripay')->first();
        $this->assertEquals('BCA', $method->payment_bank_id);
        $this->assertEquals('/images/payments/bca.svg', $method->effective_icon);
    }

    public function test_payment_category_crud_and_soft_delete()
    {
        $category = PaymentCategory::create([
            'id' => 'CRYPTO',
            'name' => 'Cryptocurrency',
            'description' => 'Pembayaran via Aset Kripto',
            'sort_order' => 99,
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('payment_categories', [
            'id' => 'CRYPTO',
            'name' => 'Cryptocurrency',
        ]);

        $category->update(['name' => 'Crypto Asset']);
        $this->assertEquals('Crypto Asset', $category->fresh()->name);

        $category->delete();
        $this->assertSoftDeleted('payment_categories', [
            'id' => 'CRYPTO',
        ]);
    }

    public function test_payment_method_soft_delete()
    {
        $method = PaymentMethod::where('code', 'bca_moota')->first();
        $this->assertNotNull($method);

        $methodId = $method->id;
        $method->delete();

        $this->assertSoftDeleted('payment_methods', [
            'id' => $methodId,
            'code' => 'bca_moota',
        ]);
        $this->assertNull(PaymentMethod::find($methodId));
        $this->assertNotNull(PaymentMethod::withTrashed()->find($methodId));
    }
}
