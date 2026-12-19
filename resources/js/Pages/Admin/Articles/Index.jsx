import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import QuillEditor from '../../../Components/QuillEditor';

export default function ArticlesIndex({ articles = {}, categories = [], filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('articles.view') || userPermissions.includes('articles.read');
    const canCreate = isSuperAdmin || userPermissions.includes('articles.create');
    const canEdit = isSuperAdmin || userPermissions.includes('articles.edit') || userPermissions.includes('articles.update');
    const canDelete = isSuperAdmin || userPermissions.includes('articles.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || articles.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        id: '',
        content_category_id: categories.length > 0 ? categories[0].id : '',
        title: '',
        slug: '',
        author_name: auth?.user?.name || '',
        thumbnail: null,
        excerpt: '',
        content: '',
        status: 'PUBLISHED',
        is_featured: false,
        published_at: '',
        meta_title: '',
        meta_description: '',
        meta_keywords: '',
        canonical_url: '',
        og_image: '',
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
                    '/dns-admin/articles/search',
                    {
                        search: searchTerm,
                        per_page: perPage,
                        page: 1,
                    },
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
            '/dns-admin/articles/search',
            {
                search: searchTerm,
                per_page: newPerPage,
                page: 1,
            },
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
            '/dns-admin/articles/search',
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

    const getArticleImageUrl = (imgPath) => {
        if (!imgPath) return null;
        if (imgPath.startsWith('http') || imgPath.startsWith('blob:') || imgPath.startsWith('data:')) {
            return imgPath;
        }
        return imgPath.startsWith('/') ? imgPath : '/storage/' + imgPath;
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
                setData('thumbnail', compressedFile);
                setImagePreview(URL.createObjectURL(compressedFile));
            } catch (err) {
                setData('thumbnail', file);
                setImagePreview(URL.createObjectURL(file));
            }
        }
    };

    const clearImage = () => {
        setData('thumbnail', null);
        setImagePreview(null);
        const fileInput = document.getElementById('article-thumbnail-input-wizard');
        if (fileInput) fileInput.value = '';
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

    const handleTitleChange = (e) => {
        const val = e.target.value;
        setData((prev) => ({
            ...prev,
            title: val,
            slug: editingItem ? prev.slug : slugify(val),
            meta_title: prev.meta_title ? prev.meta_title : val,
        }));
    };

    const openCreateModal = () => {
        setEditingItem(null);
        setCurrentStep(1);
        reset();
        clearErrors();
        setImagePreview(null);
        const fileInput = document.getElementById('article-thumbnail-input-wizard');
        if (fileInput) fileInput.value = '';
        setData({
            id: '',
            content_category_id: categories.length > 0 ? categories[0].id : '',
            title: '',
            slug: '',
            author_name: auth?.user?.name || '',
            thumbnail: null,
            excerpt: '',
            content: '',
            status: 'PUBLISHED',
            is_featured: false,
            published_at: '',
            meta_title: '',
            meta_description: '',
            meta_keywords: '',
            canonical_url: '',
            og_image: '',
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setCurrentStep(1);
        clearErrors();
        const fileInput = document.getElementById('article-thumbnail-input-wizard');
        if (fileInput) fileInput.value = '';
        setData({
            id: item.id,
            content_category_id: item.content_category_id || '',
            title: item.title || '',
            slug: item.slug || slugify(item.title || ''),
            author_name: item.author_name || auth?.user?.name || '',
            thumbnail: item.thumbnail || null,
            excerpt: item.excerpt || '',
            content: item.content || '',
            status: item.status || 'PUBLISHED',
            is_featured: Boolean(item.is_featured),
            published_at: item.published_at ? item.published_at.substring(0, 16) : '',
            meta_title: item.meta_title || '',
            meta_description: item.meta_description || '',
            meta_keywords: item.meta_keywords || '',
            canonical_url: item.canonical_url || '',
            og_image: item.og_image || '',
        });

        if (item.thumbnail) {
            setImagePreview(getArticleImageUrl(item.thumbnail));
        } else {
            setImagePreview(null);
        }

        setShowModal(true);
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    // Wizard Step Navigation
    const nextStep = () => {
        if (currentStep === 1) {
            if (!data.title || data.title.trim() === '') {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.warning('Judul artikel wajib diisi terlebih dahulu.');
                }
                return;
            }
        }
        if (currentStep < 3) {
            setCurrentStep((prev) => prev + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep((prev) => prev - 1);
        }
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
            window.toastr.error('Gagal menyimpan artikel. Silakan periksa kembali inputan Anda.');
        }
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) {
            e.preventDefault();
        }

        // Prevent accidental submission from earlier steps
        if (currentStep !== 3) {
            return;
        }

        if (!data.title || data.title.trim() === '') {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Judul artikel wajib diisi.');
            }
            setCurrentStep(1);
            return;
        }

        if (editingItem) {
            router.post(`/dns-admin/articles/${editingItem.id}`, {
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
            post('/dns-admin/articles', {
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
                title: 'Hapus Artikel Ini?',
                text: `Apakah Anda yakin ingin menghapus artikel "${item.title}"?`,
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
        router.delete(`/dns-admin/articles/${item.id}`, {
            onSuccess: () => {
                setItemToDelete(null);
            },
            onError: () => {
                setItemToDelete(null);
            },
        });
    };

    const getStatusBadge = (st) => {
        switch (st) {
            case 'PUBLISHED':
                return <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-check-circle fs-8 me-1 text-success"></i> Terbit</span>;
            case 'DRAFT':
                return <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-time fs-8 me-1 text-warning"></i> Draft</span>;
            case 'ARCHIVED':
                return <span className="badge badge-light-secondary text-gray-600 fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-archive fs-8 me-1 text-gray-600"></i> Arsip</span>;
            default:
                return <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill">{st}</span>;
        }
    };

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tulis Artikel Baru
        </button>
    ) : null;

    const itemsList = articles.data || [];

    return (
        <AdminLayout
            title="Kelola Artikel & Berita"
            breadcrumbs={[{ label: 'Konten & CMS' }, { label: 'Artikel' }]}
            actions={actions}
        >
            <Head title="Kelola Artikel - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Header Search & Filter */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {articles.total || 0} Artikel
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
                            placeholder="Cari Judul / Penulis..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat artikel...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-250px">JUDUL ARTIKEL & THUMBNAIL</th>
                                    <th className="min-w-160px">KATEGORI</th>
                                    <th className="min-w-160px">PENULIS & TANGGAL</th>
                                    <th className="min-w-100px">PEMBACA</th>
                                    <th className="min-w-120px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (articles.from || 1) + index;
                                        const imgUrl = getArticleImageUrl(item.thumbnail);
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Title & Thumbnail (Landscape 84px x 48px) */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        {imgUrl ? (
                                                            <div className="rounded-3 me-3 overflow-hidden border border-gray-200 flex-shrink-0 shadow-sm" style={{ width: '84px', height: '48px' }}>
                                                                <img src={imgUrl} alt={item.title} style={{ width: '84px', height: '48px', objectFit: 'cover' }} />
                                                            </div>
                                                        ) : (
                                                            <div className="rounded-3 bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center flex-shrink-0 border border-gray-200" style={{ width: '84px', height: '48px' }}>
                                                                <i className="ki-outline ki-news fs-3 text-primary"></i>
                                                            </div>
                                                        )}
                                                        <div className="d-flex flex-column">
                                                            <div className="d-flex align-items-center gap-1 mb-1">
                                                                {item.is_featured && (
                                                                    <span className="badge badge-light-warning text-warning fw-bold fs-9 px-2 py-0">
                                                                        <i className="ki-outline ki-star fs-9 me-1 text-warning"></i> Unggulan
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="fw-bold fs-6 text-gray-900 text-hover-primary cursor-pointer" onClick={() => openDetailModal(item)}>
                                                                {item.title}
                                                            </span>
                                                            <span className="fs-8 text-muted font-monospace">
                                                                /{item.slug}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Category */}
                                                <td>
                                                    {item.content_category ? (
                                                        <span className="badge badge-light-primary text-primary fw-semibold fs-8">
                                                            {item.content_category.name}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted fs-8">-</span>
                                                    )}
                                                </td>

                                                {/* Author & Published Date */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-semibold text-gray-800 fs-7">
                                                            <i className="ki-outline ki-user me-1 text-muted"></i>
                                                            {item.author_name || item.author?.name || 'Admin'}
                                                        </span>
                                                        <span className="text-muted fs-8">
                                                            <i className="ki-outline ki-calendar me-1 text-muted"></i>
                                                            {item.published_at ? new Date(item.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Views Count */}
                                                <td>
                                                    <span className="fw-bold text-gray-800 fs-7">
                                                        <i className="ki-outline ki-eye me-1 text-muted"></i>
                                                        {(item.views_count || 0).toLocaleString('id-ID')}
                                                    </span>
                                                </td>

                                                {/* Status Badge */}
                                                <td>
                                                    {getStatusBadge(item.status)}
                                                </td>

                                                {/* Actions */}
                                                <td className="pe-6 text-end">
                                                    <div className="d-flex align-items-center justify-content-end gap-1">
                                                        <button
                                                            onClick={() => openDetailModal(item)}
                                                            className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                                            title="Detail Artikel"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Artikel"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Artikel"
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
                                            Belum ada data artikel. Klik tombol <strong>Tulis Artikel Baru</strong> untuk menerbitkan berita/artikel baru.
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
                            Showing {articles.from || 0} to {articles.to || 0} of {articles.total || 0} records
                        </span>
                    </div>

                    {articles.links && articles.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {articles.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === articles.links.length - 1;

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
                            <div className="modal-header border-bottom">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-news fs-2 text-primary me-2"></i>
                                    Detail Artikel Website: {selectedDetail.title}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                {selectedDetail.thumbnail ? (
                                    <div className="mb-5 rounded-4 overflow-hidden border border-gray-200 shadow-sm" style={{ maxHeight: '250px' }}>
                                        <img
                                            src={getArticleImageUrl(selectedDetail.thumbnail)}
                                            alt={selectedDetail.title}
                                            className="w-100 h-100"
                                            style={{ objectFit: 'cover' }}
                                        />
                                    </div>
                                ) : null}

                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                                    <div className="d-flex align-items-center gap-2">
                                        {getStatusBadge(selectedDetail.status)}
                                        {selectedDetail.content_category && (
                                            <span className="badge badge-light-primary text-primary fw-semibold fs-8">
                                                {selectedDetail.content_category.name}
                                            </span>
                                        )}
                                    </div>
                                    {selectedDetail.is_featured && (
                                        <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill">
                                            <i className="ki-outline ki-star fs-8 text-warning me-1"></i> Artikel Unggulan
                                        </span>
                                    )}
                                </div>

                                <h3 className="fw-bolder text-gray-900 mb-1">{selectedDetail.title}</h3>
                                <span className="text-muted fs-7 font-monospace d-block mb-4">/{selectedDetail.slug}</span>

                                <div className="d-flex align-items-center gap-4 text-gray-700 fs-8 mb-4 bg-light rounded-3 p-3">
                                    <span><i className="ki-outline ki-user text-muted me-1"></i> Penulis: <strong>{selectedDetail.author_name || selectedDetail.author?.name || 'Admin'}</strong></span>
                                    <span><i className="ki-outline ki-calendar text-muted me-1"></i> Tanggal: <strong>{selectedDetail.published_at ? new Date(selectedDetail.published_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</strong></span>
                                    <span><i className="ki-outline ki-eye text-muted me-1"></i> Pembaca: <strong>{(selectedDetail.views_count || 0).toLocaleString('id-ID')} orang</strong></span>
                                </div>

                                {/* SEO Info Section */}
                                {selectedDetail.meta_title && (
                                    <div className="bg-light-subtle rounded-3 p-3 mb-4 border border-gray-200">
                                        <span className="fs-8 fw-bold text-primary text-uppercase d-block mb-1">
                                            <i className="ki-outline ki-geolocation text-primary me-1"></i> SEO Friendly Info
                                        </span>
                                        <div className="fs-7 fw-bold text-gray-800">{selectedDetail.meta_title}</div>
                                        {selectedDetail.meta_description && <div className="fs-8 text-gray-600 mt-1">{selectedDetail.meta_description}</div>}
                                        {selectedDetail.meta_keywords && (
                                            <div className="fs-9 text-muted mt-1">Keywords: <code>{selectedDetail.meta_keywords}</code></div>
                                        )}
                                        {selectedDetail.canonical_url && (
                                            <div className="fs-9 text-muted mt-1">Canonical: <code>{selectedDetail.canonical_url}</code></div>
                                        )}
                                    </div>
                                )}

                                {/* Excerpt */}
                                {selectedDetail.excerpt && (
                                    <div className="mb-4">
                                        <h6 className="fw-bold text-gray-800">Ringkasan Artikel</h6>
                                        <p className="text-gray-700 fs-7 italic">{selectedDetail.excerpt}</p>
                                    </div>
                                )}

                                {/* Full HTML Content */}
                                {selectedDetail.content && (
                                    <div className="mb-2">
                                        <h6 className="fw-bold text-gray-800 mb-2">Isi Artikel Lengkap</h6>
                                        <div
                                            className="bg-light rounded-3 p-4 text-gray-800 fs-7 overflow-auto border border-gray-200"
                                            style={{ maxHeight: '350px' }}
                                            dangerouslySetInnerHTML={{ __html: selectedDetail.content }}
                                        />
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer justify-content-end border-top py-3">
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
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Artikel Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus artikel <strong>{itemToDelete.title}</strong>?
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

            {/* Create/Edit Modal (Step Wizard) */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingItem ? 'Edit Artikel & Berita' : 'Tambah Artikel Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            {/* Modal Body with Metronic Stepper Links */}
                            <div className="modal-body px-6 py-5">
                                <div className="stepper stepper-links d-flex flex-column" id="kt_modal_create_article_stepper">
                                    {/* Stepper Navigation Header */}
                                    <div className="stepper-nav justify-content-center py-2 mb-6 border-bottom pb-4 flex-wrap gap-2">
                                        {[
                                            { step: 1, label: 'Informasi Utama & Kategori' },
                                            { step: 2, label: 'Thumbnail & Isi Editor' },
                                            { step: 3, label: 'SEO Optimization' },
                                        ].map((s) => {
                                            const isCurrent = currentStep === s.step;
                                            const isCompleted = currentStep > s.step;

                                            return (
                                                <div
                                                    key={s.step}
                                                    className={`stepper-item me-3 me-md-6 cursor-pointer ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''}`}
                                                    onClick={() => {
                                                        if (s.step < currentStep || data.title) {
                                                            setCurrentStep(s.step);
                                                        }
                                                    }}
                                                >
                                                    <h4 className={`stepper-title fs-7 ${isCurrent ? 'text-primary fw-bolder' : isCompleted ? 'text-success fw-bold' : 'text-gray-500'}`}>
                                                        {isCompleted && <i className="ki-outline ki-check text-success fs-6 me-1"></i>}
                                                        {s.step}. {s.label}
                                                    </h4>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Stepper Form */}
                                    <form className="w-100 pt-2 pb-2" id="kt_modal_create_article_stepper_form" onSubmit={handleSubmit}>

                                        {/* STEP 1: Info Artikel & Kategori */}
                                        {currentStep === 1 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        1. Informasi Utama Artikel
                                                        <span className="ms-2" title="Informasi identitas artikel">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Tentukan judul artikel, slug URL, kategori konten, nama penulis, dan status publikasi.
                                                    </div>
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800 required">Judul Artikel / Berita</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.title ? 'is-invalid' : ''}`}
                                                        placeholder="Contoh: Penyaluran Bantuan Darurat Banjir Demak Berlangsung Lancar"
                                                        value={data.title}
                                                        onChange={handleTitleChange}
                                                        required
                                                    />
                                                    {errors.title && <div className="invalid-feedback d-block mt-1">{errors.title}</div>}
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Slug URL (SEO Permalink)</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fs-8 font-monospace text-muted">/artikel/</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.slug ? 'is-invalid' : ''}`}
                                                                placeholder="penyaluran-bantuan-darurat-banjir"
                                                                value={data.slug}
                                                                onChange={(e) => setData('slug', slugify(e.target.value))}
                                                            />
                                                        </div>
                                                        {errors.slug && <div className="text-danger fs-8 mt-1">{errors.slug}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Kategori Artikel</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.content_category_id ? 'is-invalid' : ''}`}
                                                            value={data.content_category_id}
                                                            onChange={(e) => setData('content_category_id', e.target.value)}
                                                        >
                                                            <option value="">-- Pilih Kategori Artikel --</option>
                                                            {categories.map((cat) => (
                                                                <option key={cat.id} value={cat.id}>
                                                                    {cat.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {errors.content_category_id && <div className="invalid-feedback d-block mt-1">{errors.content_category_id}</div>}
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Nama Penulis / Redaksi</label>
                                                        <input
                                                            type="text"
                                                            className={`form-control form-control-lg form-control-solid ${errors.author_name ? 'is-invalid' : ''}`}
                                                            placeholder="Tim Humas / Tim Media"
                                                            value={data.author_name}
                                                            onChange={(e) => setData('author_name', e.target.value)}
                                                        />
                                                        {errors.author_name && <div className="invalid-feedback d-block mt-1">{errors.author_name}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Status Publikasi</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.status ? 'is-invalid' : ''}`}
                                                            value={data.status}
                                                            onChange={(e) => setData('status', e.target.value)}
                                                        >
                                                            <option value="PUBLISHED">Terbit (Published)</option>
                                                            <option value="DRAFT">Konsep (Draft)</option>
                                                            <option value="ARCHIVED">Arsip</option>
                                                        </select>
                                                        {errors.status && <div className="invalid-feedback d-block mt-1">{errors.status}</div>}
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Tanggal Publikasi</label>
                                                        <input
                                                            type="datetime-local"
                                                            className={`form-control form-control-lg form-control-solid ${errors.published_at ? 'is-invalid' : ''}`}
                                                            value={data.published_at}
                                                            onChange={(e) => setData('published_at', e.target.value)}
                                                        />
                                                        <span className="fs-9 text-muted mt-1 d-block">Biarkan kosong untuk otomatis terisi waktu saat ini jika status Published.</span>
                                                        {errors.published_at && <div className="invalid-feedback d-block mt-1">{errors.published_at}</div>}
                                                    </div>

                                                    <div className="col-md-6 d-flex align-items-center pt-6">
                                                        <div className="form-check form-switch form-check-custom form-check-solid form-check-success me-0">
                                                            <input
                                                                className="form-check-input h-25px w-45px cursor-pointer"
                                                                type="checkbox"
                                                                id="article_featured_toggle"
                                                                checked={Boolean(data.is_featured)}
                                                                onChange={(e) => setData('is_featured', e.target.checked)}
                                                            />
                                                            <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="article_featured_toggle">
                                                                Tampilkan sebagai Artikel Unggulan (Featured)
                                                            </label>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 2: Thumbnail & Isi Editor */}
                                        {currentStep === 2 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        2. Thumbnail & Content Body Editor
                                                        <span className="ms-2" title="Upload visual banner dan tulis isi artikel">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Unggah gambar banner utama artikel, buat ringkasan singkat, dan tulis isi artikel menggunakan Rich Text Editor.
                                                    </div>
                                                </div>

                                                {/* Thumbnail Uploader */}
                                                <div className="mb-6">
                                                    <label className="d-block fw-bold fs-6 mb-3">Thumbnail / Banner Artikel (WebP Auto Compressed)</label>
                                                    <div className="d-flex flex-column flex-sm-row align-items-start gap-4">
                                                        {imagePreview ? (
                                                            <div className="position-relative">
                                                                <img
                                                                    src={imagePreview}
                                                                    alt="Preview Banner"
                                                                    className="rounded-3 border border-gray-300 shadow-sm"
                                                                    style={{ width: '240px', height: '135px', objectFit: 'cover' }}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-icon btn-circle btn-active-color-primary w-25px h-25px bg-body shadow position-absolute top-0 end-0 translate-middle"
                                                                    onClick={clearImage}
                                                                    title="Hapus Thumbnail"
                                                                >
                                                                    <i className="ki-outline ki-cross fs-4"></i>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div
                                                                className="border border-dashed border-gray-400 rounded-3 p-4 text-center d-flex flex-column align-items-center justify-content-center bg-light cursor-pointer"
                                                                style={{ width: '240px', height: '135px' }}
                                                                onClick={() => document.getElementById('article-thumbnail-input-wizard')?.click()}
                                                            >
                                                                <i className="ki-outline ki-picture fs-2x text-gray-400 mb-1"></i>
                                                                <span className="fs-8 text-muted fw-semibold">Pilih Banner / Thumbnail</span>
                                                            </div>
                                                        )}

                                                        <div className="flex-grow-1 w-100">
                                                            <input
                                                                id="article-thumbnail-input-wizard"
                                                                type="file"
                                                                accept="image/*"
                                                                className="form-control form-control-lg form-control-solid"
                                                                onChange={handleImageFileChange}
                                                            />
                                                            <div className="form-text mt-2">
                                                                Rekomendasi rasio landscape 16:9 (1200 x 675 px). Otomatis dikompresi ke <strong>.WebP</strong> super ringan.
                                                            </div>
                                                            {errors.thumbnail && <div className="invalid-feedback d-block mt-1">{errors.thumbnail}</div>}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Excerpt */}
                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800">Ringkasan / Excerpt Artikel</label>
                                                    <textarea
                                                        className={`form-control form-control-solid ${errors.excerpt ? 'is-invalid' : ''}`}
                                                        rows="2"
                                                        placeholder="Tulis ringkasan 1-2 kalimat untuk cuplikan di kartu berita / hasil pencarian..."
                                                        value={data.excerpt}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setData((prev) => ({
                                                                ...prev,
                                                                excerpt: val,
                                                                meta_description: prev.meta_description ? prev.meta_description : val,
                                                            }));
                                                        }}
                                                    />
                                                    {errors.excerpt && <div className="invalid-feedback d-block mt-1">{errors.excerpt}</div>}
                                                </div>

                                                {/* Quill Editor */}
                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800">Isi Artikel Lengkap</label>
                                                    <QuillEditor
                                                        value={data.content}
                                                        onChange={(htmlContent) => setData('content', htmlContent)}
                                                        placeholder="Tuliskan berita lengkap, narasi penyaluran, liputan kegiatan, atau artikel edukasi di sini..."
                                                        minHeight="280px"
                                                        uploadUrl="/dns-admin/articles/upload-editor-image"
                                                    />
                                                    {errors.content && <div className="invalid-feedback d-block mt-1">{errors.content}</div>}
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 3: SEO Optimization */}
                                        {currentStep === 3 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        3. SEO Optimization & Meta Tags
                                                        <span className="ms-2" title="Pengaturan Meta Tag untuk Mesin Pencari Google">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Optimasi pencarian Google agar artikel lebih mudah ditemukan publik secara organik.
                                                    </div>
                                                </div>

                                                {/* Live Google Search Preview Card */}
                                                <div className="card border border-primary-subtle bg-light-subtle rounded-3 p-4 mb-6">
                                                    <span className="fs-8 fw-bold text-uppercase text-muted d-block mb-2">
                                                        <i className="ki-outline ki-magnifier me-1 text-primary"></i> Live Google SERP Snippet Preview
                                                    </span>
                                                    <div className="bg-white rounded-3 p-4 border border-gray-200 shadow-sm">
                                                        <div className="fs-9 text-success mb-1 text-truncate">
                                                            https://opendonasi.id/artikel/{data.slug || 'nama-slug-artikel'}
                                                        </div>
                                                        <div className="fs-5 fw-bold text-primary text-hover-underline cursor-pointer text-truncate mb-1">
                                                            {data.meta_title || data.title || 'Judul Meta SEO Artikel'}
                                                        </div>
                                                        <div className="fs-8 text-gray-600 line-clamp-2">
                                                            {data.meta_description || data.excerpt || 'Deskripsi meta ringkas artikel ini akan tampil pada cuplikan hasil pencarian Google, Bing, dan sosial media...'}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold d-flex align-items-center justify-content-between mb-2">
                                                        <span>Meta Title (Judul SEO)</span>
                                                        <span className="fs-9 text-muted">{data.meta_title?.length || 0} / 60 Karakter</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.meta_title ? 'is-invalid' : ''}`}
                                                        placeholder="Judul meta untuk mesin pencari Google"
                                                        value={data.meta_title}
                                                        onChange={(e) => setData('meta_title', e.target.value)}
                                                    />
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold d-flex align-items-center justify-content-between mb-2">
                                                        <span>Meta Description (Deskripsi SEO)</span>
                                                        <span className="fs-9 text-muted">{data.meta_description?.length || 0} / 160 Karakter</span>
                                                    </label>
                                                    <textarea
                                                        className={`form-control form-control-solid ${errors.meta_description ? 'is-invalid' : ''}`}
                                                        rows="3"
                                                        placeholder="Deskripsi meta ringkas untuk pencarian..."
                                                        value={data.meta_description}
                                                        onChange={(e) => setData('meta_description', e.target.value)}
                                                    ></textarea>
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold mb-2">Meta Keywords (Kata Kunci SEO)</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.meta_keywords ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. berita bencana, edukasi zakat, info yayasan"
                                                        value={data.meta_keywords}
                                                        onChange={(e) => setData('meta_keywords', e.target.value)}
                                                    />
                                                    <span className="fs-9 text-muted mt-1 d-block">Pisahkan kata kunci dengan koma.</span>
                                                </div>

                                                <div className="mb-4">
                                                    <label className="form-label fw-bold mb-2">Canonical URL (Opsional)</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid font-monospace ${errors.canonical_url ? 'is-invalid' : ''}`}
                                                        placeholder="https://sumber-berita-asli.com/artikel-referensi"
                                                        value={data.canonical_url}
                                                        onChange={(e) => setData('canonical_url', e.target.value)}
                                                    />
                                                    <span className="fs-9 text-muted mt-1 d-block">Isi jika artikel disadur dari media luar. Jika dikosongkan, sistem akan otomatis menggunakan URL resmi artikel ini.</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Stepper Footer Action Buttons */}
                                        <div className="d-flex flex-stack pt-8 border-top">
                                            <div className="me-2">
                                                {currentStep > 1 ? (
                                                    <button type="button" className="btn btn-lg btn-light-primary me-3" onClick={prevStep}>
                                                        <i className="ki-outline ki-arrow-left fs-3 me-1"></i>Kembali
                                                    </button>
                                                ) : (
                                                    <button type="button" className="btn btn-lg btn-light" onClick={() => setShowModal(false)}>
                                                        Batal
                                                    </button>
                                                )}
                                            </div>

                                            <div>
                                                {currentStep < 3 ? (
                                                    <button key="btn-article-step-continue" type="button" className="btn btn-lg btn-primary" onClick={nextStep}>
                                                        Lanjut <i className="ki-outline ki-arrow-right fs-3 ms-1 me-0"></i>
                                                    </button>
                                                ) : (
                                                    <button key="btn-article-step-submit" type="submit" className="btn btn-lg btn-primary" disabled={processing}>
                                                        {processing ? (
                                                            <span>Menyimpan... <span className="spinner-border spinner-border-sm align-middle ms-2"></span></span>
                                                        ) : (
                                                            <span>{editingItem ? 'Simpan Perubahan' : 'Terbitkan Artikel'} <i className="ki-outline ki-arrow-right fs-3 ms-2 me-0"></i></span>
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
