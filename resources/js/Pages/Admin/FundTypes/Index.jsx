import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function FundTypesIndex({ fundTypes = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('fund-types.view') || userPermissions.includes('fund-types.read');
    const canCreate = isSuperAdmin || userPermissions.includes('fund-types.create');
    const canEdit = isSuperAdmin || userPermissions.includes('fund-types.edit') || userPermissions.includes('fund-types.update');
    const canDelete = isSuperAdmin || userPermissions.includes('fund-types.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || fundTypes.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id: '',
        name: '',
        description: '',
        active: true,
    });

    // Toastr notification handler for flash messages
    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) {
                window.toastr.success(flash.success);
            }
            if (flash?.error) {
                window.toastr.error(flash.error);
            }
        }
    }, [flash]);

    // Auto Search with 350ms Debounce
    useEffect(() => {
        if (searchTerm !== (filters.search || '')) {
            setIsLoading(true);
        }
        const timer = setTimeout(() => {
            if (searchTerm !== (filters.search || '')) {
                router.post(
                    '/dns-admin/fund-types/search',
                    { search: searchTerm, per_page: perPage, page: 1 },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        onFinish: () => setIsLoading(false),
                    }
                );
            } else {
                setIsLoading(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    const handlePerPageChange = (e) => {
        const newPerPage = parseInt(e.target.value, 10);
        setPerPage(newPerPage);
        setIsLoading(true);
        router.post(
            '/dns-admin/fund-types/search',
            { search: searchTerm, per_page: newPerPage, page: 1 },
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsLoading(false),
            }
        );
    };

    const handlePageClick = (e, linkUrl) => {
        e.preventDefault();
        if (!linkUrl) return;

        let pageNum = 1;
        try {
            const urlObj = new URL(linkUrl, window.location.origin);
            pageNum = urlObj.searchParams.get('page') || 1;
        } catch (err) {
            pageNum = 1;
        }

        setIsLoading(true);
        router.post(
            '/dns-admin/fund-types/search',
            {
                search: searchTerm,
                per_page: perPage,
                page: pageNum,
            },
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsLoading(false),
            }
        );
    };

    const handleNameChange = (e) => {
        setData('name', e.target.value);
    };

    const openCreateModal = () => {
        setEditingItem(null);
        reset();
        clearErrors();
        setData({
            id: '',
            name: '',
            description: '',
            active: true,
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        clearErrors();
        setData({
            id: item.id,
            name: item.name,
            description: item.description || '',
            active: Boolean(item.active),
        });
        setShowModal(true);
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    const handleFormErrors = (errs) => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (errs && typeof errs === 'object') {
                const firstMsg = errs.id || errs.name || Object.values(errs)[0];
                if (firstMsg) {
                    window.toastr.error(firstMsg);
                    return;
                }
            }
            window.toastr.error('Gagal menyimpan jenis dana. Silakan periksa kembali inputan Anda.');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            put(`/dns-admin/fund-types/${editingItem.id}`, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
                onError: handleFormErrors,
            });
        } else {
            post('/dns-admin/fund-types', {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
                onError: handleFormErrors,
            });
        }
    };

    const promptDeleteItem = (item) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Jenis Dana Ini?',
                text: `Apakah Anda yakin ingin menghapus jenis dana "${item.name}" (ID: ${item.id})?`,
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
                    performDelete(item);
                }
            });
        } else {
            setItemToDelete(item);
        }
    };

    const performDelete = (item) => {
        router.delete(`/dns-admin/fund-types/${item.id}`, {
            onSuccess: () => {
                setItemToDelete(null);
            },
            onError: () => {
                setItemToDelete(null);
            },
        });
    };

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Jenis Dana
        </button>
    ) : null;

    const itemsList = fundTypes.data || [];

    return (
        <AdminLayout
            title="Kelola Master Jenis Dana"
            breadcrumbs={[{ label: 'System' }, { label: 'Jenis Dana' }]}
            actions={actions}
        >
            <Head title="Kelola Jenis Dana - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search Header */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {fundTypes.total || 0} Jenis Dana
                        </span>
                    </div>
                    <div className="position-relative">
                        {isLoading ? (
                            <span className="spinner-border spinner-border-sm text-primary position-absolute top-50 translate-middle-y ms-4" role="status"></span>
                        ) : (
                            <i className="ki-outline ki-magnifier fs-4 text-gray-500 position-absolute top-50 translate-middle-y ms-4"></i>
                        )}
                        <input
                            type="text"
                            className="form-control form-control-solid form-control-sm ps-11 pe-4 w-250px rounded-pill bg-light border-0 text-gray-700 fw-semibold"
                            placeholder="Cari Jenis Dana..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table Layout */}
                <div className="card-body p-0 position-relative">
                    {isLoading && (
                        <div
                            className="position-absolute top-0 bottom-0 start-0 end-0 bg-white bg-opacity-75 d-flex align-items-center justify-content-center"
                            style={{ zIndex: 10, minHeight: '150px' }}
                        >
                            <div className="d-flex align-items-center gap-3 bg-body shadow-sm px-5 py-3 rounded-pill border border-gray-200">
                                <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                <span className="text-gray-800 fw-bold fs-7">Memuat jenis dana...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-150px">ID JENIS DANA</th>
                                    <th className="min-w-200px">NAMA JENIS DANA</th>
                                    <th className="min-w-250px">DESKRIPSI</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (fundTypes.from || 1) + index;
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* ID Badge */}
                                                <td>
                                                    <span className="badge badge-light-primary text-primary fw-bold font-monospace fs-8 px-2 py-1">
                                                        {item.id}
                                                    </span>
                                                </td>

                                                {/* Name */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="symbol symbol-35px symbol-circle bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center">
                                                            <i className="ki-outline ki-wallet fs-4 text-primary"></i>
                                                        </div>
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-bold fs-6 text-gray-900">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Description */}
                                                <td>
                                                    <span className="text-gray-700 fs-7">
                                                        {item.description || '-'}
                                                    </span>
                                                </td>

                                                {/* Status Pill */}
                                                <td>
                                                    {item.active ? (
                                                        <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            Aktif
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            Non-Aktif
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Actions */}
                                                <td className="pe-6 text-end">
                                                    <div className="d-flex align-items-center justify-content-end gap-1">
                                                        <button
                                                            onClick={() => openDetailModal(item)}
                                                            className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                                            title="Detail Jenis Dana"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Jenis Dana"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Jenis Dana"
                                                            >
                                                                <i className="ki-outline ki-trash fs-5 text-danger"></i>
                                                            </button>
                                                        )}
                                                        {!canEdit && !canDelete && (
                                                            <span className="text-muted fs-8 fstyle-italic me-2">Tanpa Akses Action</span>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center py-8 text-muted fs-6">
                                            Belum ada data jenis dana. Klik tombol <strong>Tambah Jenis Dana</strong> untuk membuat jenis dana baru.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer Bar */}
                <div className="card-footer bg-light-subtle py-3 px-6 d-flex align-items-center justify-content-between flex-wrap gap-3 border-top">
                    <div className="d-flex align-items-center gap-3">
                        <select
                            className="form-select form-select-solid form-select-sm w-75px rounded-3 border-gray-300 fs-7 fw-bold"
                            value={perPage}
                            onChange={handlePerPageChange}
                        >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span className="text-gray-600 fs-7 fw-semibold">
                            Showing {fundTypes.from || 0} to {fundTypes.to || 0} of {fundTypes.total || 0} records
                        </span>
                    </div>

                    {fundTypes.links && fundTypes.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {fundTypes.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === fundTypes.links.length - 1;

                                return (
                                    <li key={key} className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}>
                                        <button
                                            type="button"
                                            onClick={(e) => handlePageClick(e, link.url)}
                                            disabled={!link.url}
                                            className={`page-link rounded-circle border-0 fs-7 d-flex align-items-center justify-content-center ${link.active ? 'bg-primary text-white fw-bold' : 'text-gray-700 hover-bg-light'
                                                }`}
                                        >
                                            {isPrevious ? (
                                                <i className="ki-outline ki-left fs-6"></i>
                                            ) : isNext ? (
                                                <i className="ki-outline ki-right fs-6"></i>
                                            ) : (
                                                <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            {/* Detail Modal */}
            {showDetailModal && selectedDetail && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-wallet fs-2 text-primary me-2"></i>
                                    Detail Jenis Dana: {selectedDetail.name}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                <div className="table-responsive rounded-3 border border-gray-200 mb-4">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <tbody>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted w-150px">ID Jenis Dana</td>
                                                <td className="pe-4 font-monospace fw-bold text-primary">{selectedDetail.id}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Nama Jenis Dana</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.name}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Deskripsi</td>
                                                <td className="pe-4 text-gray-800">{selectedDetail.description || 'Tidak ada deskripsi.'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Status</td>
                                                <td className="pe-4">
                                                    {selectedDetail.active ? (
                                                        <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            Aktif
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            Non-Aktif
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="modal-footer justify-content-end">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setShowDetailModal(false)}>
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal Fallback */}
            {itemToDelete && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content rounded-4 border-0 text-center p-6">
                            <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger mx-auto mb-4 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-trash fs-1 text-danger"></i>
                            </div>
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Jenis Dana Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus jenis dana <strong>{itemToDelete.name}</strong> (ID: {itemToDelete.id})?
                            </p>
                            <div className="d-flex justify-content-center gap-3">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setItemToDelete(null)}>
                                    Batal
                                </button>
                                <button type="button" className="btn btn-danger rounded-pill px-5 fw-bold" onClick={() => performDelete(itemToDelete)}>
                                    Ya, Hapus!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingItem ? 'Edit Jenis Dana' : 'Tambah Jenis Dana Baru'}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {/* Info Card */}
                                    <div className="card border border-primary-subtle bg-light-primary rounded-3 p-4 mb-5">
                                        <div className="d-flex align-items-center">
                                            <i className="ki-outline ki-wallet text-primary fs-2 me-3"></i>
                                            <div>
                                                <h6 className="fw-bold text-primary mb-1">Master Jenis Dana</h6>
                                                <p className="fs-8 text-gray-700 mb-0">
                                                    Jenis dana digunakan sebagai pengelompokan penerimaan keuangan (misal: Zakat, Infaq, Sedekah, Qurban). ID akan dibuat secara otomatis dalam huruf kapital.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Nama Jenis Dana</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid rounded-3 ${errors.name || errors.id ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Zakat, Infaq, Sedekah"
                                            value={data.name}
                                            onChange={handleNameChange}
                                            required
                                        />
                                        {data.name && !editingItem && (
                                            <div className="form-text fs-8 text-muted mt-1">
                                                Generated ID: <span className="font-monospace fw-bold text-primary">{data.name.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '_').toUpperCase()}</span>
                                            </div>
                                        )}
                                        {errors.name && <div className="invalid-feedback d-block mt-1">{errors.name}</div>}
                                        {errors.id && <div className="invalid-feedback d-block mt-1">{errors.id}</div>}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Deskripsi</label>
                                        <textarea
                                            className={`form-control form-control-solid rounded-3 ${errors.description ? 'is-invalid' : ''}`}
                                            rows="3"
                                            placeholder="Penjelasan singkat mengenai peruntukan jenis dana ini..."
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                        ></textarea>
                                        {errors.description && <div className="invalid-feedback">{errors.description}</div>}
                                    </div>

                                    <div className="d-flex align-items-center justify-content-between mb-4 p-4 bg-light rounded-3 border border-gray-200">
                                        <div className="d-flex flex-column">
                                            <label className="form-check-label fw-bold text-gray-800 mb-1 cursor-pointer" htmlFor="fund_type_active_toggle">
                                                Status Aktif
                                            </label>
                                            <span className="fs-8 text-muted">
                                                {data.active ? 'Jenis dana aktif dan dapat digunakan pada sistem' : 'Jenis dana non-aktif'}
                                            </span>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid form-check-success me-0">
                                            <input
                                                className="form-check-input h-25px w-45px cursor-pointer"
                                                type="checkbox"
                                                id="fund_type_active_toggle"
                                                checked={Boolean(data.active)}
                                                onChange={(e) => setData('active', e.target.checked)}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer border-0 pt-0 pb-6 px-6">
                                    <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary rounded-pill px-5 fw-bold" disabled={processing}>
                                        {processing ? (
                                            <span>
                                                Menyimpan... <span className="spinner-border spinner-border-sm ms-2"></span>
                                            </span>
                                        ) : editingItem ? (
                                            'Simpan Perubahan'
                                        ) : (
                                            'Tambah Jenis Dana'
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
