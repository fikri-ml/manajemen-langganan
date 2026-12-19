<?php

namespace Database\Seeders;

use App\Models\PaymentBank;
use Illuminate\Database\Seeder;

class BankSeeder extends Seeder
{
    public function run(): void
    {
        $banks = [
            ['id' => 'BCA', 'name' => 'Bank Central Asia (BCA)', 'logo' => '/images/payments/bca.svg'],
            ['id' => 'MANDIRI', 'name' => 'Bank Mandiri', 'logo' => '/images/payments/mandiri.svg'],
            ['id' => 'BNI', 'name' => 'Bank Negara Indonesia (BNI)', 'logo' => '/images/payments/bni.svg'],
            ['id' => 'BRI', 'name' => 'Bank Rakyat Indonesia (BRI)', 'logo' => '/images/payments/bri.svg'],
            ['id' => 'BSI', 'name' => 'Bank Syariah Indonesia (BSI)', 'logo' => '/images/payments/bsi.svg'],
            ['id' => 'QRIS', 'name' => 'QRIS Standard Nasional', 'logo' => '/images/payments/qris.svg'],
            ['id' => 'GOPAY', 'name' => 'GoPay E-Wallet', 'logo' => '/images/payments/gopay.svg'],
            ['id' => 'OVO', 'name' => 'OVO E-Wallet', 'logo' => '/images/payments/ovo.svg'],
            ['id' => 'DANA', 'name' => 'DANA E-Wallet', 'logo' => '/images/payments/dana.svg'],
            ['id' => 'SHOPEEPAY', 'name' => 'ShopeePay E-Wallet', 'logo' => '/images/payments/shopeepay.svg'],
            ['id' => 'CASH', 'name' => 'Donasi Tunai / Offline', 'logo' => '/images/payments/cash.svg'],
        ];

        foreach ($banks as $b) {
            PaymentBank::updateOrCreate(['id' => $b['id']], $b);
        }
    }
}
