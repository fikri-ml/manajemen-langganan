import React from 'react';

export const INSTRUCTION_PRESETS = {
    BCA: [
        {
            title: 'BCA mobile (m-BCA)',
            steps: [
                'Buka aplikasi BCA mobile dan pilih menu m-Transfer.',
                'Pilih Transfer Antar Rekening (atau BCA Virtual Account).',
                'Masukkan nomor rekening {nomor_rekening} a.n {atas_nama}.',
                'Masukkan nominal donasi tepat: {nominal} (termasuk kode unik jika ada).',
                'Konfirmasi nama penerima, lalu masukkan PIN m-BCA untuk menyelesaikan transfer.',
            ],
        },
        {
            title: 'myBCA',
            steps: [
                'Buka aplikasi myBCA dan lakukan login.',
                'Pilih menu Transfer > Transfer ke Rekening BCA.',
                'Masukkan nomor rekening {nomor_rekening} dan nominal {nominal}.',
                'Periksa rincian transfer lalu konfirmasi dengan PIN myBCA Anda.',
            ],
        },
        {
            title: 'ATM BCA',
            steps: [
                'Masukkan Kartu ATM BCA dan 6 digit PIN Anda.',
                'Pilih Transaksi Lainnya > Transfer > Ke Rek BCA.',
                'Masukkan nomor rekening {nomor_rekening} dan nominal {nominal}.',
                'Pastikan nama penerima dan nominal sudah benar, lalu tekan Ya.',
            ],
        },
        {
            title: 'KlikBCA (Internet Banking)',
            steps: [
                'Login ke KlikBCA Individual (https://ibank.klikbca.com).',
                'Pilih Transfer Dana > Transfer ke Rekening BCA.',
                'Pilih nomor rekening {nomor_rekening} dan masukkan nominal {nominal}.',
                'Gunakan KeyBCA untuk memverifikasi dan menyelesaikan transaksi.',
            ],
        },
    ],
    MANDIRI: [
        {
            title: "Livin' by Mandiri",
            steps: [
                "Buka aplikasi Livin' by Mandiri dan lakukan login.",
                'Pilih menu Transfer > Transfer Rupiah.',
                'Pilih Bank Mandiri dan masukkan nomor rekening {nomor_rekening}.',
                'Masukkan nominal transfer sebesar {nominal}.',
                "Konfirmasi nama penerima {atas_nama} dan masukkan PIN Livin'.",
            ],
        },
        {
            title: 'ATM Mandiri',
            steps: [
                'Masukkan kartu ATM Mandiri dan PIN Anda.',
                'Pilih menu Transaksi Lainnya > Transfer > Ke Rekening Mandiri.',
                'Masukkan nomor rekening {nomor_rekening} dan nominal {nominal}.',
                'Periksa konfirmasi transfer di layar lalu tekan Benar.',
            ],
        },
    ],
    BRI: [
        {
            title: 'BRImo',
            steps: [
                'Buka aplikasi BRImo dan login.',
                'Pilih menu Transfer > Tambah Penerima Baru.',
                'Pilih Bank BRI dan masukkan nomor rekening {nomor_rekening}.',
                'Masukkan nominal donasi tepat {nominal}.',
                'Konfirmasi rincian transfer dan masukkan PIN BRImo Anda.',
            ],
        },
        {
            title: 'ATM BRI',
            steps: [
                'Masukkan kartu ATM BRI dan PIN Anda.',
                'Pilih Transaksi Lain > Transfer > Sesama BRI.',
                'Masukkan nomor rekening tujuan {nomor_rekening}.',
                'Masukkan nominal transfer {nominal} lalu tekan Benar.',
            ],
        },
    ],
    BNI: [
        {
            title: 'BNI Mobile Banking',
            steps: [
                'Buka aplikasi BNI Mobile Banking dan login.',
                'Pilih menu Transfer > Antar Rekening BNI.',
                'Masukkan nomor rekening tujuan {nomor_rekening}.',
                'Masukkan nominal donasi {nominal}.',
                'Konfirmasi data dan masukkan Password Transaksi Anda.',
            ],
        },
        {
            title: 'ATM BNI',
            steps: [
                'Masukkan kartu ATM BNI dan PIN Anda.',
                'Pilih Menu Lain > Transfer > Rekening Tabungan / Giro > Ke Rek BNI.',
                'Masukkan nomor rekening {nomor_rekening} dan nominal {nominal}.',
                'Periksa informasi transfer pada layar lalu pilih Lanjutkan.',
            ],
        },
    ],
    BSI: [
        {
            title: 'BSI Mobile',
            steps: [
                'Buka aplikasi BSI Mobile dan login.',
                'Pilih menu Transfer > Antar BSI.',
                'Masukkan nomor rekening tujuan {nomor_rekening} a.n {atas_nama}.',
                'Masukkan nominal donasi tepat: {nominal}.',
                'Konfirmasi transaksi dan masukkan PIN BSI Mobile.',
            ],
        },
        {
            title: 'ATM BSI',
            steps: [
                'Masukkan kartu ATM BSI dan PIN Anda.',
                'Pilih Main Menu > Transfer > Antar Rek BSI.',
                'Masukkan nomor rekening {nomor_rekening} dan nominal {nominal}.',
                'Periksa informasi penerima lalu pilih Ya.',
            ],
        },
    ],
    QRIS: [
        {
            title: 'QRIS All Payment',
            steps: [
                'Buka aplikasi Dompet Digital (GoPay, OVO, Dana, ShopeePay, LinkAja) atau Mobile Banking apa saja.',
                'Pilih menu Bayar / Scan QR.',
                'Arahkan kamera ke kode QRIS yang tampil di layar.',
                'Pastikan nama merchant yayasan dan nominal sudah sesuai.',
                'Masukkan PIN aplikasi Anda untuk menyelesaikan pembayaran.',
            ],
        },
    ],
    CASH: [
        {
            title: 'Donasi Tunai / Kasir',
            steps: [
                'Datangi kantor yayasan atau temui petugas fundraiser terdekat.',
                'Sampaikan nomor transaksi atau sebutkan donasi atas nama donatur.',
                'Serahkan uang tunai sesuai nominal {nominal}.',
                'Petugas akan memverifikasi dan menyerahkan bukti tanda terima kuitansi donasi.',
            ],
        },
    ],
};

