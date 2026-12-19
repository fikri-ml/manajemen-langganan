import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function ContentCategoriesIndex({
    contentCategories = {},
    contentTypes = [],
    filters = {}
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('content-categories.view') || userPermissions.includes('content-categories.read');
    const canCreate = isSuperAdmin || userPermissions.includes('content-categories.create');
    const canEdit = isSuperAdmin || userPermissions.includes('content-categories.edit') || userPermissions.includes('content-categories.update');
    const canDelete = isSuperAdmin || userPermissions.includes('content-categories.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedType, setSelectedType] = useState(filters.type || '');
    const [perPage, setPerPage] = useState(filters.per_page || contentCategories.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [iconPreview, setIconPreview] = useState(null);

    // Tipe Modul Manager Modal state
    const [showTypeManagerModal, setShowTypeManagerModal] = useState(false);
    const [editingType, setEditingType] = useState(null);
    const [showTypeForm, setShowTypeForm] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id: '',
        name: '',
        slug: '',
        type: contentTypes.length > 0 ? contentTypes[0].code : 'campaign',
        description: '',
        icon: null,
        order: 0,
        is_active: true,
    });

    // Form state for Content Type CRUD
    const typeForm = useForm({
        id: '',
        name: '',
        code: '',
        description: '',
        icon: '',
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
        if (searchTerm !== (filters.search || '') || selectedType !== (filters.type || '')) {
            setIsLoading(true);
        }
        const timer = setTimeout(() => {
            if (searchTerm !== (filters.search || '') || selectedType !== (filters.type || '')) {
                router.post(
                    '/dns-admin/content-categories/search',
                    { search: searchTerm, type: selectedType, per_page: perPage, page: 1 },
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
    }, [searchTerm, selectedType]);

    const handlePerPageChange = (e) => {
        const newPerPage = parseInt(e.target.value, 10);
        setPerPage(newPerPage);
        setIsLoading(true);
        router.post(
            '/dns-admin/content-categories/search',
            { search: searchTerm, type: selectedType, per_page: newPerPage, page: 1 },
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
            '/dns-admin/content-categories/search',
            {
                search: searchTerm,
                type: selectedType,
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

    const slugify = (text) => {
        return text
            .toString()
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\w\-]+/g, '')
            .replace(/\-\-+/g, '-');
    };

    const handleNameChange = (e) => {
        const val = e.target.value;
        setData('name', val);
        if (!editingItem) {
            setData('slug', slugify(val));
        }
    };

    const compressImageClientSide = (file, maxWidth = 800, quality = 0.85) => {
        return new Promise((resolve) => {
            if (!file.type || !file.type.startsWith('image/')) {
                return resolve(file);
            }
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }

                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    canvas.toBlob(
                        (blob) => {
                            if (blob) {
                                const compressedFile = new File(
                                    [blob],
                                    file.name.replace(/\.[^/.]+$/, '') + '.webp',
                                    {
                                        type: 'image/webp',
                                        lastModified: Date.now(),
                                    }
                                );
                                resolve(compressedFile);
                            } else {
                                resolve(file);
                            }
                        },
                        'image/webp',
                        quality
                    );
                };
                img.onerror = () => resolve(file);
            };
            reader.onerror = () => resolve(file);
        });
    };

    const handleIconFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedFile = await compressImageClientSide(file, 600, 0.85);
                setData('icon', compressedFile);
                setIconPreview(URL.createObjectURL(compressedFile));
            } catch (err) {
                setData('icon', file);
                setIconPreview(URL.createObjectURL(file));
            }
        }
    };

    const clearIcon = () => {
        setData('icon', null);
        setIconPreview(null);
    };

    const openCreateModal = () => {
        setEditingItem(null);
        reset();
        clearErrors();
        setIconPreview(null);
        setData({
            id: '',
            name: '',
            slug: '',
            type: contentTypes.length > 0 ? contentTypes[0].code : 'campaign',
            description: '',
            icon: null,
            order: 0,
            is_active: true,
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        clearErrors();
        setData({
            id: item.id,
            name: item.name || '',
            slug: item.slug || '',
            type: item.type || 'general',
            description: item.description || '',
            icon: item.icon || null,
            order: item.order ?? 0,
            is_active: Boolean(item.is_active),
        });

        if (item.icon) {
            if (item.icon.startsWith('ki-')) {
                setIconPreview(null);
            } else {
                const imgUrl = item.icon.startsWith('/') ? item.icon : '/storage/' + item.icon;
                setIconPreview(imgUrl);
            }
        } else {
            setIconPreview(null);
        }

        setShowModal(true);
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            router.post(`/dns-admin/content-categories/${editingItem.id}`, {
                _method: 'put',
                ...data,
            }, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        } else {
            post('/dns-admin/content-categories', {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        }
    };

    const promptDeleteItem = (item) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Kategori Konten Ini?',
                text: `Apakah Anda yakin ingin menghapus kategori konten "${item.name}" (${item.slug})?`,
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
        router.delete(`/dns-admin/content-categories/${item.id}`, {
            onSuccess: () => {
                setItemToDelete(null);
            },
            onError: () => {
                setItemToDelete(null);
            },
        });
    };

    // --- Content Type Manager Handlers ---
    const openCreateTypeForm = () => {
        setEditingType(null);
        typeForm.reset();
        typeForm.clearErrors();
        typeForm.setData({
            id: '',
            name: '',
            code: '',
            description: '',
            icon: '',
            is_active: true,
        });
        setShowTypeForm(true);
    };

    const openEditTypeForm = (typeObj) => {
        setEditingType(typeObj);
        typeForm.clearErrors();
        typeForm.setData({
            id: typeObj.id,
            name: typeObj.name,
            code: typeObj.code,
            description: typeObj.description || '',
            icon: typeObj.icon || '',
            is_active: Boolean(typeObj.is_active),
        });
        setShowTypeForm(true);
    };

    const handleTypeSubmit = (e) => {
        e.preventDefault();
        if (editingType) {
            typeForm.put(`/dns-admin/content-types/${editingType.id}`, {
                onSuccess: () => {
                    setShowTypeForm(false);
                    typeForm.reset();
                },
            });
        } else {
            typeForm.post('/dns-admin/content-types', {
                onSuccess: () => {
                    setShowTypeForm(false);
                    typeForm.reset();
                },
            });
        }
    };

    const promptDeleteType = (typeObj) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Tipe Modul Ini?',
                text: `Apakah Anda yakin ingin menghapus tipe modul "${typeObj.name}" (${typeObj.code})?`,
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
                    router.delete(`/dns-admin/content-types/${typeObj.id}`);
                }
            });
        }
    };

    const getTypeBadge = (typeCode) => {
        const found = contentTypes.find((ct) => ct.code === typeCode);
        if (found) {
            return (
                <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1">
                    <i className={found.icon || 'ki-outline ki-tag fs-8 me-1'}></i> {found.name}
                </span>
            );
        }

        switch (typeCode) {
            case 'campaign':
                return <span className="badge badge-light-danger text-danger fw-bold fs-8 px-2 py-1"><i className="ki-outline ki-heart fs-8 me-1 text-danger"></i> Campaign</span>;
            case 'article':
                return <span className="badge badge-light-info text-info fw-bold fs-8 px-2 py-1"><i className="ki-outline ki-news fs-8 me-1 text-info"></i> Artikel / News</span>;
            case 'event':
                return <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1"><i className="ki-outline ki-calendar fs-8 me-1 text-primary"></i> Agenda Event</span>;
            case 'qurban':
                return <span className="badge badge-light-warning text-warning fw-bold fs-8 px-2 py-1"><i className="ki-outline ki-tag fs-8 me-1 text-warning"></i> Qurban</span>;
            default:
                return <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-2 py-1"><i className="ki-outline ki-element-11 fs-8 me-1 text-gray-600"></i> {typeCode}</span>;
        }
    };

    const renderCategoryIcon = (iconStr, nameStr) => {
        if (!iconStr) {
            return (
                <div className="symbol symbol-35px symbol-circle bg-light-info text-info me-3 d-flex align-items-center justify-content-center">
                    <i className="ki-outline ki-category fs-4 text-info"></i>
                </div>
            );
        }

        if (iconStr.startsWith('ki-')) {
            return (
                <div className="symbol symbol-35px symbol-circle bg-light-info text-info me-3 d-flex align-items-center justify-content-center">
                    <i className={`${iconStr} fs-4`}></i>
                </div>
            );
        }

        const imgSrc = iconStr.startsWith('blob:') || iconStr.startsWith('data:')
            ? iconStr
            : (iconStr.startsWith('/') ? iconStr : '/storage/' + iconStr);

        return (
            <div className="symbol symbol-35px symbol-circle me-3 overflow-hidden border border-gray-300">
                <img src={imgSrc} alt={nameStr} style={{ width: '35px', height: '35px', objectFit: 'cover' }} />
            </div>
        );
    };

    const actions = (
        <div className="d-flex align-items-center gap-2">
            {(isSuperAdmin || canEdit) && (
                <button
                    className="btn btn-sm btn-light-info fw-bold me-2"
                    onClick={() => setShowTypeManagerModal(true)}
                >
                    <i className="ki-outline ki-setting-2 me-1"></i> Kelola Tipe Modul
                </button>
            )}
            {canCreate && (
                <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
                    <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Kategori Konten
                </button>
            )}
        </div>
    );

    const itemsList = contentCategories.data || [];

    return (
        <AdminLayout
            title="Kelola Kategori Konten"
            breadcrumbs={[{ label: 'Konten & CMS' }, { label: 'Kategori Konten' }]}
            actions={actions}
        >
            <Head title="Kelola Kategori Konten - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search & Filter Header */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {contentCategories.total || 0} Kategori Konten
                        </span>

                        {/* Filter by Type Dynamic */}
                        <select
                            className="form-select form-select-solid form-select-sm rounded-pill border-0 bg-light text-gray-700 fw-bold w-200px"
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value)}
                        >
                            <option value="">-- Semua Tipe Modul --</option>
                            {contentTypes.map((ct) => (
                                <option key={ct.id} value={ct.code}>
                                    {ct.name} ({ct.code})
                                </option>
                            ))}
                        </select>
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
                            placeholder="Cari Kategori Konten..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat kategori konten...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-150px">TIPE / MODUL</th>
                                    <th className="min-w-200px">NAMA KATEGORI</th>
                                    <th className="min-w-160px">SLUG</th>
                                    <th className="min-w-220px">DESKRIPSI</th>
                                    <th className="min-w-80px">URUTAN</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (contentCategories.from || 1) + index;
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Type Badge */}
                                                <td>
                                                    {getTypeBadge(item.type)}
                                                </td>

                                                {/* Name & Icon */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        {renderCategoryIcon(item.icon, item.name)}
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-bold fs-6 text-gray-900">
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Slug Badge */}
                                                <td>
                                                    <span className="badge badge-light-secondary text-gray-800 font-monospace fs-8 px-2 py-1">
                                                        {item.slug}
                                                    </span>
                                                </td>

                                                {/* Description */}
                                                <td>
                                                    <span className="text-gray-700 fs-7">
                                                        {item.description || '-'}
                                                    </span>
                                                </td>

                                                {/* Order */}
                                                <td>
                                                    <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1">
                                                        #{item.order}
                                                    </span>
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
                                                            title="Detail Kategori Konten"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Kategori Konten"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Kategori Konten"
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
                                        <td colSpan="8" className="text-center py-8 text-muted fs-6">
                                            Belum ada data kategori konten. Klik tombol <strong>Tambah Kategori Konten</strong> untuk membuat kategori konten baru.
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
                            Showing {contentCategories.from || 0} to {contentCategories.to || 0} of {contentCategories.total || 0} records
                        </span>
                    </div>

                    {contentCategories.links && contentCategories.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {contentCategories.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === contentCategories.links.length - 1;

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

            {/* --- Manage Content Types Modal --- */}
            {showTypeManagerModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-setting-2 fs-2 text-info me-2"></i>
                                    Kelola Tipe / Peruntukan Modul
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => { setShowTypeManagerModal(false); setShowTypeForm(false); }}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                {/* Header action to toggle form */}
                                <div className="d-flex align-items-center justify-content-between mb-4">
                                    <span className="text-muted fs-7">
                                        Daftar tipe modul yang dapat digunakan sebagai pengelompokan kategori konten.
                                    </span>
                                    {!showTypeForm && (
                                        <button className="btn btn-sm btn-light-primary fw-bold" onClick={openCreateTypeForm}>
                                            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Tipe Baru
                                        </button>
                                    )}
                                </div>

                                {/* Form Inline / Toggle for Type Create/Edit */}
                                {showTypeForm && (
                                    <div className="card border border-primary-subtle bg-light-subtle rounded-3 p-4 mb-5">
                                        <h5 className="fw-bold text-gray-900 mb-3">
                                            {editingType ? 'Edit Tipe Modul' : 'Tambah Tipe Modul Baru'}
                                        </h5>
                                        <form onSubmit={handleTypeSubmit}>
                                            <div className="row g-3 mb-3">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Nama Tipe Modul</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-solid rounded-3 ${typeForm.errors.name ? 'is-invalid' : ''}`}
                                                        placeholder="Contoh: Campaign Donasi, Artikel"
                                                        value={typeForm.data.name}
                                                        onChange={(e) => {
                                                            typeForm.setData('name', e.target.value);
                                                            if (!editingType) {
                                                                typeForm.setData('code', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
                                                            }
                                                        }}
                                                        required
                                                    />
                                                    {typeForm.errors.name && <div className="invalid-feedback">{typeForm.errors.name}</div>}
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Kode Unik Tipe</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-solid font-monospace rounded-3 ${typeForm.errors.code ? 'is-invalid' : ''}`}
                                                        placeholder="campaign"
                                                        value={typeForm.data.code}
                                                        onChange={(e) => typeForm.setData('code', e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                                                        required
                                                    />
                                                    {typeForm.errors.code && <div className="invalid-feedback">{typeForm.errors.code}</div>}
                                                </div>
                                            </div>
                                            <div className="row g-3 mb-3">
                                                <div className="col-md-8">
                                                    <label className="form-label fw-bold text-gray-800">Icon Class (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-solid font-monospace rounded-3 ${typeForm.errors.icon ? 'is-invalid' : ''}`}
                                                        placeholder="ki-outline ki-heart text-danger"
                                                        value={typeForm.data.icon}
                                                        onChange={(e) => typeForm.setData('icon', e.target.value)}
                                                    />
                                                </div>
                                                <div className="col-md-4">
                                                    <label className="form-label fw-bold text-gray-800">Status Active</label>
                                                    <select
                                                        className="form-select form-select-solid rounded-3"
                                                        value={typeForm.data.is_active ? '1' : '0'}
                                                        onChange={(e) => typeForm.setData('is_active', e.target.value === '1')}
                                                    >
                                                        <option value="1">Aktif</option>
                                                        <option value="0">Non-Aktif</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="mb-3">
                                                <label className="form-label fw-bold text-gray-800">Deskripsi</label>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-solid rounded-3"
                                                    placeholder="Deskripsi singkat peruntukan tipe modul ini..."
                                                    value={typeForm.data.description}
                                                    onChange={(e) => typeForm.setData('description', e.target.value)}
                                                />
                                            </div>
                                            <div className="d-flex justify-content-end gap-2">
                                                <button type="button" className="btn btn-sm btn-light fw-bold" onClick={() => setShowTypeForm(false)}>
                                                    Batal
                                                </button>
                                                <button type="submit" className="btn btn-sm btn-primary fw-bold" disabled={typeForm.processing}>
                                                    {typeForm.processing ? 'Menyimpan...' : editingType ? 'Simpan Perubahan' : 'Tambah Tipe'}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                )}

                                {/* Content Types Table */}
                                <div className="table-responsive rounded-3 border border-gray-200">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <thead>
                                            <tr className="text-muted fw-bold fs-8 text-uppercase border-bottom bg-light">
                                                <th className="ps-4">KODE</th>
                                                <th>NAMA TIPE MODUL</th>
                                                <th>DESKRIPSI</th>
                                                <th className="pe-4 text-end">ACTIONS</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {contentTypes.length > 0 ? (
                                                contentTypes.map((ct) => (
                                                    <tr key={ct.id}>
                                                        <td className="ps-4 font-monospace fw-bold text-primary">{ct.code}</td>
                                                        <td className="fw-bold text-gray-900">
                                                            <i className={`${ct.icon || 'ki-outline ki-tag'} fs-5 me-2`}></i>
                                                            {ct.name}
                                                        </td>
                                                        <td className="text-gray-700">{ct.description || '-'}</td>
                                                        <td className="pe-4 text-end">
                                                            <div className="d-flex align-items-center justify-content-end gap-1">
                                                                <button
                                                                    className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                    onClick={() => openEditTypeForm(ct)}
                                                                    title="Edit Tipe"
                                                                >
                                                                    <i className="ki-outline ki-pencil fs-6 text-info"></i>
                                                                </button>
                                                                <button
                                                                    className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                    onClick={() => promptDeleteType(ct)}
                                                                    title="Hapus Tipe"
                                                                >
                                                                    <i className="ki-outline ki-trash fs-6 text-danger"></i>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="4" className="text-center py-4 text-muted fs-7">
                                                        Belum ada tipe modul. Silakan tambah tipe modul baru.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="modal-footer justify-content-end">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => { setShowTypeManagerModal(false); setShowTypeForm(false); }}>
                                    Selesai / Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {showDetailModal && selectedDetail && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-category fs-2 text-info me-2"></i>
                                    Detail Kategori Konten: {selectedDetail.name}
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
                                                <td className="ps-4 fw-bold text-muted w-150px">ULID ID</td>
                                                <td className="pe-4 font-monospace fw-bold text-gray-800">{selectedDetail.id}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Tipe Modul</td>
                                                <td className="pe-4">{getTypeBadge(selectedDetail.type)}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Nama Kategori</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.name}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Slug URL</td>
                                                <td className="pe-4">
                                                    <span className="badge badge-light-secondary text-gray-800 font-monospace fs-8 px-2 py-1">
                                                        {selectedDetail.slug}
                                                    </span>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Icon / Gambar</td>
                                                <td className="pe-4">
                                                    {renderCategoryIcon(selectedDetail.icon, selectedDetail.name)}
                                                    {selectedDetail.icon && !selectedDetail.icon.startsWith('ki-') && (
                                                        <span className="font-monospace fs-8 text-muted d-block mt-1">{selectedDetail.icon}</span>
                                                    )}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Urutan Tampil</td>
                                                <td className="pe-4 fw-bold text-primary">#{selectedDetail.order}</td>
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
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Kategori Konten Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus kategori konten <strong>{itemToDelete.name}</strong> ({itemToDelete.slug})?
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

            {/* Create/Edit Category Modal */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingItem ? 'Edit Kategori Konten' : 'Tambah Kategori Konten Baru'}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {/* Info Card */}
                                    <div className="card border border-info-subtle bg-light-info rounded-3 p-4 mb-5">
                                        <div className="d-flex align-items-center">
                                            <i className="ki-outline ki-category text-info fs-2 me-3"></i>
                                            <div>
                                                <h6 className="fw-bold text-info mb-1">Master Kategori Konten Multi-Modul</h6>
                                                <p className="fs-8 text-gray-700 mb-0">
                                                    Kategori konten ini dapat dipergunakan di berbagai modul seperti Campaign Donasi, Artikel Berita, Event, Qurban, dan modul pendukung lainnya.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Tipe / Peruntukan Modul</label>
                                            <select
                                                className={`form-select form-select-solid rounded-3 ${errors.type ? 'is-invalid' : ''}`}
                                                value={data.type}
                                                onChange={(e) => setData('type', e.target.value)}
                                                required
                                            >
                                                {contentTypes.map((ct) => (
                                                    <option key={ct.id} value={ct.code}>
                                                        {ct.name} ({ct.code})
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.type && <div className="invalid-feedback">{errors.type}</div>}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Urutan Tampil (Order)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                className={`form-control form-control-solid rounded-3 ${errors.order ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: 1, 2, 3"
                                                value={data.order}
                                                onChange={(e) => setData('order', parseInt(e.target.value, 10) || 0)}
                                            />
                                            {errors.order && <div className="invalid-feedback">{errors.order}</div>}
                                        </div>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Nama Kategori</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid rounded-3 ${errors.name ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: Kemanusiaan, Tabligh Akbar, Fiqih Zakat"
                                                value={data.name}
                                                onChange={handleNameChange}
                                                required
                                            />
                                            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Slug URL</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid font-monospace rounded-3 ${errors.slug ? 'is-invalid' : ''}`}
                                                placeholder="kemanusiaan-dan-bencana"
                                                value={data.slug}
                                                onChange={(e) => setData('slug', slugify(e.target.value))}
                                                required
                                            />
                                            {errors.slug && <div className="invalid-feedback">{errors.slug}</div>}
                                        </div>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        {/* Upload Gambar Icon */}
                                        <div className="col-md-8">
                                            <label className="form-label fw-bold text-gray-800">Upload Gambar Icon (Opsional)</label>
                                            <div className="d-flex align-items-center gap-4">
                                                <div className="position-relative">
                                                    {iconPreview ? (
                                                        <div className="symbol symbol-65px symbol-circle overflow-hidden border border-2 border-primary shadow-sm">
                                                            <img src={iconPreview} alt="Preview Icon" style={{ width: '65px', height: '65px', objectFit: 'cover' }} />
                                                        </div>
                                                    ) : (
                                                        <div className="symbol symbol-65px symbol-circle bg-light-primary text-primary border border-2 border-dashed border-primary d-flex align-items-center justify-content-center">
                                                            <i className="ki-outline ki-file-up fs-1 text-primary"></i>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="d-flex flex-column gap-2 flex-grow-1">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className={`form-control form-control-solid form-control-sm rounded-3 ${errors.icon ? 'is-invalid' : ''}`}
                                                        onChange={handleIconFileChange}
                                                    />
                                                    <div className="d-flex align-items-center justify-content-between">
                                                        <span className="text-muted fs-8">
                                                            Otomatis dikonversi ke format <strong>WebP</strong> & dikompresi (skala KB).
                                                        </span>
                                                        {iconPreview && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-link text-danger p-0 fw-bold fs-8"
                                                                onClick={clearIcon}
                                                            >
                                                                Hapus Gambar
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            {errors.icon && <div className="invalid-feedback d-block">{errors.icon}</div>}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Status Active</label>
                                            <select
                                                className="form-select form-select-solid rounded-3"
                                                value={data.is_active ? '1' : '0'}
                                                onChange={(e) => setData('is_active', e.target.value === '1')}
                                            >
                                                <option value="1">Aktif</option>
                                                <option value="0">Non-Aktif</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Deskripsi</label>
                                        <textarea
                                            className={`form-control form-control-solid rounded-3 ${errors.description ? 'is-invalid' : ''}`}
                                            rows="3"
                                            placeholder="Penjelasan singkat peruntukan kategori konten ini..."
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                        ></textarea>
                                        {errors.description && <div className="invalid-feedback">{errors.description}</div>}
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
                                            'Tambah Kategori Konten'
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
