import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function FundCategoriesIndex({
    fundCategories = {},
    fundTypes = [],
    filters = {}
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('fund-categories.view') || userPermissions.includes('fund-categories.read');
    const canCreate = isSuperAdmin || userPermissions.includes('fund-categories.create');
    const canEdit = isSuperAdmin || userPermissions.includes('fund-categories.edit') || userPermissions.includes('fund-categories.update');
    const canDelete = isSuperAdmin || userPermissions.includes('fund-categories.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || fundCategories.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id: '',
        fund_type_id: '',
        name: '',
        description: '',
        calculation_method: '',
        rate: '',
        nisab_method: '',
        is_active: true,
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
                    '/dns-admin/fund-categories/search',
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
            '/dns-admin/fund-categories/search',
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
            '/dns-admin/fund-categories/search',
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

    const handleFormErrors = (errs) => {
        if (errs.id || errs.name) {
            const msg = errs.id || errs.name;
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.error(msg);
            }
        }
    };

    const handleNameChange = (e) => {
        const val = e.target.value;
        const autoId = val
            .toUpperCase()
            .replace(/[^A-Z0-9_]/g, '_')
            .replace(/_+/g, '_');
        setData((prevData) => ({
            ...prevData,
            name: val,
            id: editingItem ? prevData.id : autoId,
        }));
    };

    const openCreateModal = () => {
        setEditingItem(null);
        reset();
        clearErrors();
        setData({
            id: '',
            fund_type_id: fundTypes.length > 0 ? fundTypes[0].id : '',
            name: '',
            description: '',
            calculation_method: '',
            rate: '',
            nisab_method: '',
            is_active: true,
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        clearErrors();
        setData({
            id: item.id,
            fund_type_id: item.fund_type_id || '',
            name: item.name || '',
            description: item.description || '',
            calculation_method: item.calculation_method || '',
            rate: item.rate !== null && item.rate !== undefined ? item.rate : '',
            nisab_method: item.nisab_method || '',
            is_active: Boolean(item.is_active),
        });
        setShowModal(true);
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            put(`/dns-admin/fund-categories/${editingItem.id}`, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
                onError: handleFormErrors,
            });
        } else {
            post('/dns-admin/fund-categories', {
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
                title: 'Hapus Kategori Dana Ini?',
                text: `Apakah Anda yakin ingin menghapus kategori dana "${item.name}" (ID: ${item.id})?`,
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
        router.delete(`/dns-admin/fund-categories/${item.id}`, {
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
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Kategori Dana
        </button>
    ) : null;

    const itemsList = fundCategories.data || [];

    return (
        <AdminLayout
            title="Kelola Master Kategori Dana"
            breadcrumbs={[{ label: 'System' }, { label: 'Kategori Dana' }]}
            actions={actions}
        >
            <Head title="Kelola Kategori Dana - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search Header */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {fundCategories.total || 0} Kategori Dana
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
                            placeholder="Cari Kategori Dana..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat kategori dana...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-140px">JENIS DANA</th>
                                    <th className="min-w-150px">ID KATEGORI DANA</th>
                                    <th className="min-w-200px">NAMA KATEGORI</th>
                                    <th className="min-w-140px">METODE PERHITUNGAN</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (fundCategories.from || 1) + index;
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Fund Type Badge */}
                                                <td>
                                                    <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1">
                                                        <i className="ki-outline ki-wallet fs-8 me-1 text-primary"></i>
                                                        {item.fund_type?.name || '-'}
                                                    </span>
                                                </td>

                                                {/* ID Badge */}
                                                <td>
                                                    <span className="badge badge-light-info text-info fw-bold font-monospace fs-8 px-2 py-1">
                                                        {item.id}
                                                    </span>
                                                </td>

                                                {/* Name */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="symbol symbol-35px symbol-circle bg-light-success text-success me-3 d-flex align-items-center justify-content-center">
                                                            <i className="ki-outline ki-folder fs-4 text-success"></i>
                                                        </div>
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-bold fs-6 text-gray-900">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Calculation Method & Rate */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-semibold text-gray-800 fs-8">
                                                            {item.calculation_method || '-'}
                                                        </span>
                                                        {item.rate !== null && item.rate !== undefined && item.rate !== '' && (
                                                            <span className="text-muted fs-8">
                                                                Rate: <strong>{item.rate}%</strong>
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Status Pill */}
                                                <td>
                                                    {item.is_active ? (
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
                                                            title="Detail Kategori Dana"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Kategori Dana"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Kategori Dana"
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
                                        <td colSpan="7" className="text-center py-8 text-muted fs-6">
                                            Belum ada data kategori dana. Klik tombol <strong>Tambah Kategori Dana</strong> untuk membuat kategori dana baru.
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
                            Showing {fundCategories.from || 0} to {fundCategories.to || 0} of {fundCategories.total || 0} records
                        </span>
                    </div>

                    {fundCategories.links && fundCategories.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {fundCategories.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === fundCategories.links.length - 1;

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
                                    <i className="ki-outline ki-folder fs-2 text-success me-2"></i>
                                    Detail Kategori Dana: {selectedDetail.name}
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
                                                <td className="ps-4 fw-bold text-muted w-150px">ID Kategori Dana</td>
                                                <td className="pe-4 font-monospace fw-bold text-gray-800">{selectedDetail.id}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Jenis Dana</td>
                                                <td className="pe-4">
                                                    <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1">
                                                        {selectedDetail.fund_type?.name || '-'}
                                                    </span>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Nama Kategori</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.name}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Metode Kalkulasi</td>
                                                <td className="pe-4 font-monospace text-gray-800">{selectedDetail.calculation_method || '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Rate / Tarif (%)</td>
                                                <td className="pe-4 fw-semibold text-gray-900">{selectedDetail.rate !== null && selectedDetail.rate !== undefined ? `${selectedDetail.rate}%` : '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Metode Nisab</td>
                                                <td className="pe-4 font-monospace text-gray-800">{selectedDetail.nisab_method || '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Deskripsi</td>
                                                <td className="pe-4 text-gray-800">{selectedDetail.description || 'Tidak ada deskripsi.'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Status</td>
                                                <td className="pe-4">
                                                    {selectedDetail.is_active ? (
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
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Kategori Dana Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus kategori dana <strong>{itemToDelete.name}</strong> (ID: {itemToDelete.id})?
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
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingItem ? 'Edit Kategori Dana' : 'Tambah Kategori Dana Baru'}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {/* Info Card */}
                                    <div className="card border border-success-subtle bg-light-success rounded-3 p-4 mb-5">
                                        <div className="d-flex align-items-center">
                                            <i className="ki-outline ki-folder text-success fs-2 me-3"></i>
                                            <div>
                                                <h6 className="fw-bold text-success mb-1">Master Kategori Dana</h6>
                                                <p className="fs-8 text-gray-700 mb-0">
                                                    Kategori dana merupakan sub-klasifikasi spesifik dari Jenis Dana (misal: Zakat Maal, Infaq Umum, Qurban Kambing).
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Jenis Dana (Fund Type)</label>
                                        <select
                                            className={`form-select form-select-solid rounded-3 ${errors.fund_type_id ? 'is-invalid' : ''}`}
                                            value={data.fund_type_id}
                                            onChange={(e) => setData('fund_type_id', e.target.value)}
                                            required
                                        >
                                            <option value="">-- Pilih Jenis Dana --</option>
                                            {fundTypes.map((ft) => (
                                                <option key={ft.id} value={ft.id}>
                                                    {ft.name}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.fund_type_id && <div className="invalid-feedback">{errors.fund_type_id}</div>}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Nama Kategori Dana</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid rounded-3 ${errors.name || errors.id ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Zakat Maal, Infaq Umum, Qurban Kambing"
                                            value={data.name}
                                            onChange={handleNameChange}
                                            required
                                        />
                                        {data.name && (
                                            <div className="fs-8 text-muted mt-1">
                                                ID Dihasilkan: <span className="badge badge-light-primary text-primary font-monospace fw-bold">{data.name.toUpperCase().replace(/[^A-Z0-9]/g, '_').replace(/_+/g, '_')}</span>
                                            </div>
                                        )}
                                        {errors.name && <div className="invalid-feedback d-block">{errors.name}</div>}
                                        {errors.id && <div className="invalid-feedback d-block">{errors.id}</div>}
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Metode Perhitungan</label>
                                            <select
                                                className={`form-select form-select-solid rounded-3 ${errors.calculation_method ? 'is-invalid' : ''}`}
                                                value={data.calculation_method}
                                                onChange={(e) => setData('calculation_method', e.target.value)}
                                            >
                                                <option value="">-- Pilih Metode --</option>
                                                <option value="percentage">Persentase (Percentage)</option>
                                                <option value="fixed">Nominal Tetap (Fixed)</option>
                                                <option value="manual">Manual / Bebas</option>
                                            </select>
                                            {errors.calculation_method && <div className="invalid-feedback">{errors.calculation_method}</div>}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Rate / Persentase (%)</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                className={`form-control form-control-solid rounded-3 ${errors.rate ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: 2.5"
                                                value={data.rate}
                                                onChange={(e) => setData('rate', e.target.value)}
                                            />
                                            {errors.rate && <div className="invalid-feedback">{errors.rate}</div>}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Metode Nisab</label>
                                            <select
                                                className={`form-select form-select-solid rounded-3 ${errors.nisab_method ? 'is-invalid' : ''}`}
                                                value={data.nisab_method}
                                                onChange={(e) => setData('nisab_method', e.target.value)}
                                            >
                                                <option value="">-- Pilih Nisab --</option>
                                                <option value="gold_85g">Emas 85 Gram</option>
                                                <option value="silver_595g">Perak 595 Gram</option>
                                                <option value="crop_5wasaq">Pertanian 5 Wasaq</option>
                                                <option value="none">Tanpa Nisab</option>
                                            </select>
                                            {errors.nisab_method && <div className="invalid-feedback">{errors.nisab_method}</div>}
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Deskripsi</label>
                                        <textarea
                                            className={`form-control form-control-solid rounded-3 ${errors.description ? 'is-invalid' : ''}`}
                                            rows="3"
                                            placeholder="Penjelasan singkat mengenai peruntukan atau syarat kategori dana ini..."
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                        ></textarea>
                                        {errors.description && <div className="invalid-feedback">{errors.description}</div>}
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800 d-block mb-2">Status Kategori Dana</label>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-25px w-45px me-3 cursor-pointer"
                                                type="checkbox"
                                                id="is_active_category_toggle"
                                                checked={data.is_active}
                                                onChange={(e) => setData('is_active', e.target.checked)}
                                            />
                                            <label className="form-check-label fw-bold text-gray-800 cursor-pointer" htmlFor="is_active_category_toggle">
                                                {data.is_active ? (
                                                    <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">Aktif</span>
                                                ) : (
                                                    <span className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill">Non-Aktif</span>
                                                )}
                                            </label>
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
                                            'Tambah Kategori Dana'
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
