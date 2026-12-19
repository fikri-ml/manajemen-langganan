<?php

namespace Modules\Administrator\Repositories\Organization;

use App\Models\Setting;

class PolicySettingRepository
{
    protected const GROUP = 'organization';

    /**
     * Policy, Terms, Privacy and Disclaimer setting definitions.
     */
    protected array $settingDefinitions = [
        'org_terms_conditions' => [
            'type' => 'text',
            'default' => '<h3>1. Ketentuan Umum</h3><p>Selamat datang di platform SUBSENGINE // BILLING. Dengan berlangganan dan mengaktifkan License Key, klien menyetujui seluruh syarat dan ketentuan layanan yang berlaku.</p><h3>2. Lisensi &amp; Domain Binding</h3><p>Setiap License Key terikat secara eksklusif pada domain target yang didaftarkan saat checkout. Penggunaan pada domain lain tanpa izin akan ditolak oleh sistem validasi lisensi.</p><h3>3. Masa Tenggang &amp; Perpanjangan</h3><p>Apabila langganan melewati tanggal jatuh tempo, sistem memberikan Grace Period sebelum status lisensi ditangguhkan (Suspended) secara otomatis.</p><h3>4. Kebijakan Pengembalian Dana</h3><p>Tagihan langganan yang telah lunas dan lisensinya sudah diterbitkan bersifat non-refundable kecuali terjadi kesalahan penagihan ganda yang terverifikasi.</p>',
            'label' => 'Syarat & Ketentuan Layanan (Terms & Conditions)',
            'description' => 'Teks Syarat dan Ketentuan resmi platform untuk klien dan pengguna layanan',
        ],
        'org_privacy_policy' => [
            'type' => 'text',
            'default' => '<h3>1. Pengumpulan Data Klien</h3><p>Kami menghormati privasi Anda sesuai dengan Undang-Undang Perlindungan Data Pribadi (UU PDP). Data yang kami kumpulkan meliputi nama perusahaan, email billing, domain target, dan riwayat invoice semata-mata untuk pengelolaan langganan dan validasi lisensi.</p><h3>2. Keamanan Informasi</h3><p>Kami menerapkan standar keamanan teknis untuk melindungi data klien, kredensial webhook, dan riwayat transaksi dari akses tidak sah.</p><h3>3. Pembagian Data ke Pihak Ketiga</h3><p>SubsEngine Platform tidak akan pernah menjual atau membagikan data klien kepada pihak ketiga di luar kebutuhan pemrosesan pembayaran melalui Payment Gateway resmi.</p>',
            'label' => 'Kebijakan Privasi (Privacy Policy)',
            'description' => 'Teks Kebijakan Privasi dan Perlindungan Data Klien',
        ],
        'org_disclaimer' => [
            'type' => 'text',
            'default' => '<h3>1. Ketersediaan Layanan</h3><p>Seluruh layanan validasi lisensi dan sinkronisasi webhook dipantau secara berkala untuk menjaga ketersediaan optimal bagi website klien.</p><h3>2. Batasan Tanggung Jawab Transaksi Pihak Ketiga</h3><p>Platform tidak bertanggung jawab atas keterlambatan proses mutasi atau gangguan jaringan pada pihak bank atau penyedia Payment Gateway eksternal.</p>',
            'label' => 'Sanggahan (Disclaimer)',
            'description' => 'Teks Sanggahan & Batasan Tanggung Jawab operasional layanan',
        ],
        'org_terms_updated_at' => [
            'type' => 'string',
            'default' => '2026-10-17',
            'label' => 'Tanggal Pembaruan Terakhir Kebijakan',
            'description' => 'Tanggal revisi atau pembaruan terakhir dokumen kebijakan hukum',
        ],
    ];

    /**
     * Get policy settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup(self::GROUP);

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Update policy settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
                    group: self::GROUP,
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        // Automatically touch org_terms_updated_at if not explicitly provided
        if (! isset($data['org_terms_updated_at'])) {
            Setting::setValue(
                key: 'org_terms_updated_at',
                value: now()->toDateString(),
                group: self::GROUP,
                type: 'string',
                label: 'Tanggal Pembaruan Terakhir Kebijakan',
                description: 'Tanggal revisi atau pembaruan terakhir dokumen kebijakan hukum'
            );
        }

        Setting::clearGroupCache(self::GROUP);
    }
}
