import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

const CORPORATE_PRESETS = [
    {
        name: 'Ocean Trust',
        desc: 'Biru korporat profesional & aksen oranye energik',
        badge: 'Default',
        primary_color: '#2563EB',
        secondary_color: '#0F172A',
        accent_color: '#F97316',
        body_bg_color: '#F8FAFC',
        card_bg_color: '#FFFFFF',
        navbar_bg_color: '#FFFFFF',
        footer_bg_color: '#0F172A',
        heading_font: "'Plus Jakarta Sans', sans-serif",
        font_family: 'Inter, sans-serif',
        border_radius: '8px',
    },
    {
        name: 'Emerald Charity',
        desc: 'Hijau yayasan peduli / Islami & emas hangat',
        badge: 'Islami / Sosial',
        primary_color: '#059669',
        secondary_color: '#064E3B',
        accent_color: '#F59E0B',
        body_bg_color: '#F0FDF4',
        card_bg_color: '#FFFFFF',
        navbar_bg_color: '#FFFFFF',
        footer_bg_color: '#064E3B',
        heading_font: "'Poppins', sans-serif",
        font_family: 'Inter, sans-serif',
        border_radius: '12px',
    },
    {
        name: 'Warm Humanity',
        desc: 'Oranye ramah kemanusiaan & teal kontras',
        badge: 'Kemanusiaan',
        primary_color: '#EA580C',
        secondary_color: '#431407',
        accent_color: '#0D9488',
        body_bg_color: '#FFFBEB',
        card_bg_color: '#FFFFFF',
        navbar_bg_color: '#FFFFFF',
        footer_bg_color: '#431407',
        heading_font: "'Plus Jakarta Sans', sans-serif",
        font_family: 'Inter, sans-serif',
        border_radius: '8px',
    },
    {
        name: 'Modern NGO',
        desc: 'Ungu modern inovatif & aksen cyan cerah',
        badge: 'Modern',
        primary_color: '#7C3AED',
        secondary_color: '#1E1B4B',
        accent_color: '#06B6D4',
        body_bg_color: '#FAF5FF',
        card_bg_color: '#FFFFFF',
        navbar_bg_color: '#FFFFFF',
        footer_bg_color: '#1E1B4B',
        heading_font: "'Outfit', sans-serif",
        font_family: 'Inter, sans-serif',
        border_radius: '16px',
    },
    {
        name: 'Ruby Care',
        desc: 'Merah kepedulian medis, bencana & kesehatan',
        badge: 'Bencana / Medis',
        primary_color: '#E11D48',
        secondary_color: '#4C0519',
        accent_color: '#F59E0B',
        body_bg_color: '#FFF1F2',
        card_bg_color: '#FFFFFF',
        navbar_bg_color: '#FFFFFF',
        footer_bg_color: '#4C0519',
        heading_font: "'Poppins', sans-serif",
        font_family: 'Inter, sans-serif',
        border_radius: '8px',
    },
];

const FONT_OPTIONS = [
    { label: 'Plus Jakarta Sans (Modern & Elegan)', value: "'Plus Jakarta Sans', sans-serif" },
    { label: 'Inter (Sangat Mudah Dibaca)', value: 'Inter, sans-serif' },
    { label: 'Poppins (Geometris & Bersahabat)', value: "'Poppins', sans-serif" },
    { label: 'Outfit (Modern & Trendi)', value: "'Outfit', sans-serif" },
    { label: 'Montserrat (Tegas & Berani)', value: "'Montserrat', sans-serif" },
    { label: 'Roboto (Klasik & Netral)', value: "'Roboto', sans-serif" },
];

const RADIUS_OPTIONS = [
    { label: 'Sharp (4px) - Formal & Presisi', value: '4px' },
    { label: 'Rounded (8px) - Standar Modern', value: '8px' },
    { label: 'Soft (12px) - Lembut & Elegan', value: '12px' },
    { label: 'Smooth (16px) - Bersahabat', value: '16px' },
    { label: 'Pill / Capsule (9999px) - Dinamis', value: '9999px' },
];

