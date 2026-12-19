import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function SiteTab({
    siteSettings = {},
    canEdit = false,
    currentAppName = 'SubsEngine Platform',
}) {
    const [showModal, setShowModal] = useState(false);
    const [previewType, setPreviewType] = useState('google'); // 'google' | 'social'

    const siteForm = useForm({
        site_title: siteSettings.site_title || currentAppName,
        site_sitename: siteSettings.site_sitename || 'subsengine.id',
        site_url: siteSettings.site_url || (typeof window !== 'undefined' ? window.location.origin : 'https://subsengine.id'),
        site_type: siteSettings.site_type || 'website',
        site_description: siteSettings.site_description || 'Platform manajemen langganan, invoice otomatis, dan validasi lisensi website klien terpusat.',
        site_keywords: siteSettings.site_keywords || 'Subscription, Billing, License Key, SaaS, Website Klien, Payment Gateway, Webhook',
        site_author: siteSettings.site_author || 'SubsEngine Platform',
        site_og_image: siteSettings.site_og_image || '',
        site_favicon: siteSettings.site_favicon || '',
        site_robots: siteSettings.site_robots || 'index, follow',
        google_site_verification: siteSettings.google_site_verification || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        siteForm.put('/dns-admin/web-settings/site', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Pengaturan Site & SEO berhasil diperbarui.');
            },
        });
    };

    // Parse keywords for badge presentation
    const keywordsList = (siteSettings.site_keywords || '')
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

    const isNoIndex = (siteSettings.site_robots || '').toLowerCase().includes('noindex');

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-geolocation text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Site Identity & SEO Configuration
                            </h3>
                            <span className="text-muted fs-8">
                                Konfigurasi metadata mesin pencari (Google SERP) & protokol Open Graph
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit SEO Settings</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Live SERP & Social Preview Card */}
                    <div className="border border-dashed border-gray-300 rounded-3 p-5 mb-8 bg-light-subtle">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
                            <div className="d-flex align-items-center gap-2">
                                <i className="ki-outline ki-eye text-primary fs-4"></i>
                                <span className="fw-bolder text-gray-900 fs-6">
                                    Simulasi Pratinjau Tampilan (Live Preview)
                                </span>
                            </div>

                            <div className="btn-group btn-group-sm">
                                <button
                                    type="button"
                                    onClick={() => setPreviewType('google')}
                                    className={`btn btn-sm ${previewType === 'google' ? 'btn-primary' : 'btn-light'}`}
                                >
                                    <i className="ki-outline ki-google fs-6 me-1"></i>
                                    Google SERP
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewType('social')}
                                    className={`btn btn-sm ${previewType === 'social' ? 'btn-primary' : 'btn-light'}`}
                                >
                                    <i className="ki-outline ki-share fs-6 me-1"></i>
                                    Social / WhatsApp Card
                                </button>
                            </div>
                        </div>

                        {previewType === 'google' ? (
                            /* Google Search Result Preview */
                            <div className="bg-white p-4 rounded-3 border shadow-xs max-w-700px">
                                <div className="d-flex align-items-center gap-2 mb-1">
                                    <div
                                        className="symbol symbol-20px rounded-circle bg-light d-flex align-items-center justify-content-center overflow-hidden border"
                                        style={{ width: '22px', height: '22px' }}
                                    >
                                        {siteSettings.site_favicon ? (
                                            <img
                                                src={siteSettings.site_favicon}
                                                alt="Favicon"
                                                className="w-100 h-100 object-fit-contain"
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                }}
                                            />
                                        ) : (
                                            <i className="ki-outline ki-globe text-primary fs-7"></i>
                                        )}
                                    </div>
                                    <div className="d-flex flex-column leading-none">
                                        <span className="text-gray-900 fw-semibold fs-8">
                                            {siteSettings.site_sitename || 'subsengine.id'}
                                        </span>
                                        <span className="text-gray-500 fs-9 text-truncate" style={{ maxWidth: '400px' }}>
                                            {siteSettings.site_url || 'https://subsengine.id'}
                                        </span>
                                    </div>
                                    <span className="badge badge-light-secondary ms-auto fs-9 py-1 px-2">
                                        Google Search Snippet
                                    </span>
                                </div>

                                <h4
                                    className="fs-5 fw-bold mb-1 text-truncate"
                                    style={{ color: '#1a0dab', cursor: 'pointer', textDecoration: 'none' }}
                                    title={siteSettings.site_title}
                                >
                                    {siteSettings.site_title || currentAppName}
                                </h4>

                                <p className="text-gray-700 fs-7 mb-0 line-clamp-2" style={{ lineHeight: '1.45' }}>
                                    {siteSettings.site_description || 'Belum ada deskripsi meta website yang ditentukan.'}
                                </p>
                            </div>
                        ) : (
                            /* Social Share / WhatsApp Card Preview */
                            <div className="bg-white rounded-3 border shadow-xs max-w-500px overflow-hidden">
                                <div
                                    className="bg-light-primary d-flex align-items-center justify-content-center overflow-hidden position-relative"
                                    style={{ height: '180px' }}
                                >
                                    {siteSettings.site_og_image ? (
                                        <img
                                            src={siteSettings.site_og_image}
                                            alt="OG Thumbnail"
                                            className="w-100 h-100 object-fit-cover"
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                            }}
                                        />
                                    ) : (
                                        <div className="text-center p-4">
                                            <i className="ki-outline ki-picture text-muted fs-3x mb-2 d-block"></i>
                                            <span className="text-muted fs-8">
                                                Belum ada Social Share Image (OG Image)
                                            </span>
                                        </div>
                                    )}
                                    <span className="position-absolute top-0 end-0 m-2 badge badge-dark bg-opacity-75 fs-9">
                                        {siteSettings.site_type || 'website'}
                                    </span>
                                </div>
                                <div className="p-4 bg-light-subtle border-top">
                                    <div className="text-uppercase text-muted fw-bold fs-9 mb-1">
                                        {siteSettings.site_sitename || 'SUBSENGINE.ID'}
                                    </div>
                                    <h5 className="fw-bolder text-gray-900 fs-6 mb-1 text-truncate">
                                        {siteSettings.site_title || currentAppName}
                                    </h5>
                                    <p className="text-gray-600 fs-7 mb-0 text-truncate">
                                        {siteSettings.site_description || '-'}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Metadata Overview Grid */}
                    <div className="row g-8">
                        {/* Left Column: Identitas & Open Graph */}
                        <div className="col-12 col-md-6">
                            <div className="d-flex align-items-center gap-2 mb-4 pb-2 border-bottom">
                                <i className="ki-outline ki-abstract-26 text-primary fs-4"></i>
                                <span className="fw-bold text-gray-900 fs-6">Identitas & Open Graph</span>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Title Website (Meta Title)</div>
                                <div className="text-gray-900 fw-bold fs-6">
                                    {siteSettings.site_title || currentAppName}
                                </div>
                                <span className="text-muted fs-9">
                                    {(siteSettings.site_title || '').length} karakter (Rekomendasi: 50–60 karakter)
                                </span>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Sitename (Brand)</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {siteSettings.site_sitename || '-'}
                                </div>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Author / Publisher</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {siteSettings.site_author || '-'}
                                </div>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Open Graph Type (og:type)</div>
                                <div className="fw-medium fs-6">
                                    <span className="badge badge-light-primary fw-bold px-3 py-2">
                                        {siteSettings.site_type || 'website'}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Social Share Image (OG Image)</div>
                                {siteSettings.site_og_image ? (
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="symbol symbol-45px rounded border overflow-hidden"
                                            style={{ width: '60px', height: '40px' }}
                                        >
                                            <img
                                                src={siteSettings.site_og_image}
                                                alt="OG Preview"
                                                className="w-100 h-100 object-fit-cover"
                                            />
                                        </div>
                                        <div className="text-truncate fs-7 font-monospace text-primary" style={{ maxWidth: '280px' }}>
                                            {siteSettings.site_og_image}
                                        </div>
                                    </div>
                                ) : (
                                    <span className="text-muted fs-7">Belum Ditetapkan</span>
                                )}
                            </div>
                        </div>

                        {/* Right Column: Indexing & Verification */}
                        <div className="col-12 col-md-6">
                            <div className="d-flex align-items-center gap-2 mb-4 pb-2 border-bottom">
                                <i className="ki-outline ki-shield-search text-primary fs-4"></i>
                                <span className="fw-bold text-gray-900 fs-6">Pengindeksan & Verifikasi</span>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Canonical URL</div>
                                <div className="text-primary fw-medium fs-6 text-break">
                                    {siteSettings.site_url ? (
                                        <a href={siteSettings.site_url} target="_blank" rel="noopener noreferrer" className="text-primary text-hover-underline">
                                            {siteSettings.site_url}
                                            <i className="ki-outline ki-exit-right-corner fs-7 ms-1"></i>
                                        </a>
                                    ) : '-'}
                                </div>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Status Perayapan (Robots Meta)</div>
                                <div>
                                    {isNoIndex ? (
                                        <span className="badge badge-light-danger fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-danger h-6px w-6px"></span>
                                            {siteSettings.site_robots || 'noindex, nofollow'} (Tidak Terindeks)
                                        </span>
                                    ) : (
                                        <span className="badge badge-light-success fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-success h-6px w-6px"></span>
                                            {siteSettings.site_robots || 'index, follow'} (Terindeks Google)
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mb-5">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Favicon Website</div>
                                {siteSettings.site_favicon ? (
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="symbol symbol-30px rounded border p-1 bg-white d-flex align-items-center justify-content-center"
                                        >
                                            <img
                                                src={siteSettings.site_favicon}
                                                alt="Favicon"
                                                className="w-100 h-100 object-fit-contain"
                                            />
                                        </div>
                                        <div className="text-truncate fs-7 font-monospace text-gray-800" style={{ maxWidth: '280px' }}>
                                            {siteSettings.site_favicon}
                                        </div>
                                    </div>
                                ) : (
                                    <span className="text-muted fs-7">Belum Ditetapkan (Default Browser)</span>
                                )}
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Google Search Console Verification</div>
                                {siteSettings.google_site_verification ? (
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge badge-light-success fw-semibold">
                                            <i className="ki-outline ki-verify text-success fs-7 me-1"></i>
                                            Terverifikasi
                                        </span>
                                        <code className="text-gray-800 fs-8 bg-light px-2 py-1 rounded">
                                            {siteSettings.google_site_verification}
                                        </code>
                                    </div>
                                ) : (
                                    <span className="text-muted fs-7">Belum Dikonfigurasi</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="separator my-6"></div>

                    {/* Meta Description & Keywords Rows */}
                    <div className="row g-6">
                        <div className="col-12 col-lg-7">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1 d-flex align-items-center justify-content-between">
                                <span>Meta Description</span>
                                <span className="text-muted fs-9">
                                    {(siteSettings.site_description || '').length} karakter (Rekomendasi: 140–160 karakter)
                                </span>
                            </div>
                            <div className="text-gray-900 fw-medium fs-6 bg-light p-4 rounded-3 border">
                                {siteSettings.site_description || '-'}
                            </div>
                        </div>

                        <div className="col-12 col-lg-5">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Meta Keywords</div>
                            <div className="d-flex flex-wrap gap-1 bg-light p-4 rounded-3 border min-h-60px align-content-start">
                                {keywordsList.length > 0 ? (
                                    keywordsList.map((kw, idx) => (
                                        <span key={idx} className="badge badge-secondary fs-8 fw-semibold">
                                            {kw}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-muted fs-7">-</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Pengaturan SEO otomatis disematkan pada tag <code>&lt;head&gt;</code> HTML website untuk perayapan Googlebot, WhatsApp, Facebook, dan platform sosial lainnya.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Site & SEO Settings */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-geolocation text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Site & SEO Configuration
                                        </h4>
                                        <span className="text-muted fs-8">Atur identitas situs, meta tag SEO, dan Open Graph</span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5 max-h-600px overflow-auto">
                                    {/* Section 1: Identitas Dasar */}
                                    <div className="fw-bolder text-gray-900 fs-6 mb-3 d-flex align-items-center gap-2">
                                        <i className="ki-outline ki-badge text-primary fs-5"></i>
                                        1. Identitas & Meta Title
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-7">
                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                <label className="form-label fw-bold fs-7 mb-0 required">Title Website (Meta Title)</label>
                                                <span className={`fs-9 ${(siteForm.data.site_title || '').length > 60 ? 'text-warning fw-bold' : 'text-muted'}`}>
                                                    {(siteForm.data.site_title || '').length} / 60 Karakter
                                                </span>
                                            </div>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Contoh: SUBSENGINE // BILLING - Manajemen Langganan & Lisensi"
                                                value={siteForm.data.site_title}
                                                onChange={(e) => siteForm.setData('site_title', e.target.value)}
                                                required
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Judul utama yang tampil di tab browser dan hasil pencarian Google (optimal 50–60 karakter).
                                            </span>
                                        </div>

                                        <div className="col-md-5">
                                            <label className="form-label fw-bold fs-7 required">Sitename (Brand)</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Contoh: subsengine.id"
                                                value={siteForm.data.site_sitename}
                                                onChange={(e) => siteForm.setData('site_sitename', e.target.value)}
                                                required
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Nama brand atau nama situs untuk Open Graph (og:site_name).
                                            </span>
                                        </div>
                                    </div>

                                    <div className="row g-4 mb-5">
                                        <div className="col-md-7">
                                            <label className="form-label fw-bold fs-7 required">Canonical URL</label>
                                            <input
                                                type="url"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="https://subsengine.id"
                                                value={siteForm.data.site_url}
                                                onChange={(e) => siteForm.setData('site_url', e.target.value)}
                                                required
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Alamat web resmi rujukan utama (rel="canonical").
                                            </span>
                                        </div>

                                        <div className="col-md-5">
                                            <label className="form-label fw-bold fs-7">Author / Publisher</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Contoh: SubsEngine Platform"
                                                value={siteForm.data.site_author}
                                                onChange={(e) => siteForm.setData('site_author', e.target.value)}
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Nama pemilik konten / platform untuk meta author.
                                            </span>
                                        </div>
                                    </div>

                                    {/* Section 2: Deskripsi & Kata Kunci */}
                                    <div className="fw-bolder text-gray-900 fs-6 mb-3 d-flex align-items-center gap-2">
                                        <i className="ki-outline ki-document text-primary fs-5"></i>
                                        2. Deskripsi & Kata Kunci
                                    </div>

                                    <div className="mb-4">
                                        <div className="d-flex align-items-center justify-content-between mb-1">
                                            <label className="form-label fw-bold fs-7 mb-0">Meta Description</label>
                                            <span className={`fs-9 ${(siteForm.data.site_description || '').length > 160 ? 'text-warning fw-bold' : 'text-muted'}`}>
                                                {(siteForm.data.site_description || '').length} / 160 Karakter
                                            </span>
                                        </div>
                                        <textarea
                                            className="form-control form-control-solid fs-7"
                                            rows="3"
                                            placeholder="Deskripsi singkat mengenai website untuk cuplikan hasil pencarian Google..."
                                            value={siteForm.data.site_description}
                                            onChange={(e) => siteForm.setData('site_description', e.target.value)}
                                        ></textarea>
                                        <span className="text-muted fs-9 mt-1 d-block">
                                            Rangkuman isi website (rekomendasi 140–160 karakter agar tidak terpotong di Google).
                                        </span>
                                    </div>

                                    <div className="mb-5">
                                        <label className="form-label fw-bold fs-7">Meta Keywords</label>
                                        <textarea
                                            className="form-control form-control-solid fs-7"
                                            rows="2"
                                            placeholder="Subscription, Billing, License Key, SaaS, Website Klien"
                                            value={siteForm.data.site_keywords}
                                            onChange={(e) => siteForm.setData('site_keywords', e.target.value)}
                                        ></textarea>
                                        <span className="text-muted fs-9 mt-1 d-block">
                                            Pisahkan setiap kata kunci dengan tanda koma (,).
                                        </span>
                                    </div>

                                    {/* Section 3: Open Graph & Media Visual */}
                                    <div className="fw-bolder text-gray-900 fs-6 mb-3 d-flex align-items-center gap-2">
                                        <i className="ki-outline ki-picture text-primary fs-5"></i>
                                        3. Open Graph & Media Visual
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Open Graph Type (og:type)</label>
                                            <select
                                                className="form-select form-select-solid fs-7"
                                                value={siteForm.data.site_type}
                                                onChange={(e) => siteForm.setData('site_type', e.target.value)}
                                            >
                                                <option value="website">website (Website / Portal Umum)</option>
                                                <option value="organization">organization (Perusahaan / Platform)</option>
                                                <option value="non_profit">product (Produk / Layanan SaaS)</option>
                                                <option value="article">article (Artikel / Publikasi Berita)</option>
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Favicon Website URL</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="https://subsengine.id/favicon.ico atau /favicon.ico"
                                                value={siteForm.data.site_favicon}
                                                onChange={(e) => siteForm.setData('site_favicon', e.target.value)}
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                URL ikon tab browser (.ico atau .png 32x32px).
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mb-5">
                                        <label className="form-label fw-bold fs-7">Social Share Image URL (OG Image)</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7"
                                            placeholder="https://subsengine.id/images/og-thumbnail.jpg"
                                            value={siteForm.data.site_og_image}
                                            onChange={(e) => siteForm.setData('site_og_image', e.target.value)}
                                        />
                                        <span className="text-muted fs-9 mt-1 d-block">
                                            URL gambar pratinjau thumbnail saat link dibagikan di WhatsApp, Facebook, Telegram (rasio 1.91:1, contoh: 1200x630 piksel).
                                        </span>
                                    </div>

                                    {/* Section 4: Mesin Pencari & Verifikasi */}
                                    <div className="fw-bolder text-gray-900 fs-6 mb-3 d-flex align-items-center gap-2">
                                        <i className="ki-outline ki-shield-search text-primary fs-5"></i>
                                        4. Pengindeksan & Verifikasi Google
                                    </div>

                                    <div className="row g-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Robots Meta Directive</label>
                                            <select
                                                className="form-select form-select-solid fs-7"
                                                value={siteForm.data.site_robots}
                                                onChange={(e) => siteForm.setData('site_robots', e.target.value)}
                                            >
                                                <option value="index, follow">index, follow (Izinkan Google Mengindeks & Menelusuri)</option>
                                                <option value="noindex, nofollow">noindex, nofollow (Larang Googlebot Mengindeks)</option>
                                                <option value="noindex, follow">noindex, follow (Jangan Indeks, Telusuri Link)</option>
                                                <option value="index, nofollow">index, nofollow (Indeks, Jangan Telusuri Link)</option>
                                            </select>
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Gunakan <code>noindex, nofollow</code> jika website masih dalam tahap pengerjaan (development).
                                            </span>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Google Search Console Verification</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder="Contoh: abc123def456_verification_code"
                                                value={siteForm.data.site_google_verification || siteForm.data.google_site_verification}
                                                onChange={(e) => siteForm.setData('google_site_verification', e.target.value)}
                                            />
                                            <span className="text-muted fs-9 mt-1 d-block">
                                                Kode verifikasi HTML meta tag dari Google Search Console.
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={siteForm.processing}>
                                        {siteForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan SEO'}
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
