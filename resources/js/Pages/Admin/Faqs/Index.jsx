import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function FaqsIndex({ faqs = {}, categoryTags = [], filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('faqs.view') || userPermissions.includes('faqs.read');
    const canCreate = isSuperAdmin || userPermissions.includes('faqs.create');
    const canEdit = isSuperAdmin || userPermissions.includes('faqs.edit') || userPermissions.includes('faqs.update');
    const canDelete = isSuperAdmin || userPermissions.includes('faqs.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || faqs.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [expandedAnswers, setExpandedAnswers] = useState({});

    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [tagInputValue, setTagInputValue] = useState('');

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        id: '',
        question: '',
        answer: '',
        category: [],
        sort_order: 0,
        is_active: true,
    });

    const toggleExpandAnswer = (id) => {
        setExpandedAnswers((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    // Helper to safely convert category to array
    const getTagsArray = (cat) => {
        if (!cat) return [];
        if (Array.isArray(cat)) return cat;
        if (typeof cat === 'string') {
            try {
                const parsed = JSON.parse(cat);
                if (Array.isArray(parsed)) return parsed;
            } catch (e) {
                // not json
            }
            return cat.split(',').map((t) => t.trim()).filter(Boolean);
        }
        return [];
    };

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
        const hasSearchChanged = searchTerm !== (filters.search || '');

        if (hasSearchChanged) {
            setIsLoading(true);
        }

        const timer = setTimeout(() => {
            if (hasSearchChanged) {
                router.post(
                    '/dns-admin/faqs/search',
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
            '/dns-admin/faqs/search',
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
            '/dns-admin/faqs/search',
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

    const openCreateModal = () => {
        setEditingItem(null);
        clearErrors();
        reset();
        setTagInputValue('');
        setData({
            id: '',
            question: '',
            answer: '',
            category: [],
            sort_order: (faqs.total || 0) + 1,
            is_active: true,
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        clearErrors();
        setTagInputValue('');
        setData({
            id: item.id,
            question: item.question || '',
            answer: item.answer || '',
            category: getTagsArray(item.category),
            sort_order: item.sort_order ?? 0,
            is_active: Boolean(item.is_active),
        });
        setShowModal(true);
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
            window.toastr.error('Gagal menyimpan FAQ. Silakan periksa kembali inputan Anda.');
        }
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) {
            e.preventDefault();
        }

        if (!data.question || data.question.trim() === '') {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Pertanyaan wajib diisi.');
            }
            return;
        }

        if (!data.answer || data.answer.trim() === '') {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Jawaban wajib diisi.');
            }
            return;
        }

        if (editingItem) {
            router.post(`/dns-admin/faqs/${editingItem.id}`, {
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
            post('/dns-admin/faqs', {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
                onError: handleFormErrors,
            });
        }
    };

    const toggleStatus = (item) => {
        if (!canEdit) return;
        router.post(`/dns-admin/faqs/${item.id}`, {
            _method: 'put',
            question: item.question,
            answer: item.answer,
            category: item.category,
            sort_order: item.sort_order,
            is_active: !item.is_active,
        }, {
            preserveScroll: true,
        });
    };

    const promptDeleteItem = (item) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus FAQ Ini?',
                text: `Apakah Anda yakin ingin menghapus pertanyaan "${item.question}"?`,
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
        router.delete(`/dns-admin/faqs/${item.id}`, {
            onSuccess: () => {
                setItemToDelete(null);
            },
            onError: () => {
                setItemToDelete(null);
            },
        });
    };

    const openDetailModal = (item) => {
        setSelectedDetail(item);
        setShowDetailModal(true);
    };

    // Tag / Chip Input Handlers
    const handleTagKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addCurrentTag();
        } else if (e.key === 'Backspace' && !tagInputValue && data.category.length > 0) {
            removeTag(data.category.length - 1);
        }
    };

    const addCurrentTag = () => {
        const val = tagInputValue.trim();
        if (!val) return;

        const currentTags = Array.isArray(data.category) ? data.category : [];
        if (currentTags.some((t) => t.toLowerCase() === val.toLowerCase())) {
            setTagInputValue('');
            return;
        }

        setData('category', [...currentTags, val]);
        setTagInputValue('');
    };

    const removeTag = (indexToRemove) => {
        const currentTags = Array.isArray(data.category) ? data.category : [];
        setData('category', currentTags.filter((_, idx) => idx !== indexToRemove));
    };

    const itemsList = faqs.data || [];

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Pertanyaan
        </button>
    ) : null;

    return (
        <AdminLayout
            title="Kelola Tanya Jawab (FAQ)"
            breadcrumbs={[{ label: 'Konten' }, { label: 'Tanya Jawab (FAQ)' }]}
            actions={actions}
        >
            <Head title="Kelola Tanya Jawab (FAQ) - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Header Search */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {faqs.total || 0} Pertanyaan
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
                            placeholder="Cari Pertanyaan / Jawaban..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat FAQ...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-350px">PERTANYAAN & JAWABAN</th>
                                    <th className="min-w-180px">TOPIK / TAG LABEL</th>
                                    <th className="min-w-80px text-center">URUTAN</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (faqs.from || 1) + index;
                                        const tags = getTagsArray(item.category);
                                        const isExpanded = Boolean(expandedAnswers[item.id]);
                                        const isLongAnswer = item.answer && item.answer.length > 130;

                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Question & Answer with Read More Toggle */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span
                                                            className="fw-bold fs-6 text-gray-900 mb-1 cursor-pointer hover-text-primary"
                                                            onClick={() => openDetailModal(item)}
                                                            title="Lihat Detail FAQ"
                                                        >
                                                            {item.question}
                                                        </span>
                                                        <div className="text-gray-600 fs-7" style={{ whiteSpace: 'pre-line' }}>
                                                            {isLongAnswer && !isExpanded ? (
                                                                <>
                                                                    <span>{item.answer.substring(0, 130)}...</span>
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-link btn-color-primary p-0 ms-2 fs-8 fw-bold text-decoration-none"
                                                                        onClick={() => toggleExpandAnswer(item.id)}
                                                                    >
                                                                        Selengkapnya
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <span>{item.answer}</span>
                                                                    {isLongAnswer && (
                                                                        <button
                                                                            type="button"
                                                                            className="btn btn-link btn-color-primary p-0 ms-2 fs-8 fw-bold text-decoration-none"
                                                                            onClick={() => toggleExpandAnswer(item.id)}
                                                                        >
                                                                            Sembunyikan
                                                                        </button>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Topik / Tag Labels */}
                                                <td>
                                                    {tags.length > 0 ? (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {tags.map((tag, tIdx) => (
                                                                <span
                                                                    key={tIdx}
                                                                    className="badge badge-light-primary text-primary fw-semibold fs-8 px-2 py-1 rounded-pill"
                                                                >
                                                                    #{tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted fs-8 fstyle-italic">-</span>
                                                    )}
                                                </td>

                                                {/* Sort Order */}
                                                <td className="text-center">
                                                    <span className="badge badge-light-secondary font-monospace fw-bold fs-7 px-3 py-1 rounded-pill">
                                                        {item.sort_order ?? index + 1}
                                                    </span>
                                                </td>

                                                {/* Status Pill */}
                                                <td>
                                                    {item.is_active ? (
                                                        <span
                                                            className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill cursor-pointer"
                                                            onClick={() => toggleStatus(item)}
                                                            title={canEdit ? 'Klik untuk non-aktifkan' : ''}
                                                        >
                                                            Aktif
                                                        </span>
                                                    ) : (
                                                        <span
                                                            className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill cursor-pointer"
                                                            onClick={() => toggleStatus(item)}
                                                            title={canEdit ? 'Klik untuk aktifkan' : ''}
                                                        >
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
                                                            title="Detail FAQ"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit FAQ"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus FAQ"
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
                                            Belum ada data tanya jawab (FAQ). Klik tombol <strong>Tambah Pertanyaan</strong> untuk membuat FAQ baru.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Footer Bar & Pagination */}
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
                            Showing {faqs.from || 0} to {faqs.to || 0} of {faqs.total || 0} records
                        </span>
                    </div>

                    {faqs.links && faqs.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {faqs.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === faqs.links.length - 1;

                                return (
                                    <li key={key} className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}>
                                        <button
                                            type="button"
                                            onClick={(e) => handlePageClick(e, link.url)}
                                            disabled={!link.url}
                                            className={`page-link rounded-circle border-0 fs-7 d-flex align-items-center justify-content-center ${
                                                link.active ? 'bg-primary text-white fw-bold' : 'text-gray-700 hover-bg-light'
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
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-message-question fs-2 text-primary me-2"></i>
                                    Detail Tanya Jawab (FAQ)
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5 px-6">
                                <div className="table-responsive rounded-3 border border-gray-200 mb-4">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <tbody>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted w-180px">Pertanyaan</td>
                                                <td className="pe-4 fw-bold text-gray-900 fs-6">{selectedDetail.question}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted align-top">Jawaban</td>
                                                <td className="pe-4 text-gray-800" style={{ whiteSpace: 'pre-line' }}>{selectedDetail.answer}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Topik / Tag Label</td>
                                                <td className="pe-4">
                                                    {getTagsArray(selectedDetail.category).length > 0 ? (
                                                        <div className="d-flex flex-wrap gap-1">
                                                            {getTagsArray(selectedDetail.category).map((tag, idx) => (
                                                                <span key={idx} className="badge badge-light-primary text-primary fw-semibold fs-8 px-2 py-1 rounded-pill">
                                                                    #{tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted fs-8">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Nomor Urutan</td>
                                                <td className="pe-4 fw-semibold text-gray-800">{selectedDetail.sort_order ?? 0}</td>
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
                            <div className="modal-footer border-top py-3 px-6 justify-content-end">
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
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content rounded-4 border-0 text-center p-6">
                            <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger mx-auto mb-4 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-trash fs-1 text-danger"></i>
                            </div>
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus FAQ Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus pertanyaan <strong>{itemToDelete.question}</strong>?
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

            {/* Create / Edit Modal */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingItem ? 'Edit Pertanyaan FAQ' : 'Tambah Pertanyaan FAQ Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* Pertanyaan */}
                                    <div className="mb-6">
                                        <label className="form-label fw-bold text-gray-800 required">Pertanyaan (Question)</label>
                                        <input
                                            type="text"
                                            className={`form-control form-control-solid ${errors.question ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Bagaimana cara melakukan konfirmasi transfer donasi?"
                                            value={data.question}
                                            onChange={(e) => setData('question', e.target.value)}
                                            required
                                        />
                                        {errors.question && <div className="invalid-feedback">{errors.question}</div>}
                                    </div>

                                    {/* Jawaban */}
                                    <div className="mb-6">
                                        <label className="form-label fw-bold text-gray-800 required">Jawaban (Answer)</label>
                                        <textarea
                                            className={`form-control form-control-solid ${errors.answer ? 'is-invalid' : ''}`}
                                            rows="5"
                                            placeholder="Tuliskan jawaban yang lengkap, jelas, dan informatif..."
                                            value={data.answer}
                                            onChange={(e) => setData('answer', e.target.value)}
                                            required
                                        ></textarea>
                                        {errors.answer && <div className="invalid-feedback">{errors.answer}</div>}
                                    </div>

                                    {/* Interactive Chip / Tag Input for Topik / Tag Label */}
                                    <div className="mb-6">
                                        <label className="form-label fw-bold text-gray-800 d-flex align-items-center justify-content-between">
                                            <span>Topik / Tag Label</span>
                                            <span className="fs-9 text-muted fw-normal">Tekan Enter untuk membuat tag</span>
                                        </label>

                                        <div className="form-control form-control-solid rounded-3 d-flex flex-wrap align-items-center gap-2 p-3 min-h-50px">
                                            {Array.isArray(data.category) && data.category.map((tag, idx) => (
                                                <span
                                                    key={idx}
                                                    className="badge badge-light-primary text-primary fw-bold fs-7 px-3 py-2 rounded-pill d-inline-flex align-items-center gap-2"
                                                >
                                                    <span>#{tag}</span>
                                                    <button
                                                        type="button"
                                                        className="btn btn-icon btn-sm btn-active-light-danger rounded-circle p-0 w-16px h-16px border-0 bg-transparent text-gray-500 hover-text-danger d-inline-flex align-items-center justify-content-center"
                                                        onClick={() => removeTag(idx)}
                                                        title={`Hapus tag "${tag}"`}
                                                    >
                                                        <i className="ki-outline ki-cross fs-8"></i>
                                                    </button>
                                                </span>
                                            ))}

                                            <div className="d-flex align-items-center flex-grow-1 min-w-150px">
                                                <input
                                                    type="text"
                                                    className="border-0 bg-transparent p-1 fs-7 text-gray-800 w-100"
                                                    placeholder={data.category && data.category.length > 0 ? "Ketik topik lalu Enter..." : "Ketik topik lalu tekan Enter (misal: Donasi, Zakat)..."}
                                                    value={tagInputValue}
                                                    onChange={(e) => setTagInputValue(e.target.value)}
                                                    onKeyDown={handleTagKeyDown}
                                                    style={{ outline: 'none' }}
                                                />
                                            </div>

                                            {tagInputValue.trim() && (
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-light-primary rounded-pill py-1 px-3 fs-8 fw-bold"
                                                    onClick={addCurrentTag}
                                                >
                                                    <i className="ki-outline ki-plus fs-8 me-1"></i> Tambah
                                                </button>
                                            )}
                                        </div>

                                        <div className="d-flex align-items-center justify-content-between mt-2">
                                            <span className="text-muted fs-8">
                                                Gunakan tag untuk mengelompokkan pertanyaan donatur (contoh: <strong>Donasi</strong>, <strong>Transfer Bank</strong>, <strong>Akun</strong>).
                                            </span>
                                            {data.category && data.category.length > 0 && (
                                                <span className="badge badge-light fs-9 text-gray-600">{data.category.length} Tag aktif</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Sort Order & Active Switch */}
                                    <div className="row g-4 align-items-center">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Nomor Urutan Tampil (Sort Order)</label>
                                            <input
                                                type="number"
                                                className="form-control form-control-solid"
                                                value={data.sort_order}
                                                onChange={(e) => setData('sort_order', parseInt(e.target.value, 10) || 0)}
                                                min="0"
                                            />
                                            <span className="text-muted fs-8 mt-1 d-block">Urutan kecil tampil lebih awal (1, 2, 3...).</span>
                                        </div>

                                        <div className="col-md-6 pt-md-6">
                                            <div className="form-check form-switch form-check-custom form-check-solid form-check-success">
                                                <input
                                                    className="form-check-input h-25px w-45px cursor-pointer"
                                                    type="checkbox"
                                                    id="faq_is_active_toggle"
                                                    checked={Boolean(data.is_active)}
                                                    onChange={(e) => setData('is_active', e.target.checked)}
                                                />
                                                <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="faq_is_active_toggle">
                                                    Status Aktif (Tampilkan di Publik)
                                                </label>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer border-top py-3 px-6 justify-content-end">
                                    <button
                                        type="button"
                                        className="btn btn-light rounded-pill px-5 fw-bold me-2"
                                        onClick={() => setShowModal(false)}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary rounded-pill px-6 fw-bold"
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <span>Memproses... <span className="spinner-border spinner-border-sm align-middle ms-2"></span></span>
                                        ) : (
                                            <span>{editingItem ? 'Simpan Perubahan' : 'Simpan Pertanyaan'} <i className="ki-outline ki-check fs-3 ms-2 me-0"></i></span>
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