export const parseInstructionsData = (raw) => {
    if (!raw) {
        return {
            mode: 'structured',
            channels: [
                {
                    title: 'Mobile Banking',
                    steps: [
                        'Buka aplikasi Mobile Banking dan pilih menu Transfer.',
                        'Masukkan nomor rekening {nomor_rekening} a.n {atas_nama}.',
                        'Masukkan nominal donasi tepat: {nominal}.',
                        'Konfirmasi data transfer dan masukkan PIN untuk menyelesaikan transaksi.',
                    ],
                },
            ],
            plainText: '',
        };
    }

    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(parsed) && parsed.length > 0) {
            return {
                mode: 'structured',
                channels: parsed.map((item, idx) => ({
                    title: item.title || `Panduan ${idx + 1}`,
                    steps: Array.isArray(item.steps) && item.steps.length > 0 ? item.steps : [String(item.steps || '')],
                })),
                plainText: '',
            };
        }
    } catch (e) {
        // raw is plain text
    }

    return {
        mode: 'plain',
        channels: [
            {
                title: 'Panduan Pembayaran',
                steps: String(raw).split('\n').filter(Boolean),
            },
        ],
        plainText: String(raw),
    };
};

export const getProviderBadge = (providerCode) => {
    switch (providerCode) {
        case 'TRIPAY':
            return (
                <span className="badge badge-light-primary text-primary fw-bold fs-8 px-3 py-1 rounded-pill">
                    <i className="ki-outline ki-flash fs-8 me-1 text-primary"></i> Tripay
                </span>
            );
        case 'DOKU':
            return (
                <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">
                    <i className="ki-outline ki-qr-code fs-8 me-1 text-success"></i> DOKU
                </span>
            );
        case 'MOOTA':
            return (
                <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill">
                    <i className="ki-outline ki-bank fs-8 me-1 text-warning"></i> Moota Cek Mutasi
                </span>
            );
        case 'CASH_OFFLINE':
            return (
                <span className="badge badge-light-info text-info fw-bold fs-8 px-3 py-1 rounded-pill">
                    <i className="ki-outline ki-wallet fs-8 me-1 text-info"></i> Donasi Tunai
                </span>
            );
        default:
            return (
                <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill">
                    {providerCode}
                </span>
            );
    }
};
