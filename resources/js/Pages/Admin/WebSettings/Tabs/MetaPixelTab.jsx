import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function MetaPixelTab({
    metaSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);
    const [showToken, setShowToken] = useState(false);

    const metaForm = useForm({
        meta_active: Boolean(metaSettings.meta_active),
        meta_pixel_id: metaSettings.meta_pixel_id || '',
        meta_access_token: '',
        meta_test_code: metaSettings.meta_test_code || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        metaForm.put('/dns-admin/web-settings/meta', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                metaForm.setData('meta_access_token', '');
                window.toastr?.success('Pengaturan Meta Pixel & Conversions API berhasil disimpan.');
            },
        });
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-30px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-facebook text-white fs-4"></i>
                        </div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                            Meta Pixel & Conversions API (CAPI)
                        </h3>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Meta Settings</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-8">
                        {/* Left Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Status Meta Pixel</div>
                                <div className="fw-medium fs-6">
                                    {metaSettings.meta_active ? (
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
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Meta Pixel ID</div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace">
                                    {metaSettings.meta_pixel_id || '-'}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Meta Access Token (Conversions API)</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {metaSettings.has_saved_token ? (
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
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Meta Test Event Code</div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace">
                                    {metaSettings.meta_test_code ? (
                                        <span className="badge badge-light-info fw-bold px-3 py-1 font-monospace">
                                            {metaSettings.meta_test_code}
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
                            Mendukung tracking Pixel di browser serta Conversions API (server-side tracking) untuk mengukur performa kampanye iklan Facebook/Instagram secara akurat.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Meta Pixel */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <h4 className="modal-title fw-bold text-gray-900 fs-5 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-facebook text-primary fs-3"></i>
                                    Edit Pengaturan Meta Pixel & Conversions API
                                </h4>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* Status Switch */}
                                    <div className="d-flex align-items-center justify-content-between p-4 rounded bg-light mb-5 border border-dashed">
                                        <div className="d-flex flex-column">
                                            <span className="fw-bolder fs-6 text-gray-900">Aktifkan Meta Tracking</span>
                                            <span className="text-muted fs-7">
                                                Sisipkan tracking script Meta Pixel dan aktifkan Conversions API
                                            </span>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px"
                                                type="checkbox"
                                                id="meta_active_toggle"
                                                checked={Boolean(metaForm.data.meta_active)}
                                                onChange={(e) => metaForm.setData('meta_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* Pixel ID */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Meta Pixel ID</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: 123456789012345"
                                            value={metaForm.data.meta_pixel_id}
                                            onChange={(e) => metaForm.setData('meta_pixel_id', e.target.value)}
                                        />
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Pixel ID dapat ditemukan di menu Pengaturan Data Source pada Meta Events Manager.
                                        </span>
                                    </div>

                                    {/* Access Token */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">
                                            Meta Access Token (Conversions API) {metaSettings.has_saved_token && '(Biarkan kosong jika tidak diubah)'}
                                        </label>
                                        <div className="input-group input-group-solid">
                                            <input
                                                type={showToken ? 'text' : 'password'}
                                                className="form-control form-control-solid fs-7"
                                                placeholder={metaSettings.has_saved_token ? '••••••••••••••••••••••••••••••••••••••••' : 'Masukkan Access Token dari Events Manager'}
                                                value={metaForm.data.meta_access_token}
                                                onChange={(e) => metaForm.setData('meta_access_token', e.target.value)}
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
                                            Generate token dari Meta Events Manager &gt; Settings &gt; Conversions API &gt; Generate access token. Disimpan dengan enkripsi aman di database.
                                        </span>
                                    </div>

                                    {/* Test Event Code */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Meta Test Event Code (Opsional / Debugging)</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: TEST12345 (kosongkan saat produksi)"
                                            value={metaForm.data.meta_test_code}
                                            onChange={(e) => metaForm.setData('meta_test_code', e.target.value)}
                                        />
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Didapatkan dari tab 'Test Events' di Meta Events Manager untuk memverifikasi event server sebelum live. Kosongkan kode ini saat website sudah berjalan normal di produksi.
                                        </span>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={metaForm.processing}>
                                        {metaForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
