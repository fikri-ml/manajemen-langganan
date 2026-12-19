import React, { useState, useRef } from 'react';
import { useForm } from '@inertiajs/react';
import { optimizeImageBeforeUpload, validateFileSize } from '@/Utils/imageOptimizer';
import { copyToClipboard } from '@/Utils/general';

// Helper to resolve storage path or external URL
const getImageSrc = (path) => {
    if (!path || typeof path !== 'string') return null;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
        return path;
    }
    return path.startsWith('/') ? path : '/storage/' + path;
};

// Helper to get absolute public URL for copying
const getFullImageUrl = (path) => {
    const src = getImageSrc(path);
    if (!src) return '';
    if (src.startsWith('http://') || src.startsWith('https://')) {
        return src;
    }
    if (typeof window !== 'undefined') {
        return window.location.origin + (src.startsWith('/') ? src : '/' + src);
    }
    return src;
};

export default function ProfileTab({
    organizationSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);
    const [isOptimizing, setIsOptimizing] = useState(false);

    // Initial previews based on current organizationSettings
    const [logoPreview, setLogoPreview] = useState(() => getImageSrc(organizationSettings.org_logo));
    const [squarePreview, setSquarePreview] = useState(() => getImageSrc(organizationSettings.org_logo_square));

    const logoInputRef = useRef(null);
    const squareInputRef = useRef(null);

    const form = useForm({
        _method: 'put',
        org_name: organizationSettings.org_name || 'PT SubsEngine Teknologi Indonesia',
        org_brand_name: organizationSettings.org_brand_name || 'SubsEngine Platform',
        org_tagline: organizationSettings.org_tagline || 'Central License & Subscription Billing Platform',
        org_description: organizationSettings.org_description || 'Platform manajemen langganan, penagihan otomatis, dan validasi lisensi website klien terpusat.',
        org_vision: organizationSettings.org_vision || 'Menjadi platform manajemen langganan dan lisensi website klien yang andal, transparan, dan terotomatisasi.',
        org_mission: organizationSettings.org_mission || "1. Menyediakan sistem billing langganan multi-durasi yang fleksibel.\n2. Menjamin keamanan validasi License Key dan domain binding real-time.\n3. Mengotomatisasi sinkronisasi pembayaran melalui Payment Gateway & Webhook.",
        org_category_status: organizationSettings.org_category_status || 'Platform SaaS / Lisensi',
        org_logo: null,
        org_logo_square: null,
        remove_org_logo: false,
        remove_org_logo_square: false,
    });

    const handleOpenModal = () => {
        form.clearErrors();
        form.setData({
            _method: 'put',
            org_name: organizationSettings.org_name || 'PT SubsEngine Teknologi Indonesia',
            org_brand_name: organizationSettings.org_brand_name || '',
            org_tagline: organizationSettings.org_tagline || '',
            org_description: organizationSettings.org_description || '',
            org_vision: organizationSettings.org_vision || '',
            org_mission: organizationSettings.org_mission || '',
            org_category_status: organizationSettings.org_category_status || 'Platform SaaS / Lisensi',
            org_logo: null,
            org_logo_square: null,
            remove_org_logo: false,
            remove_org_logo_square: false,
        });
        setLogoPreview(getImageSrc(organizationSettings.org_logo));
        setSquarePreview(getImageSrc(organizationSettings.org_logo_square));
        setShowModal(true);
    };

    const handleLogoChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsOptimizing(true);
        try {
            const optimized = await optimizeImageBeforeUpload(file, { maxWidth: 1200, maxHeight: 600 });
            const validation = validateFileSize(optimized);
            if (!validation.valid) {
                window.toastr?.error(validation.message);
                if (logoInputRef.current) logoInputRef.current.value = '';
                setIsOptimizing(false);
                return;
            }

            form.setData('org_logo', optimized);
            form.setData('remove_org_logo', false);
            setLogoPreview(URL.createObjectURL(optimized));
        } catch (err) {
            console.error('Failed to optimize logo:', err);
            form.setData('org_logo', file);
            form.setData('remove_org_logo', false);
            setLogoPreview(URL.createObjectURL(file));
        } finally {
            setIsOptimizing(false);
        }
    };

    const handleRemoveLogo = () => {
        form.setData('org_logo', null);
        form.setData('remove_org_logo', true);
        setLogoPreview(null);
        if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const handleSquareChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsOptimizing(true);
        try {
            const optimized = await optimizeImageBeforeUpload(file, { maxWidth: 600, maxHeight: 600 });
            const validation = validateFileSize(optimized);
            if (!validation.valid) {
                window.toastr?.error(validation.message);
                if (squareInputRef.current) squareInputRef.current.value = '';
                setIsOptimizing(false);
                return;
            }

            form.setData('org_logo_square', optimized);
            form.setData('remove_org_logo_square', false);
            setSquarePreview(URL.createObjectURL(optimized));
        } catch (err) {
            console.error('Failed to optimize square icon:', err);
            form.setData('org_logo_square', file);
            form.setData('remove_org_logo_square', false);
            setSquarePreview(URL.createObjectURL(file));
        } finally {
            setIsOptimizing(false);
        }
    };

    const handleRemoveSquare = () => {
        form.setData('org_logo_square', null);
        form.setData('remove_org_logo_square', true);
        setSquarePreview(null);
        if (squareInputRef.current) squareInputRef.current.value = '';
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        form.post('/dns-admin/settings/profile', {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Profil & Identitas Platform berhasil disimpan.');
            },
            onError: (errs) => {
                const first = Object.values(errs || {})[0];
                if (first && window.toastr) {
                    window.toastr.error(first);
                }
            },
        });
    };

    const handleCopyImageLink = (path, label = 'Tautan gambar', targetElement = null) => {
        const fullUrl = getFullImageUrl(path);
        if (!fullUrl) return;
        copyToClipboard(fullUrl, label, targetElement);
    };

    const currentLogoSrc = getImageSrc(organizationSettings.org_logo);
    const currentSquareSrc = getImageSrc(organizationSettings.org_logo_square);

    const checkerboardStyle = {
        backgroundImage: 'repeating-conic-gradient(#f1f1f4 0% 25%, #ffffff 0% 50%)',
        backgroundSize: '16px 16px',
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-home-2 text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Identitas Platform & Branding
                            </h3>
                            <span className="text-muted fs-8">
                                Konfigurasi nama resmi, identitas brand, visi misi, serta logo platform
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={handleOpenModal}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Profil Platform</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Brand Banner Card */}
                    <div className="p-5 border rounded-3 bg-light-subtle mb-6 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
                        <div className="d-flex align-items-center gap-4">
                            <div className="d-flex flex-column align-items-center gap-1 flex-shrink-0">
                                <div
                                    className="symbol rounded-3 bg-white border p-2 d-flex align-items-center justify-content-center shadow-xs overflow-hidden"
                                    style={{ width: '85px', height: '65px', ...checkerboardStyle }}
                                >
                                    {currentLogoSrc ? (
                                        <img
                                            src={currentLogoSrc}
                                            alt="Logo"
                                            className="w-100 h-100 object-fit-contain"
                                        />
                                    ) : (
                                        <i className="ki-outline ki-bank fs-2x text-primary"></i>
                                    )}
                                </div>
                                {organizationSettings.org_logo && (
                                    <button
                                        type="button"
                                        onClick={(e) => handleCopyImageLink(organizationSettings.org_logo, 'Tautan Logo Utama', e.currentTarget)}
                                        className="btn btn-flush text-primary text-hover-primary p-0 fs-9 fw-semibold d-inline-flex align-items-center gap-1 mt-1"
                                        style={{ minHeight: 'unset', lineHeight: 'normal', fontSize: '11px' }}
                                        title="Salin Tautan Logo Utama"
                                    >
                                        <i className="ki-outline ki-copy p-0 m-0" style={{ fontSize: '11px' }}></i>
                                        <span>Salin Link</span>
                                    </button>
                                )}
                            </div>
                            <div>
                                <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                                    <h4 className="fw-bolder text-gray-900 fs-4 mb-0">
                                        {organizationSettings.org_name || 'PT SubsEngine Teknologi Indonesia'}
                                    </h4>
                                    <span className="badge badge-light-primary fw-bold fs-8">
                                        {organizationSettings.org_category_status || 'Platform SaaS / Lisensi'}
                                    </span>
                                </div>
                                <span className="text-primary fw-semibold fs-7 d-block mb-1">
                                    {organizationSettings.org_brand_name || 'SubsEngine Platform'}
                                </span>
                                <span className="text-muted fs-8 fst-italic">
                                    "{organizationSettings.org_tagline || 'Central License & Subscription Billing Platform'}"
                                </span>
                            </div>
                        </div>

                        {currentSquareSrc && (
                            <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                <span className="text-muted fs-9">Icon 1:1:</span>
                                <div className="d-flex flex-column align-items-center gap-1">
                                    <div
                                        className="symbol symbol-45px rounded-3 border p-1 bg-white overflow-hidden shadow-xs"
                                        style={checkerboardStyle}
                                    >
                                        <img src={currentSquareSrc} alt="Icon 1:1" className="w-100 h-100 object-fit-contain" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={(e) => handleCopyImageLink(organizationSettings.org_logo_square, 'Tautan Icon Square', e.currentTarget)}
                                        className="btn btn-flush text-primary text-hover-primary p-0 fs-9 fw-semibold d-inline-flex align-items-center gap-1 mt-1"
                                        style={{ minHeight: 'unset', lineHeight: 'normal', fontSize: '11px' }}
                                        title="Salin Tautan Icon Square"
                                    >
                                        <i className="ki-outline ki-copy p-0 m-0" style={{ fontSize: '11px' }}></i>
                                        <span>Salin</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Metadata Overview Grid */}
                    <div className="row g-6 mb-6">
                        <div className="col-12 col-md-6">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Nama Resmi Platform / Perusahaan</div>
                            <div className="text-gray-900 fw-bold fs-6 mb-4">
                                {organizationSettings.org_name || '-'}
                            </div>

                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Nama Brand / Panggilan</div>
                            <div className="text-gray-900 fw-medium fs-6 mb-4">
                                {organizationSettings.org_brand_name || '-'}
                            </div>

                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Tagline / Motto</div>
                            <div className="text-gray-900 fw-medium fs-6">
                                {organizationSettings.org_tagline || '-'}
                            </div>
                        </div>

                        <div className="col-12 col-md-6">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Tipe Layanan / Entitas</div>
                            <div className="mb-4">
                                <span className="badge badge-light-success fw-bold fs-7 px-3 py-2">
                                    {organizationSettings.org_category_status || 'Platform SaaS / Lisensi'}
                                </span>
                            </div>

                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Logo Utama (Landscape/Horizontal)</div>
                            <div className="mb-4 d-flex align-items-center gap-2 flex-wrap">
                                {organizationSettings.org_logo ? (
                                    <>
                                        <span className="badge badge-light-success fw-bold fs-8">
                                            <i className="ki-outline ki-check-circle me-1"></i>
                                            Tersedia
                                        </span>
                                        <button
                                            type="button"
                                            onClick={(e) => handleCopyImageLink(organizationSettings.org_logo, 'Tautan Logo Utama', e.currentTarget)}
                                            className="btn btn-sm btn-light-primary fw-semibold py-1 px-2 fs-8 d-inline-flex align-items-center gap-1"
                                            style={{ minHeight: 'unset', lineHeight: 'normal' }}
                                            title="Salin URL gambar ke clipboard"
                                        >
                                            <i className="ki-outline ki-copy fs-8 p-0 m-0"></i>
                                            <span>Salin Link</span>
                                        </button>
                                        <a
                                            href={getFullImageUrl(organizationSettings.org_logo)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-sm btn-light fw-semibold py-1 px-2 fs-8 d-inline-flex align-items-center gap-1"
                                            style={{ minHeight: 'unset', lineHeight: 'normal' }}
                                            title="Buka gambar di tab baru"
                                        >
                                            <i className="ki-outline ki-exit-right-corner fs-8 p-0 m-0"></i>
                                            <span>Buka</span>
                                        </a>
                                    </>
                                ) : (
                                    <span className="badge badge-light-secondary fw-semibold fs-8">
                                        Belum diunggah
                                    </span>
                                )}
                            </div>

                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Logo Bujursangkar / Icon (1:1)</div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                {organizationSettings.org_logo_square ? (
                                    <>
                                        <span className="badge badge-light-success fw-bold fs-8">
                                            <i className="ki-outline ki-check-circle me-1"></i>
                                            Tersedia
                                        </span>
                                        <button
                                            type="button"
                                            onClick={(e) => handleCopyImageLink(organizationSettings.org_logo_square, 'Tautan Icon Square', e.currentTarget)}
                                            className="btn btn-sm btn-light-primary fw-semibold py-1 px-2 fs-8 d-inline-flex align-items-center gap-1"
                                            style={{ minHeight: 'unset', lineHeight: 'normal' }}
                                            title="Salin URL icon ke clipboard"
                                        >
                                            <i className="ki-outline ki-copy fs-8 p-0 m-0"></i>
                                            <span>Salin Link</span>
                                        </button>
                                        <a
                                            href={getFullImageUrl(organizationSettings.org_logo_square)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-sm btn-light fw-semibold py-1 px-2 fs-8 d-inline-flex align-items-center gap-1"
                                            style={{ minHeight: 'unset', lineHeight: 'normal' }}
                                            title="Buka icon di tab baru"
                                        >
                                            <i className="ki-outline ki-exit-right-corner fs-8 p-0 m-0"></i>
                                            <span>Buka</span>
                                        </a>
                                    </>
                                ) : (
                                    <span className="badge badge-light-secondary fw-semibold fs-8">
                                        Belum diunggah
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Ringkasan Profil & Visi Misi */}
                    <div className="mb-6">
                        <div className="text-gray-600 fw-semibold fs-7 mb-2">Profil Ringkas Organisasi</div>
                        <div className="text-gray-800 fs-7 bg-light p-4 rounded-3 border" style={{ lineHeight: '1.6' }}>
                            {organizationSettings.org_description || '-'}
                        </div>
                    </div>

                    <div className="row g-6">
                        <div className="col-12 col-md-6">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Visi Platform</div>
                            <div className="text-gray-800 fs-7 bg-light p-4 rounded-3 border h-100" style={{ lineHeight: '1.6' }}>
                                {organizationSettings.org_vision || '-'}
                            </div>
                        </div>

                        <div className="col-12 col-md-6">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Misi Platform</div>
                            <div className="text-gray-800 fs-7 bg-light p-4 rounded-3 border h-100" style={{ whiteSpace: 'pre-line', lineHeight: '1.6' }}>
                                {organizationSettings.org_mission || '-'}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Identitas ini disematkan pada seluruh halaman website, halaman katalog produk, dan kop dokumen resmi.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Profil */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-home-2 text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Profil & Identitas Platform
                                        </h4>
                                        <span className="text-muted fs-8">Perbarui data platform dan unggah file logo resmi</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowModal(false)}
                                    aria-label="Close"
                                ></button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body py-5 px-6" style={{ maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-8">
                                            <label className="form-label required fw-bold fs-7">Nama Resmi Platform / Perusahaan</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid fs-7 ${form.errors.org_name ? 'is-invalid' : ''}`}
                                                value={form.data.org_name}
                                                onChange={(e) => form.setData('org_name', e.target.value)}
                                                placeholder="Contoh: PT SubsEngine Teknologi Indonesia"
                                                required
                                            />
                                            {form.errors.org_name && (
                                                <div className="invalid-feedback">{form.errors.org_name}</div>
                                            )}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Nama Brand / Populer</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_brand_name}
                                                onChange={(e) => form.setData('org_brand_name', e.target.value)}
                                                placeholder="Contoh: SubsEngine Platform"
                                            />
                                        </div>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-8">
                                            <label className="form-label fw-bold fs-7">Tagline / Motto</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_tagline}
                                                onChange={(e) => form.setData('org_tagline', e.target.value)}
                                                placeholder="Contoh: Central License & Subscription Billing Platform"
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Kategori / Status</label>
                                            <select
                                                className="form-select form-select-solid fs-7"
                                                value={form.data.org_category_status}
                                                onChange={(e) => form.setData('org_category_status', e.target.value)}
                                            >
                                                <option value="Platform SaaS / Lisensi">Platform SaaS / Lisensi</option>
                                                <option value="Software House">Software House</option>
                                                <option value="Cloud Provider">Cloud Provider</option>
                                                <option value="Digital Agency">Digital Agency</option>
                                                <option value="Organisasi Kemasyarakatan">Organisasi Kemasyarakatan</option>
                                                <option value="Komunitas Sosial">Komunitas Sosial</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Profil Ringkas Organisasi</label>
                                        <textarea
                                            className="form-control form-control-solid fs-7"
                                            rows="2"
                                            value={form.data.org_description}
                                            onChange={(e) => form.setData('org_description', e.target.value)}
                                        ></textarea>
                                    </div>

                                    <div className="row g-4 mb-5">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Visi Platform</label>
                                            <textarea
                                                className="form-control form-control-solid fs-7"
                                                rows="3"
                                                value={form.data.org_vision}
                                                onChange={(e) => form.setData('org_vision', e.target.value)}
                                            ></textarea>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Misi Platform</label>
                                            <textarea
                                                className="form-control form-control-solid fs-7"
                                                rows="3"
                                                value={form.data.org_mission}
                                                onChange={(e) => form.setData('org_mission', e.target.value)}
                                            ></textarea>
                                        </div>
                                    </div>

                                    <div className="separator my-4"></div>
                                    <span className="fw-bolder fs-7 text-gray-900 mb-3 d-block">
                                        Unggah File Logo Resmi (PNG, JPG, WEBP, SVG - Maks. 2MB)
                                    </span>

                                    {/* Upload Logo Utama & Logo Square */}
                                    <div className="row g-4">
                                        {/* Logo Utama */}
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7 d-block">Logo Utama (Horizontal / Landscape)</label>
                                            <div className="border border-dashed border-gray-300 rounded-3 p-3 bg-light-subtle">
                                                <div
                                                    className="d-flex align-items-center justify-content-center border rounded-2 mb-3 position-relative overflow-hidden"
                                                    style={{ height: '90px', ...checkerboardStyle }}
                                                >
                                                    {logoPreview ? (
                                                        <img
                                                            src={logoPreview}
                                                            alt="Preview Logo Utama"
                                                            className="w-100 h-100 object-fit-contain p-2"
                                                        />
                                                    ) : (
                                                        <div className="text-center text-muted fs-8">
                                                            <i className="ki-outline ki-picture fs-2 text-gray-400 d-block mb-1"></i>
                                                            <span>Belum ada logo utama</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <input
                                                    type="file"
                                                    ref={logoInputRef}
                                                    onChange={handleLogoChange}
                                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                    className="d-none"
                                                />

                                                <div className="d-flex align-items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => logoInputRef.current?.click()}
                                                        className="btn btn-sm btn-light-primary fw-bold flex-grow-1"
                                                    >
                                                        <i className="ki-outline ki-file-up fs-5 me-1"></i>
                                                        {logoPreview ? 'Ganti Logo' : 'Pilih File Logo'}
                                                    </button>
                                                    {logoPreview && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveLogo}
                                                            className="btn btn-sm btn-light-danger fw-bold"
                                                            title="Hapus Logo"
                                                        >
                                                            <i className="ki-outline ki-trash fs-5"></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {organizationSettings.org_logo && (
                                                    <div className="input-group input-group-sm mt-2">
                                                        <input
                                                            type="text"
                                                            readOnly
                                                            className="form-control form-control-solid fs-9 font-monospace cursor-pointer"
                                                            value={getFullImageUrl(organizationSettings.org_logo)}
                                                            onClick={(e) => {
                                                                e.target.select();
                                                                handleCopyImageLink(organizationSettings.org_logo, 'Tautan Logo Utama', e.target);
                                                            }}
                                                            title="Klik untuk menyalin tautan gambar"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleCopyImageLink(organizationSettings.org_logo, 'Tautan Logo Utama', e.currentTarget)}
                                                            className="btn btn-sm btn-light-primary fw-bold fs-9 d-flex align-items-center gap-1 px-3"
                                                            title="Salin Link Gambar"
                                                        >
                                                            <i className="ki-outline ki-copy fs-7"></i>
                                                            <span>Salin</span>
                                                        </button>
                                                    </div>
                                                )}
                                                {form.errors.org_logo && (
                                                    <div className="text-danger fs-8 mt-1">{form.errors.org_logo}</div>
                                                )}
                                                <span className="text-muted fs-9 d-block mt-1">Disarankan PNG/SVG transparan (lebar maks. 1200px)</span>
                                            </div>
                                        </div>

                                        {/* Logo Kotak / Icon 1:1 */}
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7 d-block">Logo Icon / Square (Rasio 1:1)</label>
                                            <div className="border border-dashed border-gray-300 rounded-3 p-3 bg-light-subtle">
                                                <div
                                                    className="d-flex align-items-center justify-content-center border rounded-2 mb-3 position-relative overflow-hidden"
                                                    style={{ height: '90px', ...checkerboardStyle }}
                                                >
                                                    {squarePreview ? (
                                                        <img
                                                            src={squarePreview}
                                                            alt="Preview Icon"
                                                            className="w-100 h-100 object-fit-contain p-2"
                                                        />
                                                    ) : (
                                                        <div className="text-center text-muted fs-8">
                                                            <i className="ki-outline ki-picture fs-2 text-gray-400 d-block mb-1"></i>
                                                            <span>Belum ada icon square</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <input
                                                    type="file"
                                                    ref={squareInputRef}
                                                    onChange={handleSquareChange}
                                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                    className="d-none"
                                                />

                                                <div className="d-flex align-items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => squareInputRef.current?.click()}
                                                        className="btn btn-sm btn-light-primary fw-bold flex-grow-1"
                                                    >
                                                        <i className="ki-outline ki-file-up fs-5 me-1"></i>
                                                        {squarePreview ? 'Ganti Icon' : 'Pilih File Icon'}
                                                    </button>
                                                    {squarePreview && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveSquare}
                                                            className="btn btn-sm btn-light-danger fw-bold"
                                                            title="Hapus Icon"
                                                        >
                                                            <i className="ki-outline ki-trash fs-5"></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {organizationSettings.org_logo_square && (
                                                    <div className="input-group input-group-sm mt-2">
                                                        <input
                                                            type="text"
                                                            readOnly
                                                            className="form-control form-control-solid fs-9 font-monospace cursor-pointer"
                                                            value={getFullImageUrl(organizationSettings.org_logo_square)}
                                                            onClick={(e) => {
                                                                e.target.select();
                                                                handleCopyImageLink(organizationSettings.org_logo_square, 'Tautan Icon Square', e.target);
                                                            }}
                                                            title="Klik untuk menyalin tautan icon"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={(e) => handleCopyImageLink(organizationSettings.org_logo_square, 'Tautan Icon Square', e.currentTarget)}
                                                            className="btn btn-sm btn-light-primary fw-bold fs-9 d-flex align-items-center gap-1 px-3"
                                                            title="Salin Link Gambar"
                                                        >
                                                            <i className="ki-outline ki-copy fs-7"></i>
                                                            <span>Salin</span>
                                                        </button>
                                                    </div>
                                                )}
                                                {form.errors.org_logo_square && (
                                                    <div className="text-danger fs-8 mt-1">{form.errors.org_logo_square}</div>
                                                )}
                                                <span className="text-muted fs-9 d-block mt-1">Digunakan untuk avatar & favicon (rasio 1:1 bujursangkar)</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={form.processing || isOptimizing}>
                                        {isOptimizing ? 'Mengoptimalkan Gambar...' : form.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
