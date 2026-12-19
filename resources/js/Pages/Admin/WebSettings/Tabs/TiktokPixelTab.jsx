import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function TiktokPixelTab({
    tiktokSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);
    const [showToken, setShowToken] = useState(false);

    const tiktokForm = useForm({
        tiktok_active: Boolean(tiktokSettings.tiktok_active),
        tiktok_pixel_id: tiktokSettings.tiktok_pixel_id || '',
        tiktok_access_token: '',
        tiktok_test_code: tiktokSettings.tiktok_test_code || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        tiktokForm.put('/dns-admin/web-settings/tiktok', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                tiktokForm.setData('tiktok_access_token', '');
                window.toastr?.success('Pengaturan TikTok Pixel & Events API berhasil disimpan.');
            },
        });
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div
                            className="symbol symbol-35px rounded d-flex align-items-center justify-content-center text-white"
                            style={{ backgroundColor: '#000000' }}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.68 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.33-6.32V8.6a8.28 8.28 0 0 0 4.84 1.55V6.71a4.87 4.87 0 0 1-.93-.02z"/>
                            </svg>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                TikTok Pixel & Events API
                            </h3>
                            <span className="text-muted fs-8">
                                Integrasi tracking iklan TikTok Ads Manager (Web Pixel & Server-Side Events API)
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit TikTok Settings</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-8">
                        {/* Left Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Status TikTok Pixel</div>
                                <div className="fw-medium fs-6">
                                    {tiktokSettings.tiktok_active ? (
                                        <span className="badge badge-light-success fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-success h-6px w-6px"></span>
                                            Aktif
                                        </span>
                                    ) : (
                                        <span className="badge badge-light-danger fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-danger h-6px w-6px"></span>
                                            Tidak Aktif
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">TikTok Pixel ID</div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace">
                                    {tiktokSettings.tiktok_pixel_id ? (
                                        <span className="badge badge-light-dark font-monospace fs-7 px-3 py-1">
                                            {tiktokSettings.tiktok_pixel_id}
                                        </span>
                                    ) : (
                                        '-'
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">
                                    TikTok Events API Access Token
                                </div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {tiktokSettings.has_saved_token ? (
                                        <span className="badge badge-light-success fw-semibold">
                                            <i className="ki-outline ki-shield-tick text-success fs-7 me-1"></i>
                                            Tersimpan Terenkripsi
                                        </span>
                                    ) : (
                                        <span className="text-muted fs-7">Belum Dikonfigurasi</span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">
                                    TikTok Test Event Code (Debugging)
                                </div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace">
                                    {tiktokSettings.tiktok_test_code ? (
                                        <span className="badge badge-light-info fw-bold px-3 py-1 font-monospace">
                                            {tiktokSettings.tiktok_test_code}
                                        </span>
                                    ) : (
                                        <span className="text-muted fs-7">Tidak Ada (Produksi)</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Mendukung pelacakan konversi iklan TikTok di browser serta TikTok Events API (server-to-server) untuk mengukur performa kampanye donasi secara akurat.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit TikTok Pixel */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div
                                        className="symbol symbol-35px rounded d-flex align-items-center justify-content-center text-white"
                                        style={{ backgroundColor: '#000000' }}
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.68 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.33-6.32V8.6a8.28 8.28 0 0 0 4.84 1.55V6.71a4.87 4.87 0 0 1-.93-.02z"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bold text-gray-900 fs-5 mb-0">
                                            Edit Pengaturan TikTok Pixel & Events API
                                        </h4>
                                        <span className="text-muted fs-8">Atur tracking konversi iklan TikTok Ads</span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* Status Switch */}
                                    <div className="d-flex align-items-center justify-content-between p-4 rounded bg-light mb-5 border border-dashed">
                                        <div className="d-flex flex-column">
                                            <span className="fw-bolder fs-6 text-gray-900">Aktifkan TikTok Tracking</span>
                                            <span className="text-muted fs-7">
                                                Sisipkan tracking script TikTok Pixel dan aktifkan TikTok Events API
                                            </span>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px"
                                                type="checkbox"
                                                id="tiktok_active_toggle"
                                                checked={Boolean(tiktokForm.data.tiktok_active)}
                                                onChange={(e) => tiktokForm.setData('tiktok_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* Pixel ID */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">TikTok Pixel ID</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: C8A1BC2D3EF4G5HI"
                                            value={tiktokForm.data.tiktok_pixel_id}
                                            onChange={(e) => tiktokForm.setData('tiktok_pixel_id', e.target.value)}
                                        />
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Ditemukan di TikTok Ads Manager &gt; Assets &gt; Events &gt; Web Events.
                                        </span>
                                    </div>

                                    {/* Access Token */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">
                                            TikTok Events API Access Token {tiktokSettings.has_saved_token && '(Biarkan kosong jika tidak diubah)'}
                                        </label>
                                        <div className="input-group input-group-solid">
                                            <input
                                                type={showToken ? 'text' : 'password'}
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder={tiktokSettings.has_saved_token ? '••••••••••••••••••••••••••••••••••••••••' : 'Masukkan Access Token Events API'}
                                                value={tiktokForm.data.tiktok_access_token}
                                                onChange={(e) => tiktokForm.setData('tiktok_access_token', e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-secondary px-3"
                                                onClick={() => setShowToken(!showToken)}
                                            >
                                                <i className={`ki-outline ${showToken ? 'ki-eye-slash' : 'ki-eye'} fs-5`}></i>
                                            </button>
                                        </div>
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Generate token dari TikTok Events Manager &gt; Web Events &gt; Settings &gt; Events API &gt; Generate Access Token. Disimpan dengan enkripsi aman di database.
                                        </span>
                                    </div>

                                    {/* Test Event Code */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">
                                            TikTok Test Event Code (Opsional / Debugging)
                                        </label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: TEST12345 (kosongkan saat produksi)"
                                            value={tiktokForm.data.tiktok_test_code}
                                            onChange={(e) => tiktokForm.setData('tiktok_test_code', e.target.value)}
                                        />
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Didapatkan dari tab 'Test Events' di TikTok Events Manager untuk menguji pengiriman data event server. Kosongkan kode ini saat live produksi.
                                        </span>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={tiktokForm.processing}>
                                        {tiktokForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
