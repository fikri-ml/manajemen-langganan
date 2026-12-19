import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function GtmTab({
    gtmSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);

    const gtmForm = useForm({
        gtm_active: Boolean(gtmSettings.gtm_active),
        gtm_id: gtmSettings.gtm_id || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        gtmForm.put('/dns-admin/web-settings/gtm', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Pengaturan Google Tag Manager berhasil disimpan.');
            },
        });
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-30px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-price-tag text-white fs-4"></i>
                        </div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                            GTM Configuration Settings
                        </h3>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit GTM Settings</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-8">
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Status GTM</div>
                                <div className="fw-medium fs-6">
                                    {gtmSettings.gtm_active ? (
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
                        </div>

                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">GTM Container ID</div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace">
                                    {gtmSettings.gtm_id || '-'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>Konfigurasi Google Tag Manager Container ID untuk analytics dan tracking tag.</span>
                    </div>
                </div>
            </div>

            {/* Modal Edit GTM */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <h4 className="modal-title fw-bold text-gray-900 fs-5 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-price-tag text-primary fs-3"></i>
                                    Edit Google Tag Manager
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
                                            <span className="fw-bolder fs-6 text-gray-900">Aktifkan GTM</span>
                                            <span className="text-muted fs-7">
                                                Sisipkan script container GTM ke layout website
                                            </span>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px"
                                                type="checkbox"
                                                id="gtm_active_toggle"
                                                checked={Boolean(gtmForm.data.gtm_active)}
                                                onChange={(e) => gtmForm.setData('gtm_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* GTM ID */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">GTM Container ID</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: GTM-XXXXXXX"
                                            value={gtmForm.data.gtm_id}
                                            onChange={(e) => gtmForm.setData('gtm_id', e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-4" disabled={gtmForm.processing}>
                                        {gtmForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
