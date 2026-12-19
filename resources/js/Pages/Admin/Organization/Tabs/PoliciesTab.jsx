import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import QuillEditor from '@/Components/QuillEditor';
import { copyToClipboard } from '@/Utils/general';

const DEFAULT_TERMS = `<h3>1. Ketentuan Umum</h3>
<p>Selamat datang di platform langganan resmi SUBSENGINE // BILLING. Dengan mengakses dan menggunakan platform ini, klien dan pengguna menyetujui seluruh syarat dan ketentuan yang berlaku.</p>
<h3>2. Akad Langganan & Pembayaran</h3>
<p>Setiap langganan yang disalurkan melalui platform ini mengikuti siklus tagihan yang dipilih (1, 3, 6, atau 12 bulan) beserta ketentuan domain binding.</p>
<h3>3. Penyaluran Dana & Pelaporan</h3>
<p>Platform berkomitmen menjaga ketersediaan layanan validasi lisensi dan sinkronisasi webhook secara transparan dan andal.</p>
<h3>4. Pembatalan Langganan</h3>
<p>Langganan yang telah berhasil diverifikasi oleh sistem perbankan/payment gateway tidak dapat ditarik kembali (non-refundable), kecuali terjadi kesalahan teknis sistem pembayaran ganda yang dapat dibuktikan secara sah.</p>`;

const DEFAULT_PRIVACY = `<h3>1. Pengumpulan Data Pribadi</h3>
<p>Kami menghormati privasi Anda sesuai dengan Undang-Undang Perlindungan Data Pribadi (UU PDP). Data yang kami kumpulkan meliputi nama, alamat email, nomor telepon/WhatsApp, dan rincian transaksi langganan semata-mata untuk pencatatan dan pengiriman bukti langganan.</p>
<h3>2. Kerahasiaan & Pilihan Klien Anonim</h3>
<p>Klien memiliki hak penuh untuk mengelola data domain target dan riwayat invoice secara aman melalui Member Portal.</p>
<h3>3. Keamanan Informasi</h3>
<p>Kami menerapkan standar keamanan teknis dan organisasi untuk melindungi data pribadi klien dari akses tidak sah, kebocoran, atau perubahan data tanpa izin.</p>
<h3>4. Pembagian Data ke Pihak Ketiga</h3>
<p>Platform tidak akan pernah menjual, menyewakan, atau membagikan data pribadi klien kepada pihak ketiga mana pun di luar kebutuhan pemrosesan transaksi pembayaran resmi.</p>`;

const DEFAULT_DISCLAIMER = `<h3>1. Ketepatan Informasi Program</h3>
<p>Seluruh informasi mengenai penerima manfaat, target langganan, dan dokumentasi program yang tercantum di platform disajikan berdasarkan verifikasi tim lapangan platform dengan prinsip kehati-hatian.</p>
<h3>2. Batasan Tanggung Jawab Transaksi Pihak Ketiga</h3>
<p>Platform tidak bertanggung jawab atas kegagalan transaksi yang disebabkan oleh gangguan jaringan telekomunikasi, pemeliharaan sistem perbankan, atau kesalahan input nominal oleh klien.</p>
<h3>3. Keadaan Kahar (Force Majeure)</h3>
<p>Dalam kondisi darurat bencana alam, perang, atau situasi kahar lainnya, platform berhak mengalihkan prioritas penyaluran bantuan ke lokasi yang paling membutuhkan sesuai asas kemaslahatan darurat.</p>`;

const POLICY_ITEMS = [
    {
        key: 'org_terms_conditions',
        id: 'terms',
        title: 'Syarat & Ketentuan Layanan',
        subtitle: 'Terms and Conditions',
        icon: 'ki-outline ki-document',
        color: 'primary',
        badge: 'Legalitas Langganan',
        description: 'Pedoman akad langganan, hak & kewajiban klien, tata cara penyaluran, dan pembatalan.',
        defaultTemplate: DEFAULT_TERMS,
    },
    {
        key: 'org_privacy_policy',
        id: 'privacy',
        title: 'Kebijakan Privasi Klien',
        subtitle: 'Privacy Policy',
        icon: 'ki-outline ki-shield-search',
        color: 'success',
        badge: 'Kepatuhan UU PDP',
        description: 'Perlindungan kerahasiaan data pribadi klien dan perlakuan klien anonim (Hamba Allah).',
        defaultTemplate: DEFAULT_PRIVACY,
    },
    {
        key: 'org_disclaimer',
        id: 'disclaimer',
        title: 'Sanggahan & Batasan Tanggung Jawab',
        subtitle: 'Disclaimer',
        icon: 'ki-outline ki-information-4',
        color: 'warning',
        badge: 'Mitigasi Risiko',
        description: 'Batasan tanggung jawab sistem pihak ketiga, keakuratan data program, dan kondisi force majeure.',
        defaultTemplate: DEFAULT_DISCLAIMER,
    },
];

