<?php

namespace Database\Seeders;

use App\Models\SubscriptionProduct;
use Illuminate\Database\Seeder;

class SubscriptionProductSeeder extends Seeder
{
    /**
     * Seed subscription products catalog.
     */
    public function run(): void
    {
        $products = [
            [
                'sku' => 'PRD-PRO-YRL',
                'name' => 'Lisensi Website Klien - Paket Pro Tahunan',
                'slug' => 'lisensi-website-klien-paket-pro-tahunan',
                'category' => 'Paket Langganan',
                'short_description' => 'Lisensi penuh aplikasi web bisnis hingga 3 subdomain terikat, Auto-Debit, dan Webhook Sync real-time.',
                'description' => "Paket Pro Tahunan dirancang untuk website bisnis dan aplikasi web klien yang membutuhkan keandalan tinggi, sinkronisasi pembayaran otomatis, serta perlindungan lisensi berbasis domain.\n\nSetiap aktivasi menerbitkan License Key unik yang langsung terikat ke domain utama dan hingga 3 subdomain klien, lengkap dengan perpanjangan otomatis via Auto-debit Xendit atau Invoice VA/QRIS.",
                'features' => [
                    'Hingga 3 subdomain website klien terikat',
                    'Auto-Debit Xendit & Invoice Otomatis VA/QRIS',
                    'Webhook Sync real-time dengan retry otomatis',
                    'Backup harian retensi 30 hari & lingkungan staging',
                ],
                'thumbnail' => null,
                'price_1_month' => 500000,
                'price_3_months' => 1500000,
                'price_6_months' => 3000000,
                'price_12_months' => 5000000,
                'setup_fee' => 0,
                'quota_limit' => null,
                'is_active' => true,
            ],
            [
                'sku' => 'PRD-BSC-MTH',
                'name' => 'Lisensi Website Klien - Paket Basic Bulanan',
                'slug' => 'lisensi-website-klien-paket-basic-bulanan',
                'category' => 'Paket Langganan',
                'short_description' => 'Paket langganan bulanan untuk 1 domain website klien dengan SSL otomatis dan backup harian 7 hari.',
                'description' => "Paket Basic Bulanan cocok untuk company profile, landing page produk, maupun portal informasi klien dengan biaya awal yang ringan dan fleksibel per bulan.\n\nSudah termasuk penerbitan sertifikat SSL TLS 1.3 otomatis, validasi License Key ringan, dan webhook notifikasi status tagihan.",
                'features' => [
                    '1 domain website klien terikat eksklusif',
                    'Penerbitan License Key & SSL TLS 1.3 otomatis',
                    'Webhook Sync standar untuk status langganan',
                    'Backup harian otomatis dengan retensi 7 hari',
                ],
                'thumbnail' => null,
                'price_1_month' => 250000,
                'price_3_months' => 750000,
                'price_6_months' => 1500000,
                'price_12_months' => 2500000,
                'setup_fee' => 0,
                'quota_limit' => null,
                'is_active' => true,
            ],
            [
                'sku' => 'ADD-DOM-SSL',
                'name' => 'Custom Domain + SSL Dedicated',
                'slug' => 'custom-domain-ssl-dedicated',
                'category' => 'Add-On Lisensi',
                'short_description' => 'Binding domain tambahan di luar kuota paket utama lengkap dengan sertifikat SSL TLS 1.3.',
                'description' => "Add-on Custom Domain + SSL Dedicated memungkinkan klien menghubungkan domain merek tambahan ke satu instance aplikasi tanpa harus membeli paket langganan terpisah.\n\nProses verifikasi DNS CNAME dan pembaruan sertifikat SSL berjalan otomatis tanpa downtime.",
                'features' => [
                    'Penambahan 1 custom domain di luar kuota paket utama',
                    'Sertifikat SSL Dedicated TLS 1.3 dengan auto-renewal',
                    'Verifikasi DNS & binding otomatis ke License Key aktif',
                    'Dukungan redirect HTTPS & HSTS siap pakai',
                ],
                'thumbnail' => null,
                'price_1_month' => 75000,
                'price_3_months' => 225000,
                'price_6_months' => 450000,
                'price_12_months' => 750000,
                'setup_fee' => 0,
                'quota_limit' => 25,
                'is_active' => true,
            ],
            [
                'sku' => 'MOD-WHK-PRO',
                'name' => 'Modul Dedicated Webhook Sync & Audit Log',
                'slug' => 'modul-dedicated-webhook-sync-audit-log',
                'category' => 'Modul / Fitur',
                'short_description' => 'Antrean webhook khusus berlatensi rendah dengan retry otomatis dan retensi audit log 90 hari.',
                'description' => "Modul Dedicated Webhook Sync memberikan worker antrean terpisah untuk pengiriman event billing (invoice.paid, subscription.renewed, license.suspended) ke endpoint website klien.\n\nDilengkapi tanda tangan HMAC-SHA256, exponential backoff retry, dan riwayat audit log lengkap selama 90 hari.",
                'features' => [
                    'Worker antrean webhook dedicated berlatensi rendah',
                    'Validasi signature HMAC-SHA256 & auto-retry 5x',
                    'Retensi audit log event webhook hingga 90 hari',
                    'Panel inspeksi payload & status delivery real-time',
                ],
                'thumbnail' => null,
                'price_1_month' => 350000,
                'price_3_months' => 1050000,
                'price_6_months' => 2100000,
                'price_12_months' => 3500000,
                'setup_fee' => 0,
                'quota_limit' => 12,
                'is_active' => true,
            ],
            [
                'sku' => 'SET-INF-001',
                'name' => 'Biaya Setup Awal, Provisioning & Migrasi Database',
                'slug' => 'biaya-setup-awal-provisioning-migrasi-database',
                'category' => 'Setup & Infrastruktur',
                'short_description' => 'Layanan onboarding satu kali untuk provisioning instance terisolasi, DNS, dan migrasi database klien.',
                'description' => "Paket layanan onboarding satu kali yang dikerjakan langsung saat aktivasi klien baru agar website langsung siap produksi tanpa konfigurasi manual dari tim klien.\n\nMencakup setup container aplikasi terisolasi di region Jakarta, konfigurasi DNS & SSL, serta impor data awal.",
                'features' => [
                    'Provisioning container & database terisolasi (ap-southeast-1)',
                    'Konfigurasi DNS, domain target, dan sertifikat SSL',
                    'Migrasi data awal & verifikasi integritas skema',
                    'Uji coba endpoint Webhook Sync sebelum go-live',
                ],
                'thumbnail' => null,
                'price_1_month' => 0,
                'price_3_months' => 0,
                'price_6_months' => 0,
                'price_12_months' => 0,
                'setup_fee' => 1500000,
                'quota_limit' => 5,
                'is_active' => true,
            ],
            [
                'sku' => 'ADD-STG-ENV',
                'name' => 'Staging Environment & Auto-Backup Harian',
                'slug' => 'staging-environment-auto-backup-harian',
                'category' => 'Setup & Infrastruktur',
                'short_description' => 'Lingkungan staging terpisah untuk pengujian rilis sebelum deploy ke domain produksi klien.',
                'description' => "Memberikan salinan lingkungan staging yang terpisah dari website produksi sehingga pembaruan fitur atau modul baru dapat diuji dengan aman terlebih dahulu.\n\nDilengkapi snapshot backup harian otomatis untuk rollback cepat kapan saja dibutuhkan.",
                'features' => [
                    'Subdomain staging terisolasi dengan proteksi akses',
                    'Sinkronisasi snapshot database dari produksi on-demand',
                    'Auto-backup harian dengan pemulihan 1-klik',
                    'Aman untuk pengujian webhook & simulasi tagihan',
                ],
                'thumbnail' => null,
                'price_1_month' => 450000,
                'price_3_months' => 1350000,
                'price_6_months' => 2700000,
                'price_12_months' => 4500000,
                'setup_fee' => 0,
                'quota_limit' => null,
                'is_active' => true,
            ],
        ];

        foreach ($products as $product) {
            SubscriptionProduct::updateOrCreate(
                ['sku' => $product['sku']],
                $product
            );
        }
    }
}
