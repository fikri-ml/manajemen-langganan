<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'sku' => 'PRD-PRO-YRL',
                'name' => 'Lisensi Website Klien - Paket Pro Tahunan',
                'category' => 'Paket Langganan',
                'billing_type' => 'annual',
                'price' => 5000000,
                'is_unlimited_stock' => true,
                'stock_quota' => null,
                'status' => 'active',
                'description' => 'Lisensi penuh aplikasi web bisnis hingga 3 subdomain terikat, Auto-Debit, dan Webhook Sync real-time.',
            ],
            [
                'sku' => 'PRD-BSC-MTH',
                'name' => 'Lisensi Website Klien - Paket Basic Bulanan',
                'category' => 'Paket Langganan',
                'billing_type' => 'monthly',
                'price' => 250000,
                'is_unlimited_stock' => true,
                'stock_quota' => null,
                'status' => 'active',
                'description' => 'Paket langganan bulanan untuk 1 domain website klien dengan SSL otomatis dan backup harian 7 hari.',
            ],
            [
                'sku' => 'ADD-DOM-SSL',
                'name' => 'Custom Domain + SSL Dedicated',
                'category' => 'Add-On Lisensi',
                'billing_type' => 'annual',
                'price' => 750000,
                'is_unlimited_stock' => false,
                'stock_quota' => 25,
                'status' => 'active',
                'description' => 'Binding domain tambahan di luar kuota paket utama lengkap dengan sertifikat SSL TLS 1.3.',
            ],
            [
                'sku' => 'MOD-WHK-PRO',
                'name' => 'Modul Dedicated Webhook Sync & Audit Log',
                'category' => 'Modul / Fitur',
                'billing_type' => 'monthly',
                'price' => 350000,
                'is_unlimited_stock' => false,
                'stock_quota' => 12,
                'status' => 'active',
                'description' => 'Antrean webhook khusus berlatensi rendah dengan retry otomatis dan retensi audit log 90 hari.',
            ],
            [
                'sku' => 'SET-INF-001',
                'name' => 'Biaya Setup Awal, Provisioning & Migrasi Database',
                'category' => 'Setup & Infrastruktur',
                'billing_type' => 'one_time',
                'price' => 1500000,
                'is_unlimited_stock' => false,
                'stock_quota' => 5,
                'status' => 'draft',
                'description' => 'Layanan onboarding satu kali untuk provisioning instance terisolasi, DNS, dan migrasi database klien.',
            ],
            [
                'sku' => 'ADD-STG-ENV',
                'name' => 'Staging Environment & Auto-Backup Harian',
                'category' => 'Setup & Infrastruktur',
                'billing_type' => 'monthly',
                'price' => 450000,
                'is_unlimited_stock' => false,
                'stock_quota' => 0,
                'status' => 'inactive',
                'description' => 'Lingkungan staging terpisah untuk pengujian rilis sebelum deploy ke domain produksi klien.',
            ],
        ];

        foreach ($items as $item) {
            Product::updateOrCreate(['sku' => $item['sku']], $item);
        }
    }
}
