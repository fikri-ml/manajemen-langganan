import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function SlidersIndex({ sliders = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('sliders.view') || userPermissions.includes('sliders.read');
    const canCreate = isSuperAdmin || userPermissions.includes('sliders.create');
    const canEdit = isSuperAdmin || userPermissions.includes('sliders.edit') || userPermissions.includes('sliders.update');
    const canDelete = isSuperAdmin || userPermissions.includes('sliders.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || sliders.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        id: '',
        title: '',
        caption: '',
        image: null,
        link_url: '',
        button_text: '',
        order: 0,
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
                    '/dns-admin/sliders/search',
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
            '/dns-admin/sliders/search',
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
            '/dns-admin/sliders/search',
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

    const compressImageClientSide = (file, maxWidth = 1200, quality = 0.85) => {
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

    const handleImageFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                const compressedFile = await compressImageClientSide(file, 1200, 0.85);
                setData('image', compressedFile);
                setImagePreview(URL.createObjectURL(compressedFile));
            } catch (err) {
                setData('image', file);
                setImagePreview(URL.createObjectURL(file));
            }
        }
    };

    const clearImage = () => {
        setData('image', null);
        setImagePreview(null);
    };

    const openCreateModal = () => {
        setEditingItem(null);
        reset();
        clearErrors();
        setImagePreview(null);
        setData({
            id: '',
            title: '',
            caption: '',
            image: null,
            link_url: '',
            button_text: '',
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
            title: item.title || '',
            caption: item.caption || '',
            image: null,
            link_url: item.link_url || '',
            button_text: item.button_text || '',
            order: item.order ?? 0,
            is_active: Boolean(item.is_active),
        });

        if (item.image) {
            const imgUrl = item.image.startsWith('/') || item.image.startsWith('http')
                ? item.image
                : '/storage/' + item.image;
            setImagePreview(imgUrl);
        } else {
            setImagePreview(null);
        }

        setShowModal(true);
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    const handleFormErrors = (errs) => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (errs && typeof errs === 'object') {
                const firstMsg = Object.values(errs)[0];
                if (firstMsg) {
                    window.toastr.error(firstMsg);
                    return;
                }
            }
            window.toastr.error('Gagal menyimpan slider. Silakan periksa kembali inputan Anda.');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            router.post(`/dns-admin/sliders/${editingItem.id}`, {
                _method: 'put',
                ...data,
            }, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
                onError: handleFormErrors,
            });
        } else {
            post('/dns-admin/sliders', {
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
                title: 'Hapus Slider Ini?',
                text: `Apakah Anda yakin ingin menghapus slider "${item.title}"?`,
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
        router.delete(`/dns-admin/sliders/${item.id}`, {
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
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Slider
        </button>
    ) : null;

    const itemsList = sliders.data || [];

    const getSliderImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('blob:') || imagePath.startsWith('data:') || imagePath.startsWith('http')) {
            return imagePath;
        }
        return imagePath.startsWith('/') ? imagePath : '/storage/' + imagePath;
    };

    return (
        <AdminLayout
            title="Kelola Slider & Banner"
            breadcrumbs={[{ label: 'Konten & CMS' }, { label: 'Slider & Banner' }]}
            actions={actions}
        >
            <Head title="Kelola Slider & Banner - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Header Search & Stat */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {sliders.total || 0} Slider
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
                            placeholder="Cari Judul / Caption Slider..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table Content */}
                <div className="card-body p-0 position-relative">
                    {isLoading && (
                        <div
                            className="position-absolute top-0 bottom-0 start-0 end-0 bg-white bg-opacity-75 d-flex align-items-center justify-content-center"
                            style={{ zIndex: 10, minHeight: '150px' }}
                        >
                            <div className="d-flex align-items-center gap-3 bg-body shadow-sm px-5 py-3 rounded-pill border border-gray-200">
                                <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                <span className="text-gray-800 fw-bold fs-7">Memuat slider...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-160px">PREVIEW GAMBAR</th>
                                    <th className="min-w-250px">JUDUL & CAPTION</th>
                                    <th className="min-w-200px">LINK / CTA</th>
                                    <th className="min-w-80px">URUTAN</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (sliders.from || 1) + index;
                                        const imgUrl = getSliderImageUrl(item.image);
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Image Preview */}
                                                <td>
                                                    {imgUrl ? (
                                                        <div className="overflow-hidden rounded-3 border border-gray-200 shadow-xs" style={{ width: '140px', height: '60px' }}>
                                                            <img
                                                                src={imgUrl}
                                                                alt={item.title}
                                                                className="w-100 h-100"
                                                                style={{ objectFit: 'cover' }}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="bg-light-secondary rounded-3 d-flex align-items-center justify-content-center text-muted fs-8 border border-dashed border-gray-300" style={{ width: '140px', height: '60px' }}>
                                                            <i className="ki-outline ki-picture fs-3 me-1"></i> Tanpa Gambar
                                                        </div>
                                                    )}
                                                </td>

                                                {/* Title & Caption */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-bold fs-6 text-gray-900 mb-1">
                                                            {item.title}
                                                        </span>
                                                        {item.caption && (
                                                            <span className="text-muted fs-7 text-truncate max-w-300px">
                                                                {item.caption}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Link & Button */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        {item.button_text && (
                                                            <span className="badge badge-light-primary text-primary fw-bold fs-8 w-fit mb-1">
                                                                {item.button_text}
                                                            </span>
                                                        )}
                                                        {item.link_url ? (
                                                            <a href={item.link_url} target="_blank" rel="noopener noreferrer" className="text-primary text-hover-underline fs-8 text-truncate max-w-200px">
                                                                <i className="ki-outline ki-exit-right-top fs-8 me-1"></i>
                                                                {item.link_url}
                                                            </a>
                                                        ) : (
                                                            <span className="text-muted fs-8">-</span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Order */}
                                                <td>
                                                    <span className="badge badge-light-info text-info fw-bold fs-8 px-2 py-1">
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
                                                            title="Detail Slider"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Slider"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Slider"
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
                                            Belum ada data slider & banner. Klik tombol <strong>Tambah Slider</strong> untuk membuat slider baru.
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
                            Showing {sliders.from || 0} to {sliders.to || 0} of {sliders.total || 0} records
                        </span>
                    </div>

                    {sliders.links && sliders.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {sliders.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === sliders.links.length - 1;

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
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-picture fs-2 text-primary me-2"></i>
                                    Detail Slider: {selectedDetail.title}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                {/* Banner Image Display */}
                                {selectedDetail.image ? (
                                    <div className="mb-5 rounded-4 overflow-hidden border border-gray-200 shadow-sm" style={{ maxHeight: '300px' }}>
                                        <img
                                            src={getSliderImageUrl(selectedDetail.image)}
                                            alt={selectedDetail.title}
                                            className="w-100 h-100"
                                            style={{ objectFit: 'cover' }}
                                        />
                                    </div>
                                ) : (
                                    <div className="mb-5 p-8 text-center bg-light rounded-4 border border-dashed border-gray-300 text-muted">
                                        <i className="ki-outline ki-picture fs-2x mb-2 text-muted"></i>
                                        <div>Belum ada gambar slider yang diunggah</div>
                                    </div>
                                )}

                                <div className="table-responsive rounded-3 border border-gray-200 mb-4">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <tbody>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted w-200px">Judul Slider</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.title}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Caption / Deskripsi</td>
                                                <td className="pe-4 text-gray-800">{selectedDetail.caption || '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Link URL</td>
                                                <td className="pe-4">
                                                    {selectedDetail.link_url ? (
                                                        <a href={selectedDetail.link_url} target="_blank" rel="noopener noreferrer" className="text-primary text-hover-underline font-monospace">
                                                            {selectedDetail.link_url}
                                                        </a>
                                                    ) : (
                                                        <span className="text-muted">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Teks Tombol (CTA)</td>
                                                <td className="pe-4 fw-semibold text-gray-800">{selectedDetail.button_text || '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Urutan / Priority</td>
                                                <td className="pe-4 fw-bold text-info">#{selectedDetail.order}</td>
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
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Slider Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus slider <strong>{itemToDelete.title}</strong>?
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
                                    {editingItem ? 'Edit Slider' : 'Tambah Slider Baru'}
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
                                            <i className="ki-outline ki-picture text-primary fs-2 me-3"></i>
                                            <div>
                                                <h6 className="fw-bold text-primary mb-1">Banner & Slider Homepage</h6>
                                                <p className="fs-8 text-gray-700 mb-0">
                                                    Unggah gambar banner promosi atau campaign. Gambar yang diunggah akan otomatis dikonversi ke format WebP untuk optimasi kecepatan loading.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row g-4">
                                        <div className="col-md-8">
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">Judul Slider <span className="text-danger">*</span></label>
                                                <input
                                                    type="text"
                                                    className={`form-control form-control-solid rounded-3 ${errors.title ? 'is-invalid' : ''}`}
                                                    placeholder="Contoh: Program Infak Berkah Ramadhan"
                                                    value={data.title}
                                                    onChange={(e) => setData('title', e.target.value)}
                                                    required
                                                />
                                                {errors.title && <div className="invalid-feedback d-block mt-1">{errors.title}</div>}
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">Caption / Subtitle</label>
                                                <textarea
                                                    className={`form-control form-control-solid rounded-3 ${errors.caption ? 'is-invalid' : ''}`}
                                                    rows="2"
                                                    placeholder="Penjelasan singkat banner slider..."
                                                    value={data.caption}
                                                    onChange={(e) => setData('caption', e.target.value)}
                                                ></textarea>
                                                {errors.caption && <div className="invalid-feedback d-block mt-1">{errors.caption}</div>}
                                            </div>
                                        </div>

                                        {/* Image Upload Column */}
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Gambar Slider</label>
                                            <div className="d-flex flex-column align-items-center">
                                                <div className="position-relative overflow-hidden rounded-4 border border-2 border-dashed border-gray-300 bg-light w-100 text-center p-3 mb-2" style={{ minHeight: '130px' }}>
                                                    {imagePreview ? (
                                                        <div className="position-relative w-100 h-100">
                                                            <img
                                                                src={imagePreview}
                                                                alt="Preview"
                                                                className="w-100 rounded-3 shadow-xs"
                                                                style={{ maxHeight: '110px', objectFit: 'cover' }}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="btn btn-icon btn-xs btn-circle btn-danger position-absolute top-0 end-0 m-1"
                                                                onClick={clearImage}
                                                                title="Hapus gambar"
                                                            >
                                                                <i className="ki-outline ki-cross fs-7"></i>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="py-4 cursor-pointer" onClick={() => document.getElementById('slider-image-input')?.click()}>
                                                            <i className="ki-outline ki-file-up fs-2x text-primary mb-2"></i>
                                                            <div className="fw-bold text-gray-700 fs-8">Klik untuk Upload</div>
                                                            <span className="text-muted fs-9">PNG, JPG, WebP (Maks 2MB)</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <input
                                                    id="slider-image-input"
                                                    type="file"
                                                    className="d-none"
                                                    accept="image/*"
                                                    onChange={handleImageFileChange}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-xs btn-light-primary fw-bold rounded-pill w-100"
                                                    onClick={() => document.getElementById('slider-image-input')?.click()}
                                                >
                                                    <i className="ki-outline ki-file-up fs-7 me-1"></i> Pilih Gambar
                                                </button>
                                                {errors.image && <div className="invalid-feedback d-block mt-1 text-center fs-8">{errors.image}</div>}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row g-4">
                                        <div className="col-md-6 mb-4">
                                            <label className="form-label fw-bold text-gray-800">Target Link URL (Opsional)</label>
                                            <input
                                                type="url"
                                                className={`form-control form-control-solid rounded-3 ${errors.link_url ? 'is-invalid' : ''}`}
                                                placeholder="https://opendonasi.id/campaign/..."
                                                value={data.link_url}
                                                onChange={(e) => setData('link_url', e.target.value)}
                                            />
                                            {errors.link_url && <div className="invalid-feedback d-block mt-1">{errors.link_url}</div>}
                                        </div>

                                        <div className="col-md-6 mb-4">
                                            <label className="form-label fw-bold text-gray-800">Teks Tombol / CTA (Opsional)</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid rounded-3 ${errors.button_text ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: Donasi Sekarang, Lihat Detail"
                                                value={data.button_text}
                                                onChange={(e) => setData('button_text', e.target.value)}
                                            />
                                            {errors.button_text && <div className="invalid-feedback d-block mt-1">{errors.button_text}</div>}
                                        </div>
                                    </div>

                                    <div className="row g-4 align-items-center mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Urutan Tampil (Order)</label>
                                            <input
                                                type="number"
                                                className={`form-control form-control-solid rounded-3 ${errors.order ? 'is-invalid' : ''}`}
                                                placeholder="0"
                                                value={data.order}
                                                onChange={(e) => setData('order', parseInt(e.target.value, 10) || 0)}
                                            />
                                            <span className="fs-8 text-muted mt-1 d-block">Angka lebih kecil tampil lebih dulu</span>
                                            {errors.order && <div className="invalid-feedback d-block mt-1">{errors.order}</div>}
                                        </div>

                                        <div className="col-md-6">
                                            <div className="d-flex align-items-center justify-content-between p-4 bg-light rounded-3 border border-gray-200">
                                                <div className="d-flex flex-column">
                                                    <label className="form-check-label fw-bold text-gray-800 mb-1 cursor-pointer" htmlFor="slider_active_toggle">
                                                        Status Aktif
                                                    </label>
                                                    <span className="fs-8 text-muted">
                                                        {data.is_active ? 'Slider tampil di website' : 'Slider disembunyikan'}
                                                    </span>
                                                </div>
                                                <div className="form-check form-switch form-check-custom form-check-solid form-check-success me-0">
                                                    <input
                                                        className="form-check-input h-25px w-45px cursor-pointer"
                                                        type="checkbox"
                                                        id="slider_active_toggle"
                                                        checked={Boolean(data.is_active)}
                                                        onChange={(e) => setData('is_active', e.target.checked)}
                                                    />
                                                </div>
                                            </div>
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
                                            'Tambah Slider'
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
