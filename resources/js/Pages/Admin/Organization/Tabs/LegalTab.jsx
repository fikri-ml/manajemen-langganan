import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function LegalTab({
    organizationSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);

    const form = useForm({
        org_kemenkumham_number: organizationSettings.org_kemenkumham_number || 'AHU-0012345.AH.01.04.Tahun 2020',
        org_pub_license_number: organizationSettings.org_pub_license_number || 'PSE-004512.01/DJAI.PSE/2025',
        org_deed_number: organizationSettings.org_deed_number || 'AHU-0012345.AH.01.04.Tahun 2020',
        org_deed_date: organizationSettings.org_deed_date || '2020-08-17',
        org_npwp: organizationSettings.org_npwp || '01.234.567.8-901.000',
        org_nib: organizationSettings.org_nib || '1234567890123',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        form.put('/dns-admin/settings/legal', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Legalitas & Perizinan Perusahaan berhasil disimpan.');
            },
        });
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-shield-tick text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Legalitas & Perizinan Resmi
                            </h3>
                            <span className="text-muted fs-8">
                                Landasan hukum pengesahan Kemenkumham, izin usaha / PSE Kominfo, akta, dan NPWP perusahaan
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Legalitas</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Legal Notice */}
                    <div className="alert alert-light-primary d-flex align-items-center p-4 mb-6 rounded-3 border border-primary border-opacity-25">
                        <i className="ki-outline ki-shield-search fs-2x text-primary me-3"></i>
                        <div>
                            <span className="fw-bold text-gray-900 fs-7 d-block">
                                Transparansi & Kepatuhan Hukum (Compliance)
                            </span>
                            <span className="text-gray-700 fs-8">
                                Nomor perizinan ini otomatis ditampilkan pada footer e-Invoice langganan klien serta diperlukan untuk aktivasi akun Payment Gateway resmi platform.
                            </span>
                        </div>
                    </div>

                    {/* Legal Data Grid */}
                    <div className="row g-6">
                        {/* SK Kemenkumham */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-verify text-success fs-7 me-1"></i>
                                    SK Pengesahan Kemenkumham RI
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 font-monospace mb-1">
                                    {organizationSettings.org_kemenkumham_number || '-'}
                                </div>
                                <span className="text-muted fs-9">Surat Keputusan Menteri Hukum dan Hak Asasi Manusia RI</span>
                            </div>
                        </div>

                        {/* Izin PSE / Usaha */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-badge text-primary fs-7 me-1"></i>
                                    Nomor Izin Usaha / PSE Kominfo
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 font-monospace mb-1">
                                    {organizationSettings.org_pub_license_number || '-'}
                                </div>
                                <span className="text-muted fs-9">Izin resmi Pengumpulan Uang dan Barang</span>
                            </div>
                        </div>

                        {/* Akta Notaris */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-document text-dark fs-7 me-1"></i>
                                    Nomor Akta Notaris Pendirian
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 mb-1">
                                    {organizationSettings.org_deed_number || '-'}
                                </div>
                                <span className="text-muted fs-9">Akta Notaris pendirian perusahaan</span>
                            </div>
                        </div>

                        {/* Tanggal Akta */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-calendar text-dark fs-7 me-1"></i>
                                    Tanggal Penetapan Akta
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 mb-1">
                                    {organizationSettings.org_deed_date || '-'}
                                </div>
                                <span className="text-muted fs-9">Tanggal resmi akta notaris</span>
                            </div>
                        </div>

                        {/* NPWP Perusahaan */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-credit-cart text-info fs-7 me-1"></i>
                                    NPWP Perusahaan / Badan
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 font-monospace mb-1">
                                    {organizationSettings.org_npwp || '-'}
                                </div>
                                <span className="text-muted fs-9">Nomor Pokok Wajib Pajak badan resmi</span>
                            </div>
                        </div>

                        {/* NIB OSS */}
                        <div className="col-12 col-md-6">
                            <div className="p-4 border rounded-3 bg-light">
                                <div className="text-gray-600 fw-semibold fs-8 mb-1">
                                    <i className="ki-outline ki-abstract-26 text-warning fs-7 me-1"></i>
                                    Nomor Induk Berusaha (NIB OSS)
                                </div>
                                <div className="text-gray-900 fw-bold fs-6 font-monospace mb-1">
                                    {organizationSettings.org_nib || '-'}
                                </div>
                                <span className="text-muted fs-9">Nomor pendaftaran perusahaan dari OSS</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Pastikan data legalitas selalu diperbarui saat terjadi perpanjangan izin usaha / PSE atau perubahan akta notaris.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Legalitas */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-shield-tick text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Legalitas & Perizinan
                                        </h4>
                                        <span className="text-muted fs-8">Perbarui data Kemenkumham, Izin PSE, dan NPWP perusahaan</span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5 max-h-600px overflow-auto">
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-7">
                                            <label className="form-label fw-bold fs-7">
                                                Nomor SK Pengesahan Kemenkumham RI
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder="AHU-0012345.AH.01.04.Tahun 2020"
                                                value={form.data.org_kemenkumham_number}
                                                onChange={(e) => form.setData('org_kemenkumham_number', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-md-5">
                                            <label className="form-label fw-bold fs-7">
                                                Nomor Izin Usaha / PSE Kominfo
                                            </label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder="PSE-004512.01/DJAI.PSE/2025"
                                                value={form.data.org_pub_license_number}
                                                onChange={(e) => form.setData('org_pub_license_number', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-7">
                                            <label className="form-label fw-bold fs-7">Nomor Akta Notaris Pendirian</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Contoh: No. 12 Notaris H. Budi, SH"
                                                value={form.data.org_deed_number}
                                                onChange={(e) => form.setData('org_deed_number', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-md-5">
                                            <label className="form-label fw-bold fs-7">Tanggal Penetapan Akta</label>
                                            <input
                                                type="date"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_deed_date}
                                                onChange={(e) => form.setData('org_deed_date', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="row g-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">NPWP Perusahaan</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder="01.234.567.8-901.000"
                                                value={form.data.org_npwp}
                                                onChange={(e) => form.setData('org_npwp', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Nomor Induk Berusaha (NIB OSS)</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                placeholder="1234567890123"
                                                value={form.data.org_nib}
                                                onChange={(e) => form.setData('org_nib', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={form.processing}>
                                        {form.processing ? 'Menyimpan...' : 'Simpan Legalitas'}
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
