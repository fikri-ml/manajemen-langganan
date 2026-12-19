import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { compressImageClientSide } from '@/Utils/general';

export default function BanksTab({
    banks = [],
    canCreate = false,
    canEdit = false,
    canDelete = false,
}) {
    const [editingBank, setEditingBank] = useState(null);
    const [showBankModal, setShowBankModal] = useState(false);
    const [bankLogoPreview, setBankLogoPreview] = useState(null);

    const bankForm = useForm({
        id: '',
        name: '',
        logo: null,
        is_active: true,
    });

    const handleBankLogoFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedFile = await compressImageClientSide(file, 400, 0.90);
                bankForm.setData('logo', compressedFile);
                setBankLogoPreview(URL.createObjectURL(compressedFile));
            } catch (err) {
                bankForm.setData('logo', file);
                setBankLogoPreview(URL.createObjectURL(file));
            }
        }
    };

    const openCreateBankModal = () => {
        setEditingBank(null);
        bankForm.clearErrors();
        bankForm.reset();
        setBankLogoPreview(null);
        setShowBankModal(true);
    };

    const openEditBankModal = (bank) => {
        setEditingBank(bank);
        bankForm.clearErrors();
        if (bank.logo) {
            setBankLogoPreview(bank.logo.startsWith('/') ? bank.logo : '/storage/' + bank.logo);
        } else {
            setBankLogoPreview(null);
        }
        bankForm.setData({
            id: bank.id || '',
            name: bank.name || '',
            logo: null,
            is_active: Boolean(bank.is_active),
        });
        setShowBankModal(true);
    };

    const handleBankSubmit = (e) => {
        e.preventDefault();
        bankForm.clearErrors();

        const inputId = (bankForm.data.id || '').trim().toUpperCase();

        if (!editingBank && banks.some((b) => b.id.toUpperCase() === inputId)) {
            bankForm.setError('id', `Kode Bank "${inputId}" sudah terdaftar! Harap gunakan Kode Bank lain.`);
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.error(`Kode Bank "${inputId}" sudah terdaftar di database Master Bank!`);
            }
            return;
        }

        if (editingBank) {
            bankForm.post(`/dns-admin/payments/banks/${editingBank.id}`, {
                _method: 'put',
                onSuccess: () => {
                    setShowBankModal(false);
                    bankForm.reset();
                },
                onError: (errors) => {
                    if (errors?.id && typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error(errors.id);
                    }
                },
            });
        } else {
            bankForm.post('/dns-admin/payments/banks', {
                onSuccess: () => {
                    setShowBankModal(false);
                    bankForm.reset();
                },
                onError: (errors) => {
                    if (errors?.id && typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error(errors.id);
                    }
                },
            });
        }
    };

    const promptDeleteBank = (bank) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Master Bank?',
                text: `Apakah Anda yakin ingin menghapus master bank "${bank.name}" (${bank.id})?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus!',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'btn btn-danger font-weight-bold px-6',
                    cancelButton: 'btn btn-light font-weight-bold px-6',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/dns-admin/payments/banks/${bank.id}`);
                }
            });
        } else {
            if (confirm(`Hapus master bank "${bank.name}"?`)) {
                router.delete(`/dns-admin/payments/banks/${bank.id}`);
            }
        }
    };

    return (
        <div className="card border border-gray-200 shadow-none rounded-3">
            <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div className="card-title m-0 d-flex align-items-center gap-3">
                    <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                        <i className="ki-outline ki-bank text-white fs-3"></i>
                    </div>
                    <div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">Data Master Bank & E-Wallet</h3>
                        <span className="text-muted fs-8">Kelola logo bank pusat sekali untuk digunakan oleh seluruh metode pembayaran tanpa mengunggah ulang.</span>
                    </div>
                </div>
                {canCreate && (
                    <button
                        type="button"
                        className="btn btn-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        onClick={openCreateBankModal}
                    >
                        <i className="ki-outline ki-plus fs-5"></i>
                        <span>Tambah Master Bank</span>
                    </button>
                )}
            </div>
            <div className="card-body p-0">
                <div className="table-responsive">
                    <table className="table align-middle fs-7 gy-4 mb-0">
                        <thead>
                            <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                <th className="ps-6 min-w-200px">BANK / E-WALLET</th>
                                <th className="min-w-120px">KODE BANK</th>
                                <th className="min-w-160px">METODE TERHUBUNG</th>
                                <th className="min-w-100px">STATUS</th>
                                <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {banks.length > 0 ? (
                                banks.map((b) => (
                                    <tr key={b.id} className="border-bottom border-dashed border-gray-200 hover-bg-light">
                                        <td className="ps-6">
                                            <div className="d-flex align-items-center">
                                                <div className="symbol symbol-45px border border-gray-200 bg-light rounded-3 me-3 d-flex align-items-center justify-content-center overflow-hidden">
                                                    {b.logo ? (
                                                        <img src={b.logo.startsWith('/') ? b.logo : '/storage/' + b.logo} alt={b.name} className="w-100 h-100 object-fit-cover" />
                                                    ) : (
                                                        <i className="ki-outline ki-bank fs-2 text-primary"></i>
                                                    )}
                                                </div>
                                                <div className="d-flex flex-column">
                                                    <span className="fw-bold text-gray-900 fs-6">{b.name}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="badge badge-light-primary font-monospace fw-bold fs-7">{b.id}</span>
                                        </td>
                                        <td>
                                            <span className="badge badge-light-info fw-bold fs-8">{b.payment_methods_count || 0} Kanal Pembayaran</span>
                                        </td>
                                        <td>
                                            {b.is_active ? (
                                                <span className="badge badge-light-success text-success fw-bold fs-8">Aktif</span>
                                            ) : (
                                                <span className="badge badge-light-secondary text-gray-600 fw-bold fs-8">Non-aktif</span>
                                            )}
                                        </td>
                                        <td className="pe-6 text-end">
                                            <div className="d-flex align-items-center justify-content-end gap-1">
                                                {canEdit && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditBankModal(b)}
                                                        className="btn btn-icon btn-sm btn-active-light-info rounded-2"
                                                        title="Edit Logo Bank"
                                                    >
                                                        <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        onClick={() => promptDeleteBank(b)}
                                                        className="btn btn-icon btn-sm btn-active-light-danger rounded-2"
                                                        title="Hapus Bank"
                                                    >
                                                        <i className="ki-outline ki-trash fs-5 text-danger"></i>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="text-center py-6 text-muted fs-7">
                                        Belum ada Data Master Bank.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL CREATE/EDIT MASTER BANK */}
            {showBankModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingBank ? 'Edit Master Bank' : 'Tambah Master Bank Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle cursor-pointer" onClick={() => setShowBankModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            <form onSubmit={handleBankSubmit}>
                                <div className="modal-body px-6 py-5">
                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800 required">Nama Bank / E-Wallet</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid ${bankForm.errors.name ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Bank Central Asia (BCA)"
                                            value={bankForm.data.name}
                                            onChange={(e) => bankForm.setData('name', e.target.value)}
                                            required
                                        />
                                        {bankForm.errors.name && <div className="invalid-feedback fw-bold d-block mt-1">{bankForm.errors.name}</div>}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800 required">Kode Unik Bank</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid font-monospace text-uppercase ${bankForm.errors.id ? 'is-invalid' : ''}`}
                                            placeholder="BCA"
                                            value={bankForm.data.id}
                                            onChange={(e) => bankForm.setData('id', e.target.value.toUpperCase())}
                                            required
                                            disabled={Boolean(editingBank)}
                                        />
                                        {bankForm.errors.id && (
                                            <div className="invalid-feedback fw-bold d-block mt-1">
                                                <i className="ki-outline ki-information-2 me-1"></i>
                                                {bankForm.errors.id}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Logo Bank (PNG/SVG/WebP)</label>
                                        <div className="d-flex align-items-center gap-4">
                                            <div className="symbol symbol-60px border border-gray-200 bg-light rounded-3 d-flex align-items-center justify-content-center overflow-hidden">
                                                {bankLogoPreview ? (
                                                    <img src={bankLogoPreview} alt="Preview Logo" className="w-100 h-100 object-fit-cover" />
                                                ) : (
                                                    <i className="ki-outline ki-bank fs-1 text-muted"></i>
                                                )}
                                            </div>
                                            <div className="d-flex flex-column gap-2 flex-grow-1">
                                                <input
                                                    type="file"
                                                    className="form-control form-control-solid fs-7"
                                                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                                    onChange={handleBankLogoFileChange}
                                                />
                                                <span className="text-muted fs-8">Otomatis dikompresi ke WebP (Maks 400px). Logo ini akan dipakai oleh semua kanal bank terkait.</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-check form-switch form-check-custom form-check-solid form-check-success pt-3 border-top">
                                        <input
                                            className="form-check-input h-25px w-45px cursor-pointer"
                                            type="checkbox"
                                            id="bank_active_toggle"
                                            checked={Boolean(bankForm.data.is_active)}
                                            onChange={(e) => bankForm.setData('is_active', e.target.checked)}
                                        />
                                        <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="bank_active_toggle">
                                            Aktifkan Master Bank Ini
                                        </label>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-end border-top py-3 px-6">
                                    <button type="button" className="btn btn-light btn-sm fw-bold px-4 py-2 me-2" onClick={() => setShowBankModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-4 py-2" disabled={bankForm.processing}>
                                        {bankForm.processing ? 'Memproses...' : 'Simpan Master Bank'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
