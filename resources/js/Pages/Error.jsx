import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';

export default function Error({ status = 404, message = null }) {
    const errorConfigs = {
        404: {
            title: '404 - Halaman Tidak Ditemukan | SUBSENGINE // BILLING',
            badge: 'Opss.. • Halaman Tidak Ditemukan',
            headline: (
                <>
                    Halaman ini hilang, tapi <span style={{ color: 'var(--primary, #009ef7)' }}>kebaikan Anda terus mengalir.</span>
                </>
            ),
            desc: message || 'Halaman yang Anda cari mungkin telah dipindahkan atau belum tersedia. Namun di luar sana, masih banyak amanah kebaikan dan saudara kita yang menanti kepedulian kita.',
            code: '404',
        },
        403: {
            title: '403 - Akses Dibatasi | SUBSENGINE // BILLING',
            badge: 'Opss.. • Akses Terbatas / Ditolak',
            headline: (
                <>
                    Akses halaman dibatasi, namun <span style={{ color: 'var(--primary, #009ef7)' }}>pintu kebaikan selalu terbuka.</span>
                </>
            ),
            desc: message || 'Akun atau sesi Anda saat ini tidak memiliki hak akses untuk membuka halaman ini. Silakan kembali ke beranda, atau hubungi administrator jika Anda memerlukan otorisasi.',
            code: '403',
        },
        500: {
            title: '500 - Terjadi Kendala Sistem | SUBSENGINE // BILLING',
            badge: 'Opss.. • Kendala Sistem Internal',
            headline: (
                <>
                    Sistem sedang terkendala, tapi <span style={{ color: 'var(--primary, #009ef7)' }}>semangat berbagi tak pernah padam.</span>
                </>
            ),
            desc: message || 'Mohon maaf atas ketidaknyamanan ini. Server kami mengalami kendala teknis saat memproses permintaan Anda. Tim kami telah menerima pemberitahuan dan sedang segera menanganinya.',
            code: '500',
        },
        503: {
            title: '503 - Sedang Pemeliharaan Sistem | SUBSENGINE // BILLING',
            badge: 'Status 503 • Pemeliharaan Sistem Berkala',
            headline: (
                <>
                    Sedang ditingkatkan, demi <span style={{ color: 'var(--primary, #009ef7)' }}>layanan filantropi yang lebih baik.</span>
                </>
            ),
            desc: message || 'Platform SUBSENGINE // BILLING sedang menjalani pemeliharaan berkala untuk menjaga keandalan validasi lisensi dan billing. Kami akan segera kembali aktif.',
            code: '503',
        },
        419: {
            title: '419 - Sesi Halaman Berakhir | SUBSENGINE // BILLING',
            badge: 'Opss.. • Sesi Telah Kedaluwarsa',
            headline: (
                <>
                    Sesi Anda telah berakhir, mari <span style={{ color: 'var(--primary, #009ef7)' }}>segarkan kembali langkah kebaikan.</span>
                </>
            ),
            desc: message || 'Halaman tidak aktif dalam beberapa saat sehingga sesi keamanan telah berakhir. Silakan muat ulang (refresh) halaman untuk memperbarui token keamanan dan melanjutkan aktivitas Anda.',
            code: '419',
        },
        429: {
            title: '429 - Terlalu Banyak Permintaan | SUBSENGINE // BILLING',
            badge: 'Opss.. • Terlalu Banyak Permintaan',
            headline: (
                <>
                    Mohon berhenti sejenak, <span style={{ color: 'var(--primary, #009ef7)' }}>sistem sedang menstabilkan diri.</span>
                </>
            ),
            desc: message || 'Terlalu banyak permintaan diterima dalam waktu singkat. Mohon istirahat sejenak dan coba kembali dalam beberapa detik demi kestabilan dan kelancaran bersama.',
            code: '429',
        },
    };

    const config = errorConfigs[status] || errorConfigs[404];

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [isToastVisible, setIsToastVisible] = useState(false);
    const [isWatering, setIsWatering] = useState(false);
    const [isBlooming, setIsBlooming] = useState(false);

    // Form modal state
    const [amount, setAmount] = useState('10000');
    const [donorName, setDonorName] = useState('');
    const [donorContact, setDonorContact] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('QRIS Instan (GoPay, OVO, ShopeePay, DANA)');
    const [prayer, setPrayer] = useState('');

    const showToast = (msg) => {
        setToastMessage(msg);
        setIsToastVisible(true);
        setTimeout(() => {
            setIsToastVisible(false);
        }, 4000);
    };

    const triggerPlantBloom = () => {
        setIsBlooming(true);
        setTimeout(() => {
            setIsBlooming(false);
        }, 850);
    };

    const handlePlantClick = () => {
        setIsWatering(true);
        triggerPlantBloom();
        setTimeout(() => {
            setIsWatering(false);
        }, 1100);
        showToast('Anda menyiram benih harapan! Setiap kebaikan menumbuhkan kehidupan.');
    };

    const handleSubmitDonation = (e) => {
        e.preventDefault();
        setIsModalOpen(false);
        showToast('Terima kasih! Simulasi donasi berhasil dikirim. Kebaikan Anda membuka harapan baru.');
        triggerPlantBloom();
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 antialiased" style={{ background: '#f5f8fa', color: '#181c32' }}>
            <Head title={config.title} />

            {/* Main Centered Card */}
            <main className="w-full flex justify-center py-6">
                <section className="card w-full text-center px-5 sm:px-10 pt-12 pb-9" style={{ maxWidth: '720px' }}>
                    {/* Interactive Illustration */}
                    <div
                        className="illus-wrap"
                        id="interactive-illustration"
                        onClick={handlePlantClick}
                        title="Klik untuk menyiram dan menumbuhkan harapan!"
                    >
                        <svg
                            id="plant"
                            className="w-36 h-36"
                            viewBox="0 0 200 200"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-label="Ilustrasi benih harapan"
                        >
                            {/* Soil */}
                            <ellipse cx="100" cy="166" rx="58" ry="8" fill="#009ef7" opacity="0.15" />
                            <path d="M 52 162 Q 80 156 100 160 T 148 162" stroke="#009ef7" strokeWidth="3" strokeLinecap="round" opacity="0.45" />

                            {/* Status Code Background */}
                            <text
                                x="100"
                                y="98"
                                textAnchor="middle"
                                fontFamily="Inter, Arial, sans-serif"
                                fontSize="58"
                                fontWeight="700"
                                fill="#009ef7"
                                opacity="0.14"
                            >
                                {config.code}
                            </text>

                            {/* Stem */}
                            <path d="M 100 160 Q 98 122 100 88" stroke="#009ef7" strokeWidth="5" strokeLinecap="round" />

                            {/* Leaves */}
                            <path
                                id="leaf-left"
                                className="plant-part"
                                d="M 99 130 C 74 126 68 106 98 114"
                                fill="#50cd89"
                                style={{ transform: isBlooming ? 'scale(1.25) rotate(-10deg)' : 'none' }}
                            />
                            <path
                                id="leaf-right"
                                className="plant-part"
                                d="M 101 112 C 126 108 132 88 102 96"
                                fill="#7ee0a8"
                                style={{ transform: isBlooming ? 'scale(1.25) rotate(10deg)' : 'none' }}
                            />

                            {/* Blooming Heart Flower */}
                            <g
                                id="flower-heart"
                                className="plant-part"
                                style={{ transform: isBlooming ? 'scale(1.35) translateY(-4px)' : 'none' }}
                            >
                                <path
                                    d="M 100 84 C 100 72 82 62 82 76 C 82 88 100 98 100 98 C 100 98 118 88 118 76 C 118 62 100 72 100 84 Z"
                                    fill="#f1416c"
                                />
                                <circle cx="100" cy="76" r="3" fill="#fff5f8" />
                            </g>

                            {/* Rain Drops */}
                            <g id="rain-drops" className="drip" style={{ opacity: isWatering ? 1 : 0, transition: 'opacity .3s' }}>
                                <circle cx="90" cy="34" r="3.5" fill="#009ef7" />
                                <circle cx="100" cy="28" r="4" fill="#009ef7" />
                                <circle cx="110" cy="36" r="3" fill="#009ef7" />
                            </g>
                        </svg>
                        <span className="hint">
                            <i className="fa-solid fa-hand-holding-droplet" style={{ color: 'var(--warning, #ffc700)' }}></i>&nbsp;
                            Klik untuk sirami harapan
                        </span>
                    </div>

                    {/* Badge */}
                    <div className="badge mb-4">
                        <i></i> {config.badge}
                    </div>

                    {/* Headline */}
                    <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight mb-3">
                        {config.headline}
                    </h1>

                    {/* Description */}
                    <p className="font-medium mx-auto mb-7 text-base sm:text-lg" style={{ color: 'var(--muted, #7e8299)', maxWidth: '520px' }}>
                        {config.desc}
                    </p>

                    {/* CTA Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                        {status === 419 && (
                            <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
                                <i className="fa-solid fa-arrows-rotate"></i> Muat Ulang Halaman
                            </button>
                        )}
                        <Link href="/" className={status === 419 ? 'btn btn-light' : 'btn btn-primary'}>
                            <i className="fa-solid fa-house"></i> Kembali ke Beranda
                        </Link>
                        <button type="button" onClick={() => setIsModalOpen(true)} className="btn btn-danger-light">
                            <i className="fa-solid fa-heart"></i> Salurkan Donasi Sekarang
                        </button>
                    </div>

                    <div className="divider my-7">Atau kunjungi</div>

                    {/* Quick Links */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Link href="/" className="link-item">
                            <span className="symbol sym-primary"><i className="fa-solid fa-hand-holding-heart"></i></span>
                            Program Donasi
                        </Link>
                        <Link href="/dns-admin" className="link-item">
                            <span className="symbol sym-success"><i className="fa-solid fa-gauge-high"></i></span>
                            Portal Admin
                        </Link>
                        <a href="https://subsengine.id" target="_blank" rel="noopener noreferrer" className="link-item">
                            <span className="symbol sym-warning"><i className="fa-regular fa-envelope"></i></span>
                            Hubungi Kami
                        </a>
                    </div>
                </section>
            </main>

            {/* Modal Donasi Cepat */}
            <div
                id="donate-modal"
                className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isModalOpen ? 'open' : ''}`}
                onClick={(e) => {
                    if (e.target.id === 'donate-modal') setIsModalOpen(false);
                }}
            >
                <div id="modal-container" className="card w-full p-6 sm:p-8" style={{ maxWidth: '520px', maxHeight: '92vh', overflowY: 'auto' }}>
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        aria-label="Tutup"
                        className="absolute top-5 right-5 w-9 h-9 rounded-md grid place-items-center border-0 cursor-pointer"
                        style={{ background: 'var(--bg, #f5f8fa)', color: 'var(--muted, #7e8299)', zIndex: 2 }}
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>

                    <div className="text-center mb-6">
                        <div className="symbol sym-danger mx-auto mb-3" style={{ width: '56px', height: '56px', fontSize: '1.35rem' }}>
                            <i className="fa-solid fa-heart-circle-check"></i>
                        </div>
                        <h3 className="text-xl font-bold">Salurkan Kebaikan Cepat</h3>
                        <p className="text-sm mt-1" style={{ color: 'var(--muted, #7e8299)' }}>
                            Ubah momen ini menjadi berkah nyata bagi saudara kita yang membutuhkan.
                        </p>
                    </div>

                    <form onSubmit={handleSubmitDonation} className="space-y-4 text-left">
                        <div>
                            <label className="form-label" htmlFor="modal-amount">Nominal Donasi (Rp)</label>
                            <input
                                type="number"
                                id="modal-amount"
                                required
                                min="10000"
                                placeholder="10000"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="form-control"
                                style={{ fontSize: '1.1rem', fontWeight: 700 }}
                            />
                            <div className="flex flex-wrap gap-2 mt-2.5">
                                {[10000, 50000, 100000, 250000].map((val) => (
                                    <button
                                        key={val}
                                        type="button"
                                        className={`chip ${amount === String(val) ? 'active' : ''}`}
                                        onClick={() => setAmount(String(val))}
                                    >
                                        Rp {val.toLocaleString('id-ID')}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="form-label">Nama Lengkap</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Hamba Allah / Nama Anda"
                                    value={donorName}
                                    onChange={(e) => setDonorName(e.target.value)}
                                    className="form-control"
                                />
                            </div>
                            <div>
                                <label className="form-label">Email / WhatsApp</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="0812xxx / email@..."
                                    value={donorContact}
                                    onChange={(e) => setDonorContact(e.target.value)}
                                    className="form-control"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="form-label">Metode Pembayaran</label>
                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                                className="form-control"
                            >
                                <option>QRIS Instan (GoPay, OVO, ShopeePay, DANA)</option>
                                <option>Transfer Bank Otomatis (BCA, Mandiri, BSI, BRI)</option>
                                <option>Virtual Account &amp; Kartu Kredit</option>
                            </select>
                        </div>

                        <div>
                            <label className="form-label">
                                Doa / Pesan Kebaikan <span style={{ color: 'var(--muted, #7e8299)', fontWeight: 500 }}>(opsional)</span>
                            </label>
                            <textarea
                                rows={2}
                                placeholder="Tuliskan doa singkat Anda..."
                                value={prayer}
                                onChange={(e) => setPrayer(e.target.value)}
                                className="form-control"
                            />
                        </div>

                        <button type="submit" className="btn btn-primary w-full">
                            <i className="fa-solid fa-lock"></i> Lanjutkan Pembayaran Aman
                        </button>
                    </form>
                </div>
            </div>

            {/* Toast */}
            <div
                id="toast-message"
                className={`fixed bottom-6 right-6 z-[60] px-5 py-4 rounded-lg flex items-center gap-3 ${isToastVisible ? 'show' : ''}`}
                style={{ maxWidth: '360px' }}
            >
                <span className="symbol sym-success shrink-0" style={{ width: '34px', height: '34px' }}>
                    <i className="fa-solid fa-check"></i>
                </span>
                <div className="text-sm font-medium" id="toast-text">
                    {toastMessage}
                </div>
            </div>
        </div>
    );
}