export default function PoliciesTab({
    organizationSettings = {},
    canEdit = false,
}) {
    const [selectedPolicy, setSelectedPolicy] = useState('terms');
    const [showEditModal, setShowEditModal] = useState(false);

    const form = useForm({
        org_terms_conditions: organizationSettings.org_terms_conditions || DEFAULT_TERMS,
        org_privacy_policy: organizationSettings.org_privacy_policy || DEFAULT_PRIVACY,
        org_disclaimer: organizationSettings.org_disclaimer || DEFAULT_DISCLAIMER,
        org_terms_updated_at: organizationSettings.org_terms_updated_at || new Date().toISOString().slice(0, 10),
    });

    const activeItem = POLICY_ITEMS.find((item) => item.id === selectedPolicy) || POLICY_ITEMS[0];
    const currentHtmlContent = form.data[activeItem.key] || activeItem.defaultTemplate;

    const handleOpenEditModal = (policyId = selectedPolicy) => {
        setSelectedPolicy(policyId);
        form.clearErrors();
        form.setData({
            org_terms_conditions: organizationSettings.org_terms_conditions || DEFAULT_TERMS,
            org_privacy_policy: organizationSettings.org_privacy_policy || DEFAULT_PRIVACY,
            org_disclaimer: organizationSettings.org_disclaimer || DEFAULT_DISCLAIMER,
            org_terms_updated_at: organizationSettings.org_terms_updated_at || new Date().toISOString().slice(0, 10),
        });
        setShowEditModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        form.put('/dns-admin/settings/policies', {
            preserveScroll: true,
            onSuccess: () => {
                setShowEditModal(false);
                window.toastr?.success('Kebijakan & Ketentuan Layanan Platform berhasil disimpan.');
            },
            onError: (errs) => {
                const first = Object.values(errs || {})[0];
                if (first && window.toastr) {
                    window.toastr.error(first);
                }
            },
        });
    };

    const handleApplyDefaultTemplate = () => {
        form.setData(activeItem.key, activeItem.defaultTemplate);
        window.toastr?.info(`Template standar untuk ${activeItem.title} telah dimuat.`);
    };

    const handleCopyCleanText = (e) => {
        // Strip HTML tags for clean text copying
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = currentHtmlContent;
        const cleanText = tempDiv.textContent || tempDiv.innerText || '';
        copyToClipboard(cleanText, activeItem.title, e.currentTarget);
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-document text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Kebijakan, Ketentuan & Kepatuhan Publik
                            </h3>
                            <span className="text-muted fs-8">
                                Syarat dan ketentuan transaksi langganan, kebijakan perlindungan data klien, dan sanggahan hukum
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => handleOpenEditModal(selectedPolicy)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit {activeItem.title}</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Notice Banner */}
                    <div className="alert alert-light-primary d-flex align-items-center p-4 mb-6 rounded-3 border border-primary border-opacity-25">
                        <i className="ki-outline ki-shield-tick fs-2x text-primary me-3 flex-shrink-0"></i>
                        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between w-100 gap-2">
                            <div>
                                <span className="fw-bold text-gray-900 fs-7 d-block">
                                    Dokumen Kepatuhan Hukum & Perlindungan Konsumen
                                </span>
                                <span className="text-gray-700 fs-8">
                                    Teks kebijakan ini menjadi rujukan hukum resmi antara platform dan klien pada setiap transaksi langganan dan halaman publik website.
                                </span>
                            </div>
                            <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                <span className="badge badge-light-primary fw-semibold fs-9">
                                    <i className="ki-outline ki-calendar-tick me-1"></i>
                                    Pembaruan: {organizationSettings.org_terms_updated_at || '17 Oktober 2026'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* 3 Interactive Policy Cards (Pills Selector) */}
                    <div className="row g-4 mb-6">
                        {POLICY_ITEMS.map((item) => {
                            const isSelected = selectedPolicy === item.id;
                            const hasContent = Boolean(organizationSettings[item.key] || item.defaultTemplate);

                            return (
                                <div key={item.id} className="col-12 col-md-4">
                                    <div
                                        role="button"
                                        onClick={() => setSelectedPolicy(item.id)}
                                        className={`card p-4 rounded-3 h-100 transition-all cursor-pointer border ${
                                            isSelected
                                                ? 'border-primary bg-light-primary shadow-xs'
                                                : 'border-gray-200 bg-white hover-elevate-up'
                                        }`}
                                    >
                                        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                                            <div className="d-flex align-items-center gap-2">
                                                <div
                                                    className={`symbol symbol-35px rounded-2 d-flex align-items-center justify-content-center ${
                                                        isSelected ? 'bg-primary text-white' : 'bg-light text-gray-700'
                                                    }`}
                                                >
                                                    <i className={`${item.icon} fs-3`}></i>
                                                </div>
                                                <div>
                                                    <h5 className="fw-bolder text-gray-900 fs-6 mb-0">
                                                        {item.title}
                                                    </h5>
                                                    <span className="text-muted fs-9">{item.subtitle}</span>
                                                </div>
                                            </div>
                                            <span
                                                className={`badge fw-bold fs-9 ${
                                                    isSelected ? 'badge-primary text-white' : 'badge-light-success'
                                                }`}
                                            >
                                                {hasContent ? 'Tersedia' : 'Belum diisi'}
                                            </span>
                                        </div>
                                        <p className="text-gray-600 fs-8 mb-3 flex-grow-1">
                                            {item.description}
                                        </p>
                                        <div className="d-flex align-items-center justify-content-between pt-2 border-top border-gray-100">
                                            <span className="badge badge-light-secondary fs-9 fw-semibold">
                                                {item.badge}
                                            </span>
                                            {canEdit && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleOpenEditModal(item.id);
                                                    }}
                                                    className="btn btn-flush text-primary fs-8 fw-semibold d-flex align-items-center gap-1"
                                                >
                                                    <span>Edit Teks</span>
                                                    <i className="ki-outline ki-arrow-right fs-8"></i>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Active Policy Content Viewer Card */}
                    <div className="border border-gray-200 rounded-3 bg-white p-6 shadow-xs">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 pb-4 mb-5 border-bottom border-gray-200">
                            <div className="d-flex align-items-center gap-3">
                                <div className="symbol symbol-40px bg-light-primary rounded-3 d-flex align-items-center justify-content-center">
                                    <i className={`${activeItem.icon} fs-2 text-primary`}></i>
                                </div>
                                <div>
                                    <div className="d-flex align-items-center gap-2">
                                        <h4 className="fw-bolder text-gray-900 fs-5 mb-0">
                                            {activeItem.title}
                                        </h4>
                                        <span className="badge badge-light-primary fs-9 fw-bold">
                                            {activeItem.subtitle}
                                        </span>
                                    </div>
                                    <span className="text-muted fs-8">
                                        Dokumen aktif yang saat ini dipublikasikan untuk klien platform
                                    </span>
                                </div>
                            </div>

                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={handleCopyCleanText}
                                    className="btn btn-sm btn-light fw-bold fs-8 d-flex align-items-center gap-1 py-1 px-3"
                                    title="Salin teks dokumen ke clipboard"
                                >
                                    <i className="ki-outline ki-copy fs-7"></i>
                                    <span>Salin Teks</span>
                                </button>

                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={() => handleOpenEditModal(selectedPolicy)}
                                        className="btn btn-sm btn-primary fw-bold fs-8 d-flex align-items-center gap-1 py-1 px-3"
                                    >
                                        <i className="ki-outline ki-notepad-edit fs-7"></i>
                                        <span>Edit Konten</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Rendered HTML Viewer */}
                        <div
                            className="p-5 border rounded-3 bg-light-subtle text-gray-800"
                            style={{
                                maxHeight: '500px',
                                overflowY: 'auto',
                                lineHeight: '1.7',
                                fontSize: '0.95rem',
                            }}
                        >
                            <div
                                className="policy-html-content"
                                dangerouslySetInnerHTML={{ __html: currentHtmlContent }}
                            />
                        </div>

                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-4 pt-3 border-top text-muted fs-8">
                            <div>
                                <i className="ki-outline ki-information-2 me-1"></i>
                                Format dokumen mendukung judul, paragraf, list numerik, dan link tautan hukum.
                            </div>
                            <div className="fw-semibold">
                                Status Dokumen: <span className="text-success fw-bold">Aktif & Berlaku</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Edit Document */}
            {showEditModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                >
                    <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content shadow-lg border-0 rounded-4">
                            <form onSubmit={handleSubmit} className="d-flex flex-column h-100">
                                {/* Modal Header */}
                                <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="symbol symbol-35px bg-light-primary rounded-2 d-flex align-items-center justify-content-center">
                                            <i className={`${activeItem.icon} fs-3 text-primary`}></i>
                                        </div>
                                        <div>
                                            <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                                Edit {activeItem.title}
                                            </h4>
                                            <span className="text-muted fs-8">
                                                Sesuaikan redaksi dokumen kepatuhan hukum untuk {organizationSettings.org_name || 'Platform'}
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                        onClick={() => setShowEditModal(false)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>

                                {/* Modal Body with Sub-Tabs */}
                                <div className="modal-body py-5 px-6">
                                    {/* Sub Navigation to switch active document in modal */}
                                    <div className="d-flex align-items-center gap-2 mb-4 p-2 bg-light rounded-3 border">
                                        {POLICY_ITEMS.map((item) => {
                                            const isActive = selectedPolicy === item.id;
                                            return (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => setSelectedPolicy(item.id)}
                                                    className={`btn btn-sm fw-bold d-flex align-items-center gap-2 px-3 py-2 rounded-2 ${
                                                        isActive
                                                            ? 'btn-white text-primary shadow-xs'
                                                            : 'btn-transparent text-gray-700 hover-text-primary'
                                                    }`}
                                                >
                                                    <i className={`${item.icon} fs-5`}></i>
                                                    <span>{item.title}</span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Quill Editor Toolbar Actions */}
                                    <div className="d-flex align-items-center justify-content-between mb-2">
                                        <label className="form-label fw-bold text-gray-900 fs-7 mb-0">
                                            Konten Dokumen ({activeItem.title})
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleApplyDefaultTemplate}
                                            className="btn btn-xs btn-link text-primary p-0 fs-8 fw-semibold d-flex align-items-center gap-1"
                                            title="Muat teks template standar"
                                        >
                                            <i className="ki-outline ki-arrows-circle fs-7"></i>
                                            <span>Gunakan Template Standar</span>
                                        </button>
                                    </div>

                                    {/* Quill Rich Text Editor */}
                                    <div className="mb-4">
                                        <QuillEditor
                                            value={form.data[activeItem.key] || ''}
                                            onChange={(html) => form.setData(activeItem.key, html)}
                                            placeholder={`Tuliskan rincian ${activeItem.title} di sini...`}
                                            minHeight="320px"
                                        />
                                        {form.errors[activeItem.key] && (
                                            <div className="text-danger fs-8 mt-1">
                                                {form.errors[activeItem.key]}
                                            </div>
                                        )}
                                    </div>

                                    {/* Tanggal Pembaruan */}
                                    <div className="row g-4 pt-2 border-top">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 fs-8">
                                                Tanggal Berlaku / Terakhir Diperbarui
                                            </label>
                                            <input
                                                type="date"
                                                className="form-control form-control-solid form-control-sm fs-8"
                                                value={form.data.org_terms_updated_at || ''}
                                                onChange={(e) => form.setData('org_terms_updated_at', e.target.value)}
                                            />
                                        </div>
                                        <div className="col-md-6 d-flex align-items-center">
                                            <div className="text-muted fs-9 pt-4">
                                                <i className="ki-outline ki-shield-check text-success me-1"></i>
                                                Perubahan akan langsung tercermin pada syarat ketentuan klien.
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Modal Footer */}
                                <div className="modal-footer border-top py-3 px-6 d-flex align-items-center justify-content-between">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-light fw-bold"
                                        onClick={() => setShowEditModal(false)}
                                        disabled={form.processing}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-sm btn-primary fw-bold d-flex align-items-center gap-2 px-5"
                                        disabled={form.processing}
                                    >
                                        {form.processing ? (
                                            <>
                                                <span
                                                    className="spinner-border spinner-border-sm"
                                                    role="status"
                                                ></span>
                                                <span>Menyimpan...</span>
                                            </>
                                        ) : (
                                            <>
                                                <i className="ki-outline ki-check fs-5"></i>
                                                <span>Simpan Dokumen</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