export default function ColorTab({
    colorSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);

    const colorForm = useForm({
        primary_color: colorSettings.primary_color || '#2563EB',
        secondary_color: colorSettings.secondary_color || '#0F172A',
        accent_color: colorSettings.accent_color || '#F97316',
        body_bg_color: colorSettings.body_bg_color || '#F8FAFC',
        card_bg_color: colorSettings.card_bg_color || '#FFFFFF',
        navbar_bg_color: colorSettings.navbar_bg_color || '#FFFFFF',
        footer_bg_color: colorSettings.footer_bg_color || '#0F172A',
        font_family: colorSettings.font_family || 'Inter, sans-serif',
        heading_font: colorSettings.heading_font || "'Plus Jakarta Sans', sans-serif",
        border_radius: colorSettings.border_radius || '8px',
    });

    const applyPreset = (preset) => {
        colorForm.setData({
            primary_color: preset.primary_color,
            secondary_color: preset.secondary_color,
            accent_color: preset.accent_color,
            body_bg_color: preset.body_bg_color,
            card_bg_color: preset.card_bg_color,
            navbar_bg_color: preset.navbar_bg_color,
            footer_bg_color: preset.footer_bg_color,
            heading_font: preset.heading_font,
            font_family: preset.font_family,
            border_radius: preset.border_radius,
        });
        window.toastr?.info(`Preset warna "${preset.name}" diterapkan ke formulir.`);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        colorForm.put('/dns-admin/web-settings/color', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Pengaturan Warna & Branding Website berhasil diperbarui.');
            },
        });
    };

    // Active tokens for display
    const activeTokens = {
        primary: colorSettings.primary_color || '#2563EB',
        secondary: colorSettings.secondary_color || '#0F172A',
        accent: colorSettings.accent_color || '#F97316',
        bodyBg: colorSettings.body_bg_color || '#F8FAFC',
        cardBg: colorSettings.card_bg_color || '#FFFFFF',
        navbarBg: colorSettings.navbar_bg_color || '#FFFFFF',
        footerBg: colorSettings.footer_bg_color || '#0F172A',
        fontBody: colorSettings.font_family || 'Inter, sans-serif',
        fontHeading: colorSettings.heading_font || "'Plus Jakarta Sans', sans-serif",
        radius: colorSettings.border_radius || '8px',
    };

    // Helper preview component
    const renderFrontendMockup = (tokens) => (
        <div
            className="border rounded-4 overflow-hidden shadow-xs"
            style={{
                backgroundColor: tokens.bodyBg,
                fontFamily: tokens.fontBody,
                transition: 'all 0.3s ease',
            }}
        >
            {/* Mockup Navbar */}
            <div
                className="px-4 py-3 d-flex align-items-center justify-content-between border-bottom"
                style={{ backgroundColor: tokens.navbarBg }}
            >
                <div className="d-flex align-items-center gap-2">
                    <div
                        className="d-flex align-items-center justify-content-center text-white fw-bolder"
                        style={{
                            width: '28px',
                            height: '28px',
                            backgroundColor: tokens.primary,
                            borderRadius: tokens.radius,
                            fontSize: '12px',
                        }}
                    >
                        OD
                    </div>
                    <span className="fw-bolder fs-7" style={{ color: tokens.secondary, fontFamily: tokens.fontHeading }}>
                        OpenDonasi
                    </span>
                </div>

                <div className="d-none d-md-flex align-items-center gap-4 fs-8 fw-semibold" style={{ color: '#64748B' }}>
                    <span style={{ color: tokens.primary }}>Beranda</span>
                    <span>Program</span>
                    <span>Laporan</span>
                </div>

                <button
                    type="button"
                    className="btn btn-sm px-3 py-1 fs-8 fw-bold text-white border-0 shadow-xs"
                    style={{
                        backgroundColor: tokens.primary,
                        borderRadius: tokens.radius,
                    }}
                >
                    Masuk
                </button>
            </div>

            {/* Mockup Body Content */}
            <div className="p-4 p-md-5">
                <div className="row align-items-center g-4">
                    <div className="col-12 col-lg-7">
                        <span
                            className="badge fs-8 fw-bold px-3 py-1 mb-2 text-white"
                            style={{
                                backgroundColor: tokens.accent,
                                borderRadius: tokens.radius,
                            }}
                        >
                            <i className="ki-outline ki-flash text-white fs-8 me-1"></i>
                            Program Donasi Pilihan
                        </span>

                        <h4
                            className="fw-bolder mb-2 fs-4"
                            style={{ color: tokens.secondary, fontFamily: tokens.fontHeading, lineHeight: '1.3' }}
                        >
                            Bantu Bersama, Hadirkan Senyuman Anak Yatim & Dhuafa
                        </h4>

                        <p className="fs-7 text-muted mb-4" style={{ lineHeight: '1.5' }}>
                            Kebaikan kecil yang Anda berikan hari ini menjadi harapan besar bagi mereka untuk meraih masa depan yang lebih cerah.
                        </p>

                        <div className="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                className="btn btn-sm px-4 py-2 fs-7 fw-bold text-white border-0 shadow-sm"
                                style={{
                                    backgroundColor: tokens.accent,
                                    borderRadius: tokens.radius,
                                }}
                            >
                                <i className="ki-outline ki-heart text-white fs-6 me-1"></i>
                                Donasi Sekarang
                            </button>
                            <button
                                type="button"
                                className="btn btn-sm px-3 py-2 fs-7 fw-semibold border shadow-none bg-white"
                                style={{
                                    color: tokens.secondary,
                                    borderRadius: tokens.radius,
                                }}
                            >
                                Lihat Rincian
                            </button>
                        </div>
                    </div>

                    <div className="col-12 col-lg-5">
                        {/* Mockup Card */}
                        <div
                            className="p-4 border shadow-sm"
                            style={{
                                backgroundColor: tokens.cardBg,
                                borderRadius: tokens.radius,
                            }}
                        >
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="fs-8 text-muted">Target Terkumpul</span>
                                <span className="fs-7 fw-bolder" style={{ color: tokens.primary }}>
                                    85%
                                </span>
                            </div>

                            {/* Progress Bar */}
                            <div className="w-100 bg-gray-200 rounded-pill overflow-hidden mb-3" style={{ height: '8px' }}>
                                <div
                                    className="h-100 rounded-pill"
                                    style={{
                                        width: '85%',
                                        backgroundColor: tokens.primary,
                                        transition: 'width 0.4s ease',
                                    }}
                                ></div>
                            </div>

                            <div className="d-flex align-items-center justify-content-between fs-8">
                                <div>
                                    <span className="text-muted d-block fs-9">Terkumpul</span>
                                    <strong style={{ color: tokens.secondary }}>Rp 85.000.000</strong>
                                </div>
                                <div className="text-end">
                                    <span className="text-muted d-block fs-9">Sisa Waktu</span>
                                    <strong style={{ color: tokens.secondary }}>12 Hari Lagi</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mockup Footer */}
            <div
                className="px-4 py-2 d-flex align-items-center justify-content-between fs-9 text-muted"
                style={{ backgroundColor: tokens.footerBg }}
            >
                <span className="text-white text-opacity-75">
                    © 2026 OpenDonasi. Semua Hak Dilindungi.
                </span>
                <span
                    className="fw-bold px-2 py-0.5 rounded"
                    style={{
                        backgroundColor: 'rgba(255,255,255,0.1)',
                        color: tokens.accent,
                        borderRadius: tokens.radius,
                    }}
                >
                    Verified Foundation
                </span>
            </div>
        </div>
    );

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-color-swatch text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Color & Corporate Branding
                            </h3>
                            <span className="text-muted fs-8">
                                Konfigurasi palet warna corporate, tipografi, dan gaya visual frontend
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Brand Colors</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Live Frontend Mockup Simulation */}
                    <div className="mb-8">
                        <div className="d-flex align-items-center justify-content-between mb-3">
                            <div className="d-flex align-items-center gap-2">
                                <i className="ki-outline ki-laptop text-primary fs-4"></i>
                                <span className="fw-bolder text-gray-900 fs-6">
                                    Simulasi Tampilan Frontend & Page Builder
                                </span>
                            </div>
                            <span className="badge badge-light-primary fw-bold fs-8">
                                Live Component Preview
                            </span>
                        </div>
                        {renderFrontendMockup(activeTokens)}
                    </div>

                    {/* Tokens Grid */}
                    <div className="d-flex align-items-center gap-2 mb-4 pb-2 border-bottom">
                        <i className="ki-outline ki-shapes text-primary fs-4"></i>
                        <span className="fw-bold text-gray-900 fs-6">Daftar Token Branding Aktif</span>
                    </div>

                    <div className="row g-6 mb-6">
                        {/* Primary Brand Color */}
                        <div className="col-12 col-sm-6 col-md-4">
                            <div className="p-4 border rounded-3 bg-light-subtle d-flex align-items-center gap-3">
                                <div
                                    className="w-40px h-40px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.primary }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-8 d-block fw-semibold">Primary Brand Color</span>
                                    <strong className="text-gray-900 fs-6 font-monospace d-block text-truncate">
                                        {activeTokens.primary}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        {/* Secondary Color */}
                        <div className="col-12 col-sm-6 col-md-4">
                            <div className="p-4 border rounded-3 bg-light-subtle d-flex align-items-center gap-3">
                                <div
                                    className="w-40px h-40px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.secondary }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-8 d-block fw-semibold">Secondary / Contrast</span>
                                    <strong className="text-gray-900 fs-6 font-monospace d-block text-truncate">
                                        {activeTokens.secondary}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        {/* Accent / CTA Color */}
                        <div className="col-12 col-sm-6 col-md-4">
                            <div className="p-4 border rounded-3 bg-light-subtle d-flex align-items-center gap-3">
                                <div
                                    className="w-40px h-40px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.accent }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-8 d-block fw-semibold">Accent / Tombol Donasi (CTA)</span>
                                    <strong className="text-gray-900 fs-6 font-monospace d-block text-truncate">
                                        {activeTokens.accent}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        {/* Body Background */}
                        <div className="col-12 col-sm-6 col-md-3">
                            <div className="p-3 border rounded-3 bg-white d-flex align-items-center gap-3">
                                <div
                                    className="w-30px h-30px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.bodyBg }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Body Background</span>
                                    <span className="text-gray-900 fs-7 font-monospace fw-bold">{activeTokens.bodyBg}</span>
                                </div>
                            </div>
                        </div>

                        {/* Card Background */}
                        <div className="col-12 col-sm-6 col-md-3">
                            <div className="p-3 border rounded-3 bg-white d-flex align-items-center gap-3">
                                <div
                                    className="w-30px h-30px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.cardBg }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Card / Surface</span>
                                    <span className="text-gray-900 fs-7 font-monospace fw-bold">{activeTokens.cardBg}</span>
                                </div>
                            </div>
                        </div>

                        {/* Navbar Background */}
                        <div className="col-12 col-sm-6 col-md-3">
                            <div className="p-3 border rounded-3 bg-white d-flex align-items-center gap-3">
                                <div
                                    className="w-30px h-30px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.navbarBg }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Navbar Header</span>
                                    <span className="text-gray-900 fs-7 font-monospace fw-bold">{activeTokens.navbarBg}</span>
                                </div>
                            </div>
                        </div>

                        {/* Footer Background */}
                        <div className="col-12 col-sm-6 col-md-3">
                            <div className="p-3 border rounded-3 bg-white d-flex align-items-center gap-3">
                                <div
                                    className="w-30px h-30px rounded shadow-xs border flex-shrink-0"
                                    style={{ backgroundColor: activeTokens.footerBg }}
                                ></div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Footer Background</span>
                                    <span className="text-gray-900 fs-7 font-monospace fw-bold">{activeTokens.footerBg}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Typography & Shape Overview */}
                    <div className="row g-6">
                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-muted fs-8 fw-semibold mb-1">Heading Font (Judul)</div>
                                <div className="text-gray-900 fw-bold fs-6 mb-1" style={{ fontFamily: activeTokens.fontHeading }}>
                                    {activeTokens.fontHeading}
                                </div>
                                <span className="text-muted fs-9">Digunakan pada banner, judul kampanye, dan heading</span>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-muted fs-8 fw-semibold mb-1">Body Font (Teks Isi)</div>
                                <div className="text-gray-900 fw-bold fs-6 mb-1" style={{ fontFamily: activeTokens.fontBody }}>
                                    {activeTokens.fontBody}
                                </div>
                                <span className="text-muted fs-9">Digunakan pada teks paragraf, deskripsi donasi, dan formulir</span>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-muted fs-8 fw-semibold mb-1">Border Radius Style</div>
                                <div className="d-flex align-items-center gap-2 mb-1">
                                    <div
                                        className="bg-primary text-white fs-9 px-3 py-1 fw-bold"
                                        style={{ borderRadius: activeTokens.radius }}
                                    >
                                        Tombol ({activeTokens.radius})
                                    </div>
                                    <span className="text-gray-900 fw-bold fs-7">{activeTokens.radius}</span>
                                </div>
                                <span className="text-muted fs-9">Kelengkungan sudut kartu program dan tombol CTA</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Token warna ini otomatis dapat dipanggil pada Page Builder dan CSS Variables (<code>--color-primary</code>, <code>--color-secondary</code>, <code>--color-accent</code>, dll).
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Brand Colors */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-color-swatch text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Kustomisasi Warna Corporate & Branding
                                        </h4>
                                        <span className="text-muted fs-8">
                                            Sesuaikan identitas warna lembaga dan lihat perubahan secara instan
                                        </span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5 max-h-600px overflow-auto">
                                    {/* 1-Click Corporate Presets */}
                                    <div className="mb-6 p-4 rounded-3 bg-light border border-dashed">
                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                            <span className="fw-bolder fs-7 text-gray-900 d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-magic text-primary fs-5"></i>
                                                Pilihan Cepat: Palet Tema Siap Pakai (1-Click Presets)
                                            </span>
                                            <span className="text-muted fs-9">Klik salah satu untuk mengisi otomatis</span>
                                        </div>

                                        <div className="row g-2">
                                            {CORPORATE_PRESETS.map((preset, idx) => (
                                                <div key={idx} className="col-12 col-sm-6 col-lg-auto flex-grow-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => applyPreset(preset)}
                                                        className="btn btn-sm btn-outline btn-outline-secondary bg-white w-100 text-start p-2 d-flex align-items-center justify-content-between gap-2"
                                                    >
                                                        <div>
                                                            <div className="fw-bold fs-8 text-gray-900">{preset.name}</div>
                                                            <div className="text-muted fs-9">{preset.badge}</div>
                                                        </div>
                                                        <div className="d-flex gap-1">
                                                            <span
                                                                className="rounded-circle d-inline-block border"
                                                                style={{ width: '12px', height: '12px', backgroundColor: preset.primary_color }}
                                                            ></span>
                                                            <span
                                                                className="rounded-circle d-inline-block border"
                                                                style={{ width: '12px', height: '12px', backgroundColor: preset.accent_color }}
                                                            ></span>
                                                            <span
                                                                className="rounded-circle d-inline-block border"
                                                                style={{ width: '12px', height: '12px', backgroundColor: preset.secondary_color }}
                                                            ></span>
                                                        </div>
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="row g-6">
                                        {/* Form Controls Column */}
                                        <div className="col-12 col-lg-6">
                                            {/* Section 1: Warna Brand Inti */}
                                            <div className="fw-bolder text-gray-900 fs-7 mb-3 d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-badge text-primary fs-5"></i>
                                                1. Palet Warna Utama (Core Branding)
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold fs-7 required">
                                                    Primary Brand Color
                                                </label>
                                                <div className="d-flex align-items-center gap-2">
                                                    <input
                                                        type="color"
                                                        className="form-control form-control-color w-45px h-40px p-1 flex-shrink-0"
                                                        value={colorForm.data.primary_color}
                                                        onChange={(e) => colorForm.setData('primary_color', e.target.value)}
                                                    />
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid fs-7 font-monospace"
                                                        value={colorForm.data.primary_color}
                                                        onChange={(e) => colorForm.setData('primary_color', e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <span className="text-muted fs-9 mt-1 d-block">
                                                    Warna identitas corporate utama (link aktif, progress bar donasi, ikon).
                                                </span>
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold fs-7 required">
                                                    Secondary Color (Dark Contrast)
                                                </label>
                                                <div className="d-flex align-items-center gap-2">
                                                    <input
                                                        type="color"
                                                        className="form-control form-control-color w-45px h-40px p-1 flex-shrink-0"
                                                        value={colorForm.data.secondary_color}
                                                        onChange={(e) => colorForm.setData('secondary_color', e.target.value)}
                                                    />
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid fs-7 font-monospace"
                                                        value={colorForm.data.secondary_color}
                                                        onChange={(e) => colorForm.setData('secondary_color', e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <span className="text-muted fs-9 mt-1 d-block">
                                                    Warna heading tebal, teks kontras gelap, dan aksen sekunder.
                                                </span>
                                            </div>

                                            <div className="mb-5">
                                                <label className="form-label fw-bold fs-7 required">
                                                    Accent / CTA Color (Tombol "Donasi Sekarang")
                                                </label>
                                                <div className="d-flex align-items-center gap-2">
                                                    <input
                                                        type="color"
                                                        className="form-control form-control-color w-45px h-40px p-1 flex-shrink-0"
                                                        value={colorForm.data.accent_color}
                                                        onChange={(e) => colorForm.setData('accent_color', e.target.value)}
                                                    />
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid fs-7 font-monospace"
                                                        value={colorForm.data.accent_color}
                                                        onChange={(e) => colorForm.setData('accent_color', e.target.value)}
                                                    />
                                                </div>
                                                <span className="text-muted fs-9 mt-1 d-block">
                                                    Warna tombol aksi donasi dan penanda status darurat / urgent.
                                                </span>
                                            </div>

                                            {/* Section 2: Area Halaman & Layout */}
                                            <div className="fw-bolder text-gray-900 fs-7 mb-3 d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-frame text-primary fs-5"></i>
                                                2. Area Latar Belakang (Surfaces)
                                            </div>

                                            <div className="row g-3 mb-4">
                                                <div className="col-6">
                                                    <label className="form-label fw-bold fs-8">Body Background</label>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <input
                                                            type="color"
                                                            className="form-control form-control-color w-35px h-35px p-1"
                                                            value={colorForm.data.body_bg_color}
                                                            onChange={(e) => colorForm.setData('body_bg_color', e.target.value)}
                                                        />
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-solid fs-8 font-monospace"
                                                            value={colorForm.data.body_bg_color}
                                                            onChange={(e) => colorForm.setData('body_bg_color', e.target.value)}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="col-6">
                                                    <label className="form-label fw-bold fs-8">Card / Surface</label>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <input
                                                            type="color"
                                                            className="form-control form-control-color w-35px h-35px p-1"
                                                            value={colorForm.data.card_bg_color}
                                                            onChange={(e) => colorForm.setData('card_bg_color', e.target.value)}
                                                        />
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-solid fs-8 font-monospace"
                                                            value={colorForm.data.card_bg_color}
                                                            onChange={(e) => colorForm.setData('card_bg_color', e.target.value)}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="col-6">
                                                    <label className="form-label fw-bold fs-8">Navbar Background</label>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <input
                                                            type="color"
                                                            className="form-control form-control-color w-35px h-35px p-1"
                                                            value={colorForm.data.navbar_bg_color}
                                                            onChange={(e) => colorForm.setData('navbar_bg_color', e.target.value)}
                                                        />
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-solid fs-8 font-monospace"
                                                            value={colorForm.data.navbar_bg_color}
                                                            onChange={(e) => colorForm.setData('navbar_bg_color', e.target.value)}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="col-6">
                                                    <label className="form-label fw-bold fs-8">Footer Background</label>
                                                    <div className="d-flex align-items-center gap-2">
                                                        <input
                                                            type="color"
                                                            className="form-control form-control-color w-35px h-35px p-1"
                                                            value={colorForm.data.footer_bg_color}
                                                            onChange={(e) => colorForm.setData('footer_bg_color', e.target.value)}
                                                        />
                                                        <input
                                                            type="text"
                                                            className="form-control form-control-solid fs-8 font-monospace"
                                                            value={colorForm.data.footer_bg_color}
                                                            onChange={(e) => colorForm.setData('footer_bg_color', e.target.value)}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Section 3: Tipografi & Sudut */}
                                            <div className="fw-bolder text-gray-900 fs-7 mb-3 d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-text-bold text-primary fs-5"></i>
                                                3. Tipografi & Bentuk Sudut
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold fs-8">Heading Font (Judul)</label>
                                                <select
                                                    className="form-select form-select-solid fs-7"
                                                    value={colorForm.data.heading_font}
                                                    onChange={(e) => colorForm.setData('heading_font', e.target.value)}
                                                >
                                                    {FONT_OPTIONS.map((f, i) => (
                                                        <option key={i} value={f.value}>{f.label}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold fs-8">Body Font (Teks Paragraf)</label>
                                                <select
                                                    className="form-select form-select-solid fs-7"
                                                    value={colorForm.data.font_family}
                                                    onChange={(e) => colorForm.setData('font_family', e.target.value)}
                                                >
                                                    {FONT_OPTIONS.map((f, i) => (
                                                        <option key={i} value={f.value}>{f.label}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="mb-3">
                                                <label className="form-label fw-bold fs-8">Border Radius Style</label>
                                                <select
                                                    className="form-select form-select-solid fs-7"
                                                    value={colorForm.data.border_radius}
                                                    onChange={(e) => colorForm.setData('border_radius', e.target.value)}
                                                >
                                                    {RADIUS_OPTIONS.map((r, i) => (
                                                        <option key={i} value={r.value}>{r.label}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        {/* Real-time Preview in Modal */}
                                        <div className="col-12 col-lg-6">
                                            <div className="sticky-top" style={{ top: '10px' }}>
                                                <div className="d-flex align-items-center justify-content-between mb-2">
                                                    <span className="fw-bolder fs-7 text-gray-900 d-flex align-items-center gap-2">
                                                        <i className="ki-outline ki-eye text-primary fs-5"></i>
                                                        Pratinjau Langsung (Real-time Preview)
                                                    </span>
                                                    <span className="badge badge-light-success fs-9">Live Dynamic</span>
                                                </div>
                                                {renderFrontendMockup({
                                                    primary: colorForm.data.primary_color,
                                                    secondary: colorForm.data.secondary_color,
                                                    accent: colorForm.data.accent_color,
                                                    bodyBg: colorForm.data.body_bg_color,
                                                    cardBg: colorForm.data.card_bg_color,
                                                    navbarBg: colorForm.data.navbar_bg_color,
                                                    footerBg: colorForm.data.footer_bg_color,
                                                    fontBody: colorForm.data.font_family,
                                                    fontHeading: colorForm.data.heading_font,
                                                    radius: colorForm.data.border_radius,
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={colorForm.processing}>
                                        {colorForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan Branding'}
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
