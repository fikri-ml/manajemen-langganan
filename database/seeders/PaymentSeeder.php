<?php

namespace Database\Seeders;

use App\Models\PaymentBank;
use App\Models\PaymentCategory;
use App\Models\PaymentMethod;
use App\Models\PaymentProvider;
use Illuminate\Database\Seeder;

class PaymentSeeder extends Seeder
{
    public function run(): void
    {
        // 0. Seed Master Banks
        $this->call(BankSeeder::class);

        $bankBca = PaymentBank::find('BCA');
        $bankQris = PaymentBank::find('QRIS');
        $bankCash = PaymentBank::find('CASH');

        // 1. Seed Payment Categories
        $categories = [
            [
                'id' => 'CASH',
                'name' => 'Pembayaran Manual / Kasir',
                'description' => 'Pembayaran manual atau konfirmasi langsung melalui tim billing.',
                'sort_order' => 1,
            ],
            [
                'id' => 'BANK_TRANSFER',
                'name' => 'Transfer Bank (Verifikasi Otomatis)',
                'description' => 'Transfer bank manual dengan kode unik & verifikasi mutasi otomatis via Moota.',
                'sort_order' => 2,
            ],
            [
                'id' => 'VIRTUAL_ACCOUNT',
                'name' => 'Virtual Account',
                'description' => 'Pembayaran instan via Nomor Virtual Account BCA, Mandiri, BRI, BNI.',
                'sort_order' => 3,
            ],
            [
                'id' => 'EWALLET_QRIS',
                'name' => 'Dompet Digital & QRIS',
                'description' => 'Pembayaran instan via QRIS All Payment & E-Wallet (GoPay, OVO, ShopeePay).',
                'sort_order' => 4,
            ],
            [
                'id' => 'CONVENIENCE_STORE',
                'name' => 'Mini Market',
                'description' => 'Pembayaran melalui gerai Alfamart / Indomaret.',
                'sort_order' => 5,
            ],
        ];

        $catModels = [];
        foreach ($categories as $catData) {
            $catModels[$catData['id']] = PaymentCategory::updateOrCreate(
                ['id' => $catData['id']],
                $catData
            );
        }

        // 2. Seed Payment Providers
        $providers = [
            [
                'id' => 'CASH_OFFLINE',
                'name' => 'Billing Manual / Kasir',
                'driver_class' => 'Modules\Payment\Drivers\CashDriver',
                'config' => ['auto_approve' => true],
            ],
            [
                'id' => 'MOOTA',
                'name' => 'Moota.co (Robot Mutasi Bank)',
                'driver_class' => 'Modules\Payment\Drivers\MootaDriver',
                'config' => ['api_token' => '', 'webhook_secret' => ''],
            ],
            [
                'id' => 'TRIPAY',
                'name' => 'Tripay Payment Gateway',
                'driver_class' => 'Modules\Payment\Drivers\TripayDriver',
                'config' => ['merchant_code' => '', 'api_key' => '', 'private_key' => '', 'mode' => 'sandbox'],
            ],
            [
                'id' => 'DOKU',
                'name' => 'DOKU Payment Gateway',
                'driver_class' => 'Modules\Payment\Drivers\DokuDriver',
                'config' => ['mall_id' => '', 'shared_key' => '', 'mode' => 'sandbox'],
            ],
        ];

        $provModels = [];
        foreach ($providers as $provData) {
            $provModels[$provData['id']] = PaymentProvider::updateOrCreate(
                ['id' => $provData['id']],
                $provData
            );
        }

        // 3. Seed Default Payment Methods
        $methods = [
            [
                'category_code' => 'CASH',
                'provider_code' => 'CASH_OFFLINE',
                'payment_bank_id' => $bankCash?->id,
                'code' => 'cash_manual',
                'name' => 'Pembayaran Manual / Konfirmasi Kasir',
                'instructions' => json_encode([
                    [
                        'title' => 'Tim Billing / Kasir',
                        'steps' => [
                            'Hubungi tim billing atau datang ke kantor operasional.',
                            'Sampaikan nomor invoice tagihan langganan kepada petugas.',
                            'Lakukan pembayaran sesuai nominal {nominal}.',
                            'Petugas akan memvalidasi dan menerbitkan e-Invoice lunas.',
                        ],
                    ],
                ]),
                'fee_flat' => 0,
                'fee_percent' => 0,
                'sort_order' => 1,
            ],
            [
                'category_code' => 'BANK_TRANSFER',
                'provider_code' => 'MOOTA',
                'payment_bank_id' => $bankBca?->id,
                'code' => 'bca_moota',
                'name' => 'Transfer Bank BCA (Auto Moota)',
                'instructions' => json_encode([
                    [
                        'title' => 'BCA mobile (m-BCA)',
                        'steps' => [
                            'Buka aplikasi BCA mobile dan pilih menu m-Transfer.',
                            'Pilih Transfer Antar Rekening.',
                            'Masukkan nomor rekening 123-456-7890 a.n PT SubsEngine Teknologi Indonesia.',
                            'Masukkan nominal tagihan tepat: {nominal} (termasuk kode unik {kode_unik}).',
                            'Konfirmasi data dan masukkan PIN m-BCA.',
                        ],
                    ],
                    [
                        'title' => 'myBCA',
                        'steps' => [
                            'Buka aplikasi myBCA dan login.',
                            'Pilih menu Transfer > Ke Rekening BCA.',
                            'Masukkan nomor rekening tujuan 123-456-7890 dan nominal {nominal}.',
                            'Konfirmasi rincian transfer dan masukkan PIN myBCA Anda.',
                        ],
                    ],
                    [
                        'title' => 'ATM BCA',
                        'steps' => [
                            'Masukkan kartu ATM BCA dan 6 digit PIN Anda.',
                            'Pilih Transaksi Lainnya > Transfer > Ke Rek BCA.',
                            'Masukkan nomor rekening 123-456-7890 dan nominal {nominal}.',
                            'Pastikan nama penerima PT SubsEngine Teknologi Indonesia sudah sesuai lalu tekan Ya.',
                        ],
                    ],
                ]),
                'fee_flat' => 0,
                'fee_percent' => 0,
                'sort_order' => 2,
            ],
            [
                'category_code' => 'VIRTUAL_ACCOUNT',
                'provider_code' => 'TRIPAY',
                'payment_bank_id' => $bankBca?->id,
                'code' => 'bca_va_tripay',
                'name' => 'BCA Virtual Account (Tripay)',
                'instructions' => json_encode([
                    [
                        'title' => 'BCA mobile (m-BCA)',
                        'steps' => [
                            'Buka aplikasi BCA mobile dan pilih menu m-Transfer.',
                            'Pilih menu BCA Virtual Account.',
                            'Masukkan nomor Virtual Account yang tampil di tagihan.',
                            'Masukkan PIN m-BCA dan transaksi selesai.',
                        ],
                    ],
                    [
                        'title' => 'ATM BCA',
                        'steps' => [
                            'Masukkan Kartu ATM BCA dan PIN Anda.',
                            'Pilih Transaksi Lainnya > Transfer > ke Rekening BCA Virtual Account.',
                            'Masukkan nomor Virtual Account tujuan.',
                            'Pastikan nama dan nominal sesuai lalu tekan Ya.',
                        ],
                    ],
                ]),
                'fee_flat' => 4250,
                'fee_percent' => 0,
                'sort_order' => 3,
            ],
            [
                'category_code' => 'EWALLET_QRIS',
                'provider_code' => 'DOKU',
                'payment_bank_id' => $bankQris?->id,
                'code' => 'qris_doku',
                'name' => 'QRIS All Payment (DOKU)',
                'instructions' => json_encode([
                    [
                        'title' => 'QRIS All Payment',
                        'steps' => [
                            'Buka aplikasi Dompet Digital (GoPay, OVO, Dana, ShopeePay, LinkAja) atau Mobile Banking apa saja.',
                            'Pilih menu Bayar / Scan QR.',
                            'Arahkan kamera ke kode QRIS yang tampil di layar.',
                            'Pastikan nama merchant SubsEngine Platform dan nominal sudah sesuai.',
                            'Masukkan PIN aplikasi Anda untuk menyelesaikan pembayaran.',
                        ],
                    ],
                ]),
                'fee_flat' => 0,
                'fee_percent' => 0.7,
                'sort_order' => 4,
            ],
        ];

        foreach ($methods as $mData) {
            PaymentMethod::updateOrCreate(
                ['code' => $mData['code']],
                [
                    'payment_category_id' => $catModels[$mData['category_code']]->id,
                    'payment_provider_id' => $provModels[$mData['provider_code']]->id,
                    'payment_bank_id' => $mData['payment_bank_id'] ?? null,
                    'name' => $mData['name'],
                    'instructions' => $mData['instructions'],
                    'fee_flat' => $mData['fee_flat'],
                    'fee_percent' => $mData['fee_percent'],
                    'sort_order' => $mData['sort_order'],
                    'is_active' => true,
                ]
            );
        }
    }
}
