import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';

export default function CategoriesTab({
    categories = [],
    canCreate = false,
    canEdit = false,
    canDelete = false,
}) {
    const [editingCategory, setEditingCategory] = useState(null);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const categoryForm = useForm({
        id: '',
        name: '',
        description: '',
        sort_order: 0,
        is_active: true,
    });

    const openCreateCategoryModal = () => {
        setEditingCategory(null);
        categoryForm.clearErrors();
        categoryForm.setData({
            id: '',
            name: '',
            description: '',
            sort_order: categories.length + 1,
            is_active: true,
        });
        setShowCategoryModal(true);
    };

    const openEditCategoryModal = (category) => {
        setEditingCategory(category);
        categoryForm.clearErrors();
        categoryForm.setData({
            id: category.id || '',
            name: category.name || '',
            description: category.description || '',
            sort_order: category.sort_order ?? 0,
            is_active: Boolean(category.is_active),
        });
        setShowCategoryModal(true);
    };

    const handleCategorySubmit = (e) => {
        e.preventDefault();
        categoryForm.clearErrors();

        const inputId = (categoryForm.data.id || '').trim().toUpperCase();

        if (!editingCategory && categories.some((c) => c.id.toUpperCase() === inputId)) {
            categoryForm.setError('id', `Kode Kategori "${inputId}" sudah terdaftar! Harap gunakan kode/ID lain.`);
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.error(`Kode Kategori "${inputId}" sudah terdaftar di database!`);
            }
            return;
        }

        if (editingCategory) {
            categoryForm.put(`/dns-admin/payments/categories/${editingCategory.id}`, {
                onSuccess: () => {
                    setShowCategoryModal(false);
                    categoryForm.reset();
                },
                onError: (errors) => {
                    if (errors?.id && typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error(errors.id);
                    }
                },
            });
        } else {
            categoryForm.post('/dns-admin/payments/categories', {
                onSuccess: () => {
                    setShowCategoryModal(false);
                    categoryForm.reset();
                },
                onError: (errors) => {
                    if (errors?.id && typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error(errors.id);
                    }
                },
            });
        }
    };

    const promptDeleteCategory = (category) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Kategori Pembayaran?',
                text: `Apakah Anda yakin ingin menghapus kategori "${category.name}"?`,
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
                    router.delete(`/dns-admin/payments/categories/${category.id}`);
                }
            });
        } else {
            if (confirm(`Hapus kategori "${category.name}"?`)) {
                router.delete(`/dns-admin/payments/categories/${category.id}`);
            }
        }
    };

    return (
        <div className="card border border-gray-200 shadow-none rounded-3">
            <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                <div className="card-title m-0 d-flex align-items-center gap-3">
                    <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                        <i className="ki-outline ki-category text-white fs-3"></i>
                    </div>
                    <div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">Kategori Pembayaran</h3>
                        <span className="text-muted fs-8">Kelola kategori kanal pembayaran (Virtual Account, E-Wallet, Transfer, Cash)</span>
                    </div>
                </div>
                {canCreate && (
                    <button
                        type="button"
                        className="btn btn-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        onClick={openCreateCategoryModal}
                    >
                        <i className="ki-outline ki-plus fs-5"></i>
                        <span>Tambah Kategori</span>
                    </button>
                )}
            </div>

            <div className="card-body p-0">
                <div className="table-responsive">
                    <table className="table align-middle fs-7 gy-4 mb-0">
                        <thead>
                            <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                <th className="ps-6 min-w-200px">NAMA KATEGORI</th>
                                <th className="min-w-150px">KODE UNIK</th>
                                <th className="min-w-250px">DESKRIPSI</th>
                                <th className="min-w-120px text-center">TOTAL METODE</th>
                                <th className="min-w-100px text-center">URUTAN</th>
                                <th className="min-w-100px text-center">STATUS</th>
                                <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.length > 0 ? (
                                categories.map((category) => {
                                    const catMethods = category.payment_methods || [];
                                    return (
                                        <tr key={category.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                            <td className="ps-6">
                                                <div className="d-flex align-items-center gap-3">
                                                    <div className="symbol symbol-35px symbol-circle bg-light-primary text-primary d-flex align-items-center justify-content-center">
                                                        <i className="ki-outline ki-wallet fs-4 text-primary"></i>
                                                    </div>
                                                    <span className="fw-bolder text-gray-900 fs-6">{category.name}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="badge badge-light-primary font-monospace fw-bold fs-8 text-uppercase">{category.id}</span>
                                            </td>
                                            <td className="text-muted fs-7">
                                                {category.description || '-'}
                                            </td>
                                            <td className="text-center">
                                                <span className="badge badge-light-info fw-bold fs-8">{catMethods.length} Metode</span>
                                            </td>
                                            <td className="text-center fw-bold text-gray-700">
                                                {category.sort_order ?? 0}
                                            </td>
                                            <td className="text-center">
                                                <span className={`badge fw-bold fs-8 ${category.is_active ? 'badge-light-success text-success' : 'badge-light-danger text-danger'}`}>
                                                    {category.is_active ? 'Aktif' : 'Non-Aktif'}
                                                </span>
                                            </td>
                                            <td className="pe-6 text-end">
                                                <div className="d-flex align-items-center justify-content-end gap-2">
                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-icon btn-sm btn-light-warning rounded-2"
                                                            onClick={() => openEditCategoryModal(category)}
                                                            title="Edit Kategori"
                                                        >
                                                            <i className="ki-outline ki-pencil fs-5 text-warning"></i>
                                                        </button>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-icon btn-sm btn-light-danger rounded-2"
                                                            onClick={() => promptDeleteCategory(category)}
                                                            title="Hapus Kategori"
                                                        >
                                                            <i className="ki-outline ki-trash fs-5 text-danger"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan="7" className="text-center py-6 text-muted fs-7">
                                        Belum ada data kategori pembayaran.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL CREATE/EDIT PAYMENT CATEGORY */}
            {showCategoryModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingCategory ? 'Edit Kategori Pembayaran' : 'Tambah Kategori Pembayaran Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle cursor-pointer" onClick={() => setShowCategoryModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            <form onSubmit={handleCategorySubmit}>
                                <div className="modal-body px-6 py-5">
                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800 required">Nama Kategori</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid ${categoryForm.errors.name ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Virtual Account, Transfer Bank, Dompet Digital"
                                            value={categoryForm.data.name}
                                            onChange={(e) => categoryForm.setData('name', e.target.value)}
                                            required
                                        />
                                        {categoryForm.errors.name && <div className="invalid-feedback fw-bold d-block mt-1">{categoryForm.errors.name}</div>}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800 required">Kode Unik / ID Kategori</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid font-monospace text-uppercase ${categoryForm.errors.id ? 'is-invalid' : ''}`}
                                            placeholder="VIRTUAL_ACCOUNT"
                                            value={categoryForm.data.id}
                                            onChange={(e) => categoryForm.setData('id', e.target.value.toUpperCase())}
                                            required
                                            disabled={Boolean(editingCategory)}
                                        />
                                        {categoryForm.errors.id && (
                                            <div className="invalid-feedback fw-bold d-block mt-1">
                                                <i className="ki-outline ki-information-2 me-1"></i>
                                                {categoryForm.errors.id}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Deskripsi Kategori</label>
                                        <textarea
                                            className="form-control form-control-solid"
                                            rows="2"
                                            placeholder="Penjelasan singkat kategori transaksi pembayaran..."
                                            value={categoryForm.data.description}
                                            onChange={(e) => categoryForm.setData('description', e.target.value)}
                                        ></textarea>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Urutan Tampilan</label>
                                            <input
                                                type="number"
                                                className="form-control form-control-solid"
                                                value={categoryForm.data.sort_order}
                                                onChange={(e) => categoryForm.setData('sort_order', parseInt(e.target.value) || 0)}
                                            />
                                        </div>
                                    </div>

                                    <div className="form-check form-switch form-check-custom form-check-solid form-check-success pt-3 border-top">
                                        <input
                                            className="form-check-input h-25px w-45px cursor-pointer"
                                            type="checkbox"
                                            id="category_active_toggle"
                                            checked={Boolean(categoryForm.data.is_active)}
                                            onChange={(e) => categoryForm.setData('is_active', e.target.checked)}
                                        />
                                        <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="category_active_toggle">
                                            Aktifkan Kategori Ini
                                        </label>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-end border-top py-3 px-6">
                                    <button type="button" className="btn btn-light btn-sm fw-bold px-4 py-2 me-2" onClick={() => setShowCategoryModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-4 py-2" disabled={categoryForm.processing}>
                                        {categoryForm.processing ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                                Menyimpan...
                                            </>
                                        ) : (
                                            'Simpan Kategori'
                                        )}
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
