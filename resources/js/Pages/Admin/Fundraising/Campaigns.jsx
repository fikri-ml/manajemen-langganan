import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import QuillEditor from '../../../Components/QuillEditor';
import {
    formatRupiah,
    formatCurrency,
    formatCurrencyInput,
    parseCurrencyInput,
    compressImageClientSide,
} from '../../../Utils/general';

export default function Campaigns({
    campaigns = {},
    fundCategories = [],
    contentCategories = [],
    filters = {}
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('campaigns.view') || userPermissions.includes('campaigns.read');
    const canCreate = isSuperAdmin || userPermissions.includes('campaigns.create');
    const canEdit = isSuperAdmin || userPermissions.includes('campaigns.edit') || userPermissions.includes('campaigns.update');
    const canDelete = isSuperAdmin || userPermissions.includes('campaigns.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'All');
    const [typeFilter, setTypeFilter] = useState(filters.type || 'All');
    const [perPage, setPerPage] = useState(filters.per_page || campaigns.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [currentStep, setCurrentStep] = useState(1);
    const [editingItem, setEditingItem] = useState(null);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [thumbnailPreview, setThumbnailPreview] = useState(null);

    const defaultPresetOptions = [
        { label: 'Paket Hemat', amount: 10000 },
        { label: 'Paket Bahagia', amount: 20000 },
        { label: 'Paket Kaya', amount: 1000000 },
        { label: 'Paket Have', amount: 2000000 },
    ];

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        id: '',
        title: '',
        slug: '',
        campaign_type: 'TIMED',
        fund_category_id: '',
        content_category_id: '',
        target_amount: 0,
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        min_donation: 10000,
        max_donation: '',
        donation_presets: defaultPresetOptions,
        thumbnail: null,
        description: '',
        story: '',
        status: 'DRAFT',
        is_featured: false,
        meta_title: '',
        meta_description: '',
        meta_keywords: '',
    });

    // Toastr Notification Handler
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

    // Auto Search & Filter with 350ms Debounce
    useEffect(() => {
        if (
            searchTerm !== (filters.search || '') ||
            statusFilter !== (filters.status || 'All') ||
            typeFilter !== (filters.type || 'All')
        ) {
            setIsLoading(true);
        }
        const timer = setTimeout(() => {
            if (
                searchTerm !== (filters.search || '') ||
                statusFilter !== (filters.status || 'All') ||
                typeFilter !== (filters.type || 'All')
            ) {
                router.post(
                    '/dns-admin/campaigns/search',
                    { search: searchTerm, status: statusFilter, type: typeFilter, per_page: perPage, page: 1 },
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
    }, [searchTerm, statusFilter, typeFilter]);

    const handlePerPageChange = (e) => {
        const newPerPage = parseInt(e.target.value, 10);
        setPerPage(newPerPage);
        setIsLoading(true);
        router.post(
            '/dns-admin/campaigns/search',
            { search: searchTerm, status: statusFilter, type: typeFilter, per_page: newPerPage, page: 1 },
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
            '/dns-admin/campaigns/search',
            {
                search: searchTerm,
                status: statusFilter,
                type: typeFilter,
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

    const handleTitleChange = (e) => {
        const val = e.target.value;
        setData((prev) => ({
            ...prev,
            title: val,
            slug: editingItem ? prev.slug : slugify(val),
            meta_title: prev.meta_title ? prev.meta_title : val,
        }));
    };



    const handleThumbnailFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            const MAX_SIZE = 2 * 1024 * 1024; // 2MB
            if (file.size > MAX_SIZE) {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.error('Ukuran file banner / creative image tidak boleh lebih dari 2 MB.');
                } else {
                    alert('Ukuran file banner / creative image tidak boleh lebih dari 2 MB.');
                }
                e.target.value = '';
                return;
            }

            try {
                const compressedFile = await compressImageClientSide(file, 1200, 0.85);
                if (compressedFile.size > MAX_SIZE) {
                    if (typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error('Ukuran file banner / creative image setelah kompresi masih melebihi 2 MB.');
                    } else {
                        alert('Ukuran file banner / creative image setelah kompresi masih melebihi 2 MB.');
                    }
                    e.target.value = '';
                    return;
                }
                setData('thumbnail', compressedFile);
                setThumbnailPreview(URL.createObjectURL(compressedFile));
            } catch (err) {
                setData('thumbnail', file);
                setThumbnailPreview(URL.createObjectURL(file));
            }
        }
    };

    const clearThumbnail = () => {
        setData('thumbnail', null);
        setThumbnailPreview(null);
    };

    // Handlers for Donation Presets
    const addPreset = () => {
        setData('donation_presets', [...(data.donation_presets || []), { label: '', amount: 50000 }]);
    };

    const updatePreset = (index, field, value) => {
        const updated = [...(data.donation_presets || [])];
        updated[index] = { ...updated[index], [field]: value };
        setData('donation_presets', updated);
    };

    const removePreset = (index) => {
        const updated = [...(data.donation_presets || [])];
        updated.splice(index, 1);
        setData('donation_presets', updated);
    };

    const openCreateModal = () => {
        setEditingItem(null);
        setCurrentStep(1);
        reset();
        clearErrors();
        setThumbnailPreview(null);
        setData({
            id: '',
            title: '',
            slug: '',
            campaign_type: 'TIMED',
            fund_category_id: fundCategories.length > 0 ? fundCategories[0].id : '',
            content_category_id: contentCategories.length > 0 ? contentCategories[0].id : '',
            target_amount: 10000000,
            start_date: new Date().toISOString().split('T')[0],
            end_date: '',
            min_donation: 10000,
            max_donation: '',
            donation_presets: defaultPresetOptions,
            thumbnail: null,
            description: '',
            story: '',
            status: 'DRAFT',
            is_featured: false,
            meta_title: '',
            meta_description: '',
            meta_keywords: '',
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        setEditingItem(item);
        setCurrentStep(1);
        clearErrors();

        let presets = defaultPresetOptions;
        if (item.donation_presets !== undefined && item.donation_presets !== null && Array.isArray(item.donation_presets)) {
            presets = item.donation_presets;
        }

        setData({
            id: item.id,
            title: item.title || '',
            slug: item.slug || '',
            campaign_type: item.campaign_type || 'TIMED',
            fund_category_id: item.fund_category_id || '',
            content_category_id: item.content_category_id || '',
            target_amount: item.target_amount || 0,
            start_date: item.start_date || '',
            end_date: item.end_date || '',
            min_donation: item.min_donation || 10000,
            max_donation: item.max_donation || '',
            donation_presets: presets,
            thumbnail: item.thumbnail || null,
            description: item.description || '',
            story: item.story || '',
            status: item.status || 'DRAFT',
            is_featured: Boolean(item.is_featured),
            meta_title: item.meta_title || '',
            meta_description: item.meta_description || '',
            meta_keywords: item.meta_keywords || '',
        });

        if (item.thumbnail) {
            const imgUrl = item.thumbnail.startsWith('/') ? item.thumbnail : '/storage/' + item.thumbnail;
            setThumbnailPreview(imgUrl);
        } else {
            setThumbnailPreview(null);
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
                    window.toastr.warning('Judul campaign wajib diisi terlebih dahulu.');
                }
                return;
            }
        }
        if (currentStep === 2 && data.campaign_type === 'TIMED' && !data.end_date) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Tanggal selesai wajib diisi.');
            }
            return;
        }
        if (currentStep < 4) {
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
                const firstKey = Object.keys(errs)[0];
                if (firstKey && errs[firstKey]) {
                    window.toastr.error(errs[firstKey]);
                    return;
                }
            }
            window.toastr.error('Gagal menyimpan campaign. Silakan periksa kembali form input Anda.');
        }
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) {
            e.preventDefault();
        }

        // Prevent accidental submission from earlier steps
        if (currentStep !== 4) {
            return;
        }

        if (!data.title || data.title.trim() === '') {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Judul campaign wajib diisi.');
            }
            setCurrentStep(1);
            return;
        }

        if (data.campaign_type === 'TIMED' && !data.end_date) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Tanggal selesai wajib diisi untuk campaign dengan batas waktu.');
            }
            setCurrentStep(2);
            return;
        }

        if (editingItem) {
            router.post(`/dns-admin/campaigns/${editingItem.id}`, {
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
            post('/dns-admin/campaigns', {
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
                title: 'Hapus Campaign Ini?',
                text: `Apakah Anda yakin ingin menghapus campaign "${item.title}"?`,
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
            if (confirm(`Hapus campaign "${item.title}"?`)) {
                performDelete(item);
            }
        }
    };

    const performDelete = (item) => {
        router.delete(`/dns-admin/campaigns/${item.id}`);
    };

    const renderThumbnail = (thumbStr, titleStr, aspect = 'table') => {
        const imgSrc = thumbStr
            ? (thumbStr.startsWith('blob:') || thumbStr.startsWith('data:')
                ? thumbStr
                : (thumbStr.startsWith('/') ? thumbStr : '/storage/' + thumbStr))
            : null;

        if (aspect === 'detail') {
            if (!imgSrc) {
                return (
                    <div className="w-100 h-200px rounded-4 bg-light-primary text-primary d-flex flex-column align-items-center justify-content-center border border-gray-200 mb-4">
                        <i className="ki-outline ki-picture fs-3x text-primary mb-2"></i>
                        <span className="fs-7 fw-semibold text-muted">Tanpa Banner Image</span>
                    </div>
                );
            }
            return (
                <div className="w-100 h-200px rounded-4 overflow-hidden border border-gray-200 mb-4 bg-light shadow-sm">
                    <img src={imgSrc} alt={titleStr} className="w-100 h-100" style={{ objectFit: 'cover' }} />
                </div>
            );
        }

        // Table List Aspect (Landscape 16:9 ~ 84px x 48px)
        if (!imgSrc) {
            return (
                <div
                    className="rounded-3 bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center flex-shrink-0 border border-gray-200"
                    style={{ width: '84px', height: '48px' }}
                >
                    <i className="ki-outline ki-heart fs-3 text-primary"></i>
                </div>
            );
        }

        return (
            <div className="rounded-3 me-3 overflow-hidden border border-gray-200 flex-shrink-0 shadow-sm" style={{ width: '84px', height: '48px' }}>
                <img src={imgSrc} alt={titleStr} style={{ width: '84px', height: '48px', objectFit: 'cover' }} />
            </div>
        );
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'PUBLISHED':
                return <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-check-circle fs-8 me-1 text-success"></i> Published</span>;
            case 'DRAFT':
                return <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-document fs-8 me-1 text-gray-600"></i> Draft</span>;
            case 'PAUSED':
                return <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-time fs-8 me-1 text-warning"></i> Paused</span>;
            case 'COMPLETED':
                return <span className="badge badge-light-info text-info fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-verify fs-8 me-1 text-info"></i> Selesai</span>;
            default:
                return <span className="badge badge-light-dark text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill">{status}</span>;
        }
    };

    const getTypeBadge = (type) => {
        if (type === 'OPEN_GOAL') {
            return (
                <span className="badge badge-light-primary text-primary fw-bold fs-8 px-2 py-1 me-1">
                    <i className="ki-outline ki-infinite fs-8 me-1 text-primary"></i> Open Goal
                </span>
            );
        }
        return (
            <span className="badge badge-light-info text-info fw-bold fs-8 px-2 py-1 me-1">
                <i className="ki-outline ki-calendar fs-8 me-1 text-info"></i> Batas Waktu
            </span>
        );
    };

    const getDaysInfo = (startDateStr, endDateStr) => {
        if (!endDateStr) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const end = new Date(endDateStr);
        end.setHours(0, 0, 0, 0);

        const diffMs = end - today;
        const remainingDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        let totalDays = null;
        if (startDateStr) {
            const start = new Date(startDateStr);
            start.setHours(0, 0, 0, 0);
            const totalMs = end - start;
            totalDays = Math.max(1, Math.ceil(totalMs / (1000 * 60 * 60 * 24)));
        }

        return {
            remainingDays,
            totalDays,
            isExpired: remainingDays < 0,
            isToday: remainingDays === 0,
        };
    };

    const renderDaysBadge = (daysInfo, isDetail = false) => {
        if (!daysInfo) return null;
        const textSize = isDetail ? 'fs-8' : 'fs-9';
        const padding = isDetail ? 'px-2 py-1 me-2' : 'px-2 py-1 w-fit-content';

        if (daysInfo.isExpired) {
            return (
                <span className={`badge badge-light-danger text-danger fw-bold ${textSize} ${padding} rounded-pill`}>
                    <i className={`ki-outline ki-cross-circle ${textSize} me-1 text-danger`}></i> Selesai ({Math.abs(daysInfo.remainingDays)} hari lalu)
                </span>
            );
        }

        if (daysInfo.remainingDays <= 5) {
            return (
                <span className={`badge badge-light-danger text-danger fw-bold ${textSize} ${padding} rounded-pill`}>
                    <i className={`ki-outline ki-time ${textSize} me-1 text-danger`}></i> Sisa {daysInfo.remainingDays} Hari
                    {daysInfo.totalDays ? ` (${daysInfo.totalDays} Hari)` : ''}
                </span>
            );
        }

        return (
            <span className={`badge badge-light-success text-success fw-bold ${textSize} ${padding} rounded-pill`}>
                <i className={`ki-outline ki-time ${textSize} me-1 text-success`}></i> Sisa {daysInfo.remainingDays} Hari
                {daysInfo.totalDays ? ` (${daysInfo.totalDays} Hari)` : ''}
            </span>
        );
    };


    const actions = (
        <div className="d-flex align-items-center gap-2">
            {canCreate && (
                <button className="btn btn-flex btn-primary h-40px fs-7 fw-bold" onClick={openCreateModal}>
                    <i className="ki-outline ki-plus fs-6 me-1"></i> New Campaign
                </button>
            )}
        </div>
    );

    const itemsList = campaigns.data || [];

    // Calculate Summary Stats
    const totalCount = campaigns.total || itemsList.length;
    const timedCount = itemsList.filter(c => c.campaign_type === 'TIMED').length;
    const openGoalCount = itemsList.filter(c => c.campaign_type === 'OPEN_GOAL').length;
    const totalCollected = itemsList.reduce((acc, curr) => acc + (parseFloat(curr.collected_amount) || 0), 0);

    return (
        <AdminLayout
            title="Kelola Campaign Donasi"
            breadcrumbs={[{ label: 'Fundraising', link: '#' }, { label: 'Campaign Donasi' }]}
            actions={actions}
        >
            <Head title="Kelola Campaign Donasi - OpenDonasi Admin" />

            {/* Top Summary Widgets */}
            <div className="row g-4 mb-6">
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-heart fs-1 text-primary"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Total Campaign</span>
                                <span className="fw-bolder fs-3 text-gray-900">{totalCount}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-info text-info me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-calendar fs-1 text-info"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Dengan Batas Waktu</span>
                                <span className="fw-bolder fs-3 text-gray-900">{timedCount}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-purple text-primary me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-infinite fs-1 text-primary"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Open Goal</span>
                                <span className="fw-bolder fs-3 text-gray-900">{openGoalCount}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-success text-success me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-wallet fs-1 text-success"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Dana Terkumpul</span>
                                <span className="fw-bolder fs-4 text-success">{formatCurrency(totalCollected)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Table Card */}
            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search & Filter Header */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {campaigns.total || 0} Records
                        </span>

                        {/* Filter Status */}
                        <select
                            className="form-select form-select-solid form-select-sm rounded-pill border-0 bg-light text-gray-700 fw-bold w-150px"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">Semua Status</option>
                            <option value="PUBLISHED">Published</option>
                            <option value="DRAFT">Draft</option>
                            <option value="PAUSED">Paused</option>
                            <option value="COMPLETED">Completed</option>
                        </select>

                        {/* Filter Jenis Campaign */}
                        <select
                            className="form-select form-select-solid form-select-sm rounded-pill border-0 bg-light text-gray-700 fw-bold w-175px"
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                        >
                            <option value="All">Semua Jenis</option>
                            <option value="TIMED">Batas Waktu</option>
                            <option value="OPEN_GOAL">Open Goal</option>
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
                            placeholder="Cari campaign..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table Body */}
                <div className="card-body p-0 position-relative">
                    {isLoading && (
                        <div
                            className="position-absolute top-0 bottom-0 start-0 end-0 bg-white bg-opacity-75 d-flex align-items-center justify-content-center"
                            style={{ zIndex: 10, minHeight: '150px' }}
                        >
                            <div className="d-flex align-items-center gap-3 bg-body shadow-sm px-5 py-3 rounded-pill border border-gray-200">
                                <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                <span className="text-gray-800 fw-bold fs-7">Memuat campaign...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-250px">CAMPAIGN</th>
                                    <th className="min-w-160px">KATEGORI</th>
                                    <th className="min-w-200px">PROGRES TERKUMPUL</th>
                                    <th className="min-w-160px">BATAS WAKTU</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (campaigns.from || 1) + index;
                                        const target = parseFloat(item.target_amount) || 0;
                                        const collected = parseFloat(item.collected_amount) || 0;
                                        const percent = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;

                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Campaign Thumbnail & Title */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        {renderThumbnail(item.thumbnail, item.title)}
                                                        <div className="d-flex flex-column">
                                                            <div className="d-flex align-items-center gap-1 mb-1">
                                                                {getTypeBadge(item.campaign_type)}
                                                                {item.is_featured && (
                                                                    <span className="badge badge-light-warning text-warning fw-bold fs-9 px-2 py-0" title="Featured Campaign">
                                                                        <i className="ki-outline ki-star fs-9 text-warning"></i> Unggulan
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

                                                {/* Categories */}
                                                <td>
                                                    <div className="d-flex flex-column gap-1">
                                                        {item.fund_category && (
                                                            <span className="badge badge-light-primary text-primary fw-semibold fs-8 w-fit-content">
                                                                <i className="ki-outline ki-dollar fs-8 me-1"></i> {item.fund_category.name}
                                                            </span>
                                                        )}
                                                        {item.content_category && (
                                                            <span className="badge badge-light-info text-info fw-semibold fs-8 w-fit-content">
                                                                <i className="ki-outline ki-tag fs-8 me-1"></i> {item.content_category.name}
                                                            </span>
                                                        )}
                                                        {!item.fund_category && !item.content_category && (
                                                            <span className="text-muted fs-8">-</span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Progress & Target */}
                                                <td style={{ minWidth: '180px' }}>
                                                    <div className="d-flex align-items-center justify-content-between fs-8 mb-1">
                                                        <span className="fw-bold text-gray-800">{formatCurrency(collected)}</span>
                                                        {item.campaign_type === 'TIMED' || target > 0 ? (
                                                            <span className="text-primary fw-bold">{percent}%</span>
                                                        ) : (
                                                            <span className="text-muted fs-9">Open Target</span>
                                                        )}
                                                    </div>
                                                    {(item.campaign_type === 'TIMED' || target > 0) && (
                                                        <div className="progress h-6px bg-light-primary rounded-pill mb-1">
                                                            <div className="progress-bar bg-primary rounded-pill" style={{ width: `${percent}%` }}></div>
                                                        </div>
                                                    )}
                                                    <div className="d-flex align-items-center justify-content-between fs-9 text-muted">
                                                        <span>
                                                            {target > 0 ? `Target: ${formatCurrency(target)}` : 'Tanpa Target Nominal'}
                                                        </span>
                                                        <span className="fw-semibold text-gray-700">
                                                            <i className="ki-outline ki-people fs-9 me-1"></i>{item.donors_count || 0} Donatur
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Batas Waktu */}
                                                <td>
                                                    {item.campaign_type === 'OPEN_GOAL' ? (
                                                        <span className="badge badge-light-primary text-primary fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            <i className="ki-outline ki-infinite fs-8 me-1 text-primary"></i> Tanpa Batas Waktu
                                                        </span>
                                                    ) : (
                                                        <div className="d-flex flex-column gap-1">
                                                            <span className="fs-8 fw-semibold text-gray-800">
                                                                <i className="ki-outline ki-calendar fs-8 me-1 text-muted"></i>
                                                                {item.start_date || '-'} s/d {item.end_date || 'Berjalan'}
                                                            </span>
                                                            {renderDaysBadge(getDaysInfo(item.start_date, item.end_date))}
                                                        </div>
                                                    )}
                                                </td>

                                                {/* Status */}
                                                <td>
                                                    {getStatusBadge(item.status)}
                                                </td>

                                                {/* Actions */}
                                                <td className="pe-6 text-end">
                                                    <div className="d-flex align-items-center justify-content-end gap-1">
                                                        <button
                                                            onClick={() => openDetailModal(item)}
                                                            className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                                            title="Detail Campaign"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Campaign"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Campaign"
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
                                        <td colSpan="7" className="text-center py-8 text-muted fs-6">
                                            Belum ada data campaign donasi. Klik tombol <strong>New Campaign</strong> untuk membuat campaign pertama.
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
                            Showing {campaigns.from || 0} to {campaigns.to || 0} of {campaigns.total || 0} records
                        </span>
                    </div>

                    {campaigns.links && campaigns.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {campaigns.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === campaigns.links.length - 1;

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

            {/* --- METRONIC 8 CREATE / EDIT CAMPAIGN MODAL (kt_modal_create_campaign) --- */}
            {showModal && (
                <div className="modal fade show d-block" id="kt_modal_create_campaign" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl">
                        <div className="modal-content rounded-4 border-0 shadow-lg">
                            {/* Modal Header */}
                            <div className="modal-header py-5 px-6 d-flex justify-content-between border-bottom">
                                <h3 className="fw-bolder text-gray-900 m-0 d-flex align-items-center">
                                    <i className="ki-outline ki-heart fs-1 text-primary me-3"></i>
                                    {editingItem ? 'Edit Campaign Donasi' : 'Create Campaign'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            {/* Modal Body with Metronic Stepper Links */}
                            <div className="modal-body px-6 py-5">
                                <div className="stepper stepper-links d-flex flex-column" id="kt_modal_create_campaign_stepper">
                                    {/* Stepper Navigation Header */}
                                    <div className="stepper-nav justify-content-center py-2 mb-6 border-bottom pb-4 flex-wrap gap-2">
                                        {[
                                            { step: 1, label: 'Campaign Details' },
                                            { step: 2, label: 'Goal & Nominal Presets' },
                                            { step: 3, label: 'Creative Uploads' },
                                            { step: 4, label: 'SEO Optimization' },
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
                                    <form className="w-100 pt-2 pb-4" id="kt_modal_create_campaign_stepper_form" onSubmit={handleSubmit}>

                                        {/* STEP 1: Campaign Details */}
                                        {currentStep === 1 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-8">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900">
                                                        Setup Campaign Details
                                                        <span className="ms-2" title="Informasi nama dan pengelompokan campaign">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-6">
                                                        Masukkan nama campaign, slug URL, dan status publikasi.
                                                    </div>
                                                </div>

                                                <div className="mb-8 fv-row">
                                                    <label className="required form-label mb-3 fw-bold">Campaign Name / Judul</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.title ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. Tanggap Darurat Bencana Banjir Demak"
                                                        value={data.title}
                                                        onChange={handleTitleChange}
                                                        required
                                                    />
                                                    {errors.title && <div className="invalid-feedback">{errors.title}</div>}
                                                </div>

                                                <div className="row g-4 mb-8">
                                                    <div className="col-md-7">
                                                        <label className="form-label fw-bold mb-2">URL Slug</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fs-8 text-muted">/campaign/</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.slug ? 'is-invalid' : ''}`}
                                                                placeholder="judul-campaign"
                                                                value={data.slug}
                                                                onChange={(e) => setData('slug', e.target.value)}
                                                            />
                                                        </div>
                                                        {errors.slug && <div className="text-danger fs-8 mt-1">{errors.slug}</div>}
                                                    </div>

                                                    <div className="col-md-5">
                                                        <label className="form-label fw-bold mb-2">Status Publikasi</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.status ? 'is-invalid' : ''}`}
                                                            value={data.status}
                                                            onChange={(e) => setData('status', e.target.value)}
                                                        >
                                                            <option value="DRAFT">Draft</option>
                                                            <option value="PUBLISHED">Published</option>
                                                            <option value="PAUSED">Paused</option>
                                                            <option value="COMPLETED">Completed</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="mb-8">
                                                    <div className="form-check form-switch form-check-custom form-check-solid">
                                                        <input
                                                            className="form-check-input h-25px w-45px"
                                                            type="checkbox"
                                                            id="kt_modal_create_campaign_is_featured"
                                                            checked={data.is_featured}
                                                            onChange={(e) => setData('is_featured', e.target.checked)}
                                                        />
                                                        <label className="form-check-label fw-bold text-gray-800 ms-3" htmlFor="kt_modal_create_campaign_is_featured">
                                                            Set as Urgent Campaign
                                                        </label>
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-5">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold mb-2">Kategori Dana</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.fund_category_id ? 'is-invalid' : ''}`}
                                                            value={data.fund_category_id}
                                                            onChange={(e) => setData('fund_category_id', e.target.value)}
                                                        >
                                                            <option value="">-- Pilih Kategori Dana --</option>
                                                            {fundCategories
                                                                .filter((fc) => !fc.fund_type_id || fc.fund_type_id === 'SEDEKAH')
                                                                .map((fc) => (
                                                                    <option key={fc.id} value={fc.id}>
                                                                        {fc.name}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold mb-2">Kategori Konten</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.content_category_id ? 'is-invalid' : ''}`}
                                                            value={data.content_category_id}
                                                            onChange={(e) => setData('content_category_id', e.target.value)}
                                                        >
                                                            <option value="">-- Pilih Kategori Konten --</option>
                                                            {contentCategories
                                                                .filter((cc) => cc.type === 'campaign')
                                                                .map((cc) => (
                                                                    <option key={cc.id} value={cc.id}>
                                                                        {cc.name}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>
                                                </div>
                                                {/* Campaign Banner / Creative Image Upload */}
                                                <div className="fv-row mb-8">
                                                    <label className="d-block fw-semibold fs-6 mb-3">
                                                        <span>Campaign Banner / Creative Image</span>
                                                    </label>

                                                    <div className="d-flex flex-column flex-sm-row align-items-start gap-4">
                                                        {thumbnailPreview ? (
                                                            <div className="position-relative">
                                                                <img
                                                                    src={thumbnailPreview}
                                                                    alt="Preview Banner"
                                                                    className="rounded-3 border border-gray-300 shadow-sm"
                                                                    style={{ width: '260px', height: '146px', objectFit: 'cover' }}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-icon btn-circle btn-active-color-primary w-25px h-25px bg-body shadow position-absolute top-0 end-0 translate-middle"
                                                                    onClick={clearThumbnail}
                                                                    title="Remove Banner"
                                                                >
                                                                    <i className="ki-outline ki-cross fs-4"></i>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div
                                                                className="border border-dashed border-gray-400 rounded-3 p-4 text-center d-flex flex-column align-items-center justify-content-center bg-light"
                                                                style={{ width: '260px', height: '146px' }}
                                                            >
                                                                <i className="ki-outline ki-picture fs-2x text-gray-400 mb-1"></i>
                                                                <span className="fs-8 text-muted fw-semibold">Pilih Banner Landscape (16:9)</span>
                                                            </div>
                                                        )}

                                                        <div className="flex-grow-1 w-100">
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                className="form-control form-control-lg form-control-solid"
                                                                onChange={handleThumbnailFileChange}
                                                            />
                                                            <div className="form-text mt-2">
                                                                Format gambar akan dikompresi otomatis ke <strong>.WebP</strong> (super ringan ~30KB) sebelum di-upload ke server.
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 2: Goal, Duration & Donation Presets */}
                                        {currentStep === 2 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900">
                                                        Goal & Donation Presets Configuration
                                                        <span className="ms-2" title="Pengaturan target dan nominal pilihan donasi">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-6">
                                                        Atur jenis campaign, batas nominal donasi (min/max), serta nominal paket pilihan donatur.
                                                    </div>
                                                </div>

                                                {/* Choice Cards */}
                                                <div className="fv-row mb-6">
                                                    <label className="fs-6 fw-semibold mb-3 required">Campaign Duration Type</label>
                                                    <div className="d-flex gap-5 mb-3">
                                                        <button
                                                            type="button"
                                                            className={`btn btn-outline btn-outline-dashed btn-active-light-primary p-5 text-start w-50 ${data.campaign_type === 'TIMED' ? 'active' : ''}`}
                                                            onClick={() => setData('campaign_type', 'TIMED')}
                                                        >
                                                            <div className="fw-bold fs-5 text-gray-900 mb-1">
                                                                <i className="ki-outline ki-calendar text-info me-2 fs-3"></i>Dengan Batas Waktu
                                                            </div>
                                                            <span className="fs-7 text-muted">Campaign berjalan dengan batas tanggal berakhir spesifik.</span>
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className={`btn btn-outline btn-outline-dashed btn-active-light-primary p-5 text-start w-50 ${data.campaign_type === 'OPEN_GOAL' ? 'active' : ''}`}
                                                            onClick={() => {
                                                                setData('campaign_type', 'OPEN_GOAL');
                                                                setData('end_date', '');
                                                            }}
                                                        >
                                                            <div className="fw-bold fs-5 text-gray-900 mb-1">
                                                                <i className="ki-outline ki-infinite text-primary me-2 fs-3"></i>Open Goal
                                                            </div>
                                                            <span className="fs-7 text-muted">Campaign penggalangan dana abadi tanpa tenggat waktu.</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Conditional Timed vs Open Goal Inputs */}
                                                {data.campaign_type === 'TIMED' ? (
                                                    <div className="row g-4 mb-6">
                                                        <div className="col-md-4">
                                                            <label className="form-label fw-bold mb-2">Target Nominal</label>
                                                            <div className="input-group input-group-lg input-group-solid">
                                                                <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                                <input
                                                                    type="text"
                                                                    className={`form-control font-monospace ${errors.target_amount ? 'is-invalid' : ''}`}
                                                                    placeholder="0"
                                                                    value={formatCurrencyInput(data.target_amount)}
                                                                    onChange={(e) => setData('target_amount', parseCurrencyInput(e.target.value))}
                                                                />
                                                            </div>
                                                            <span className="fs-9 text-muted mt-1 d-block">Isi 0 jika tanpa target nominal</span>
                                                        </div>

                                                        <div className="col-md-4">
                                                            <label className="form-label fw-bold mb-2">Tanggal Mulai</label>
                                                            <input
                                                                type="date"
                                                                className={`form-control form-control-lg form-control-solid ${errors.start_date ? 'is-invalid' : ''}`}
                                                                value={data.start_date}
                                                                onChange={(e) => setData('start_date', e.target.value)}
                                                            />
                                                        </div>

                                                        <div className="col-md-4">
                                                            <label className="form-label fw-bold mb-2">
                                                                Tanggal Selesai <span className="text-danger">*</span>
                                                            </label>
                                                            <input
                                                                type="date"
                                                                className={`form-control form-control-lg form-control-solid ${errors.end_date ? 'is-invalid' : ''}`}
                                                                value={data.end_date}
                                                                onChange={(e) => setData('end_date', e.target.value)}
                                                            />
                                                            {errors.end_date && <div className="invalid-feedback">{errors.end_date}</div>}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="alert alert-dismissible bg-light-primary border border-primary d-flex flex-column flex-sm-row p-4 mb-6 rounded-3">
                                                        <i className="ki-outline ki-infinite fs-2hx text-primary me-4 mb-3 mb-sm-0"></i>
                                                        <div className="d-flex flex-column text-start">
                                                            <h5 className="mb-1 text-gray-900 fw-bold">Open Goal Campaign (Penggalangan Abadi)</h5>
                                                            <span className="fs-7 text-gray-700">Target nominal, tanggal mulai, dan tanggal selesai di-hide karena campaign ini berjalan abadi secara terus-menerus.</span>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Min & Max Donation Limits */}
                                                <div className="row g-4 mb-6 pt-2 border-top">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold mb-2">Minimal Nominal Donasi</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.min_donation ? 'is-invalid' : ''}`}
                                                                placeholder="10.000"
                                                                value={formatCurrencyInput(data.min_donation)}
                                                                onChange={(e) => setData('min_donation', parseCurrencyInput(e.target.value))}
                                                            />
                                                        </div>
                                                        <span className="fs-9 text-muted mt-1 d-block">Batas minimal input transaksi donasi oleh donatur.</span>
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold mb-2">Maksimal Nominal Donasi (Opsional)</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.max_donation ? 'is-invalid' : ''}`}
                                                                placeholder="Kosongkan jika tanpa batas"
                                                                value={formatCurrencyInput(data.max_donation)}
                                                                onChange={(e) => setData('max_donation', parseCurrencyInput(e.target.value))}
                                                            />
                                                        </div>
                                                        <span className="fs-9 text-muted mt-1 d-block">Batas maksimal per sekali donasi (opsional).</span>
                                                    </div>
                                                </div>

                                                {/* Donation Presets Config (Nominal Pilihan Donasi) */}
                                                <div className="pt-2 border-top">
                                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                                        <div>
                                                            <label className="form-label fw-bold m-0 d-block fs-6 text-gray-900">
                                                                Nominal Pilihan Donasi (Donation Presets)
                                                            </label>
                                                            <span className="fs-8 text-muted">Paket pilihan nominal cepat yang akan ditampilkan pada halaman donasi.</span>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-primary fw-bold"
                                                            onClick={addPreset}
                                                        >
                                                            <i className="ki-outline ki-plus fs-7 me-1"></i> Tambah Pilihan
                                                        </button>
                                                    </div>

                                                    {/* Presets List Inputs */}
                                                    <div className="row g-3 mb-4">
                                                        {data.donation_presets && data.donation_presets.length > 0 ? (
                                                            data.donation_presets.map((preset, idx) => (
                                                                <div key={idx} className="col-md-6">
                                                                    <div className="card border border-gray-300 p-3 bg-light-subtle rounded-3">
                                                                        <div className="d-flex align-items-center justify-content-between mb-2">
                                                                            <span className="badge badge-light-primary fw-bold fs-9">Paket #{idx + 1}</span>
                                                                            <button
                                                                                type="button"
                                                                                className="btn btn-icon btn-sm btn-active-light-danger w-20px h-20px rounded-circle"
                                                                                onClick={() => removePreset(idx)}
                                                                                title="Hapus Paket"
                                                                            >
                                                                                <i className="ki-outline ki-trash fs-7 text-danger"></i>
                                                                            </button>
                                                                        </div>
                                                                        <div className="row g-2">
                                                                            <div className="col-6">
                                                                                <input
                                                                                    type="text"
                                                                                    className="form-control form-control-sm form-control-solid fw-semibold"
                                                                                    placeholder="Nama Paket (e.g. Hemat)"
                                                                                    value={preset.label}
                                                                                    onChange={(e) => updatePreset(idx, 'label', e.target.value)}
                                                                                />
                                                                            </div>
                                                                            <div className="col-6">
                                                                                <div className="input-group input-group-sm input-group-solid">
                                                                                    <span className="input-group-text fw-bold text-gray-700 fs-8">Rp</span>
                                                                                    <input
                                                                                        type="text"
                                                                                        className="form-control form-control-sm form-control-solid fw-bold text-gray-800 font-monospace"
                                                                                        placeholder="50.000"
                                                                                        value={formatCurrencyInput(preset.amount)}
                                                                                        onChange={(e) => updatePreset(idx, 'amount', parseCurrencyInput(e.target.value))}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))
                                                        ) : (
                                                            <div className="col-12 text-center py-4 text-muted fs-7 border border-dashed rounded-3">
                                                                Belum ada paket nominal pilihan. Klik <strong>+ Tambah Pilihan</strong> di atas.
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Presets Live Chips Preview */}
                                                    {data.donation_presets && data.donation_presets.length > 0 && (
                                                        <div className="p-3 bg-light rounded-3 border">
                                                            <span className="fs-9 fw-bold text-muted text-uppercase d-block mb-2">Live Preview Tombol Pilihan Donasi:</span>
                                                            <div className="d-flex flex-wrap gap-2">
                                                                {data.donation_presets.map((p, i) => (
                                                                    <div key={i} className="btn btn-sm btn-outline btn-outline-primary active py-2 px-3">
                                                                        <span className="fw-bold d-block fs-8">{p.label || 'Paket'}</span>
                                                                        <span className="fs-9">{formatCurrency(p.amount)}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 3: Creative & Narrative Uploads */}
                                        {currentStep === 3 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-8">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900">
                                                        Creative & Story Uploads
                                                        <span className="ms-2" title="Upload rincian cerita campaign">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-6">
                                                        Tuliskan deskripsi ringkas dan rincian narasi penggalangan dana.
                                                    </div>
                                                </div>

                                                <div className="mb-8">
                                                    <label className="form-label fw-bold mb-2">Deskripsi Singkat</label>
                                                    <textarea
                                                        className="form-control form-control-solid"
                                                        rows="2"
                                                        placeholder="Ringkasan singkat campaign..."
                                                        value={data.description}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setData((prev) => ({
                                                                ...prev,
                                                                description: val,
                                                                meta_description: prev.meta_description ? prev.meta_description : val,
                                                            }));
                                                        }}
                                                    ></textarea>
                                                </div>

                                                <div className="mb-5">
                                                    <label className="form-label fw-bold mb-2">Cerita / Detail Lengkap Campaign</label>
                                                    <QuillEditor
                                                        value={data.story}
                                                        onChange={(val) => setData('story', val)}
                                                        placeholder="Tuliskan latar belakang, rincian alokasi donasi, dan kisah penerima manfaat..."
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 4: SEO Optimization */}
                                        {currentStep === 4 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-8">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900">
                                                        SEO Optimization & Meta Tags
                                                        <span className="ms-2" title="Pengaturan Meta Tag untuk Mesin Pencari Google">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-6">
                                                        Optimasi pencarian Google agar campaign donasi lebih mudah ditemukan publik.
                                                    </div>
                                                </div>

                                                {/* Live Google Search Preview Card */}
                                                <div className="card border border-primary-subtle bg-light-subtle rounded-3 p-4 mb-8">
                                                    <span className="fs-8 fw-bold text-uppercase text-muted d-block mb-2">
                                                        <i className="ki-outline ki-magnifier me-1 text-primary"></i> Live Google SERP Snippet Preview
                                                    </span>
                                                    <div className="bg-white rounded-3 p-4 border border-gray-200 shadow-sm">
                                                        <div className="fs-9 text-success mb-1 text-truncate">
                                                            https://opendonasi.id/campaign/{data.slug || 'judul-campaign'}
                                                        </div>
                                                        <div className="fs-5 fw-bold text-primary text-hover-underline cursor-pointer text-truncate mb-1">
                                                            {data.meta_title || data.title || 'Judul Meta SEO Campaign'}
                                                        </div>
                                                        <div className="fs-8 text-gray-600 line-clamp-2">
                                                            {data.meta_description || data.description || 'Deskripsi meta campaign ini akan tampil pada cuplikan hasil pencarian Google, Bing, dan sosial media...'}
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

                                                <div className="mb-5">
                                                    <label className="form-label fw-bold mb-2">Meta Keywords (Kata Kunci SEO)</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.meta_keywords ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. donasi bencana, bantuan banjir, infak darurat"
                                                        value={data.meta_keywords}
                                                        onChange={(e) => setData('meta_keywords', e.target.value)}
                                                    />
                                                    <span className="fs-9 text-muted mt-1 d-block">Pisahkan kata kunci dengan koma.</span>
                                                </div>
                                            </div>
                                        )}

                                        {/* Stepper Footer Action Buttons */}
                                        <div className="d-flex flex-stack pt-10 border-top">
                                            <div className="me-2">
                                                {currentStep > 1 ? (
                                                    <button type="button" className="btn btn-lg btn-light-primary me-3" onClick={prevStep}>
                                                        <i className="ki-outline ki-arrow-left fs-3 me-1"></i>Back
                                                    </button>
                                                ) : (
                                                    <button type="button" className="btn btn-lg btn-light" onClick={() => setShowModal(false)}>
                                                        Cancel
                                                    </button>
                                                )}
                                            </div>

                                            <div>
                                                {currentStep < 4 ? (
                                                    <button key="btn-step-continue" type="button" className="btn btn-lg btn-primary" onClick={nextStep}>
                                                        Continue <i className="ki-outline ki-arrow-right fs-3 ms-1 me-0"></i>
                                                    </button>
                                                ) : (
                                                    <button key="btn-step-submit" type="button" className="btn btn-lg btn-primary" disabled={processing} onClick={handleSubmit}>
                                                        {processing ? (
                                                            <span>Please wait... <span className="spinner-border spinner-border-sm align-middle ms-2"></span></span>
                                                        ) : (
                                                            <span>Submit <i className="ki-outline ki-arrow-right fs-3 ms-2 me-0"></i></span>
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

            {/* --- DETAIL VIEW MODAL --- */}
            {showDetailModal && selectedDetail && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-eye fs-2 text-primary me-2"></i>
                                    Detail Campaign Donasi
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                {renderThumbnail(selectedDetail.thumbnail, selectedDetail.title, 'detail')}

                                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                                    <div className="d-flex align-items-center gap-2">
                                        {getTypeBadge(selectedDetail.campaign_type)}
                                        {getStatusBadge(selectedDetail.status)}
                                    </div>
                                    {selectedDetail.is_featured && (
                                        <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill">
                                            <i className="ki-outline ki-star fs-8 text-warning me-1"></i> Campaign Unggulan
                                        </span>
                                    )}
                                </div>

                                <h3 className="fw-bolder text-gray-900 mb-1">{selectedDetail.title}</h3>
                                <span className="text-muted fs-7 font-monospace d-block mb-5">/{selectedDetail.slug}</span>

                                <div className="row g-4 mb-4">
                                    <div className="col-md-6">
                                        <div className="bg-light rounded-3 p-3">
                                            <span className="text-muted fs-8 d-block mb-1">Capaian Donasi</span>
                                            <span className="fw-bolder fs-4 text-success d-block mb-1">
                                                {formatCurrency(selectedDetail.collected_amount)}
                                            </span>
                                            <span className="fs-8 text-gray-700">
                                                Target: {selectedDetail.target_amount > 0 ? formatCurrency(selectedDetail.target_amount) : 'Tanpa Target'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="bg-light rounded-3 p-3">
                                            <span className="text-muted fs-8 d-block mb-1">Batas Waktu & Durasi</span>
                                            {selectedDetail.campaign_type === 'OPEN_GOAL' ? (
                                                <span className="fw-bold fs-6 text-primary d-block">
                                                    <i className="ki-outline ki-infinite fs-6 me-1 text-primary"></i> Open Goal (Tanpa Batas Waktu)
                                                </span>
                                            ) : (
                                                <>
                                                    <span className="fw-bold fs-6 text-gray-800 d-block mb-1">
                                                        {selectedDetail.start_date || '-'} s/d {selectedDetail.end_date || 'Selesai'}
                                                    </span>
                                                    {renderDaysBadge(getDaysInfo(selectedDetail.start_date, selectedDetail.end_date), true)}
                                                </>
                                            )}
                                            <div className="mt-2 fs-8 text-gray-600">
                                                Total Donatur: <strong>{selectedDetail.donors_count || 0} orang</strong>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Min/Max & Presets Detail */}
                                <div className="bg-light rounded-3 p-3 mb-4">
                                    <span className="fs-8 fw-bold text-muted text-uppercase d-block mb-2">Pengaturan Nominal Donasi</span>
                                    <div className="d-flex flex-wrap gap-4 fs-8 text-gray-800 mb-2">
                                        <span>Min Donasi: <strong>{formatCurrency(selectedDetail.min_donation || 10000)}</strong></span>
                                        <span>Max Donasi: <strong>{selectedDetail.max_donation ? formatCurrency(selectedDetail.max_donation) : 'Tidak Terbatas'}</strong></span>
                                    </div>
                                    {selectedDetail.donation_presets && Array.isArray(selectedDetail.donation_presets) && selectedDetail.donation_presets.length > 0 && (
                                        <div className="d-flex flex-wrap gap-2 mt-2">
                                            {selectedDetail.donation_presets.map((p, i) => (
                                                <span key={i} className="badge badge-light-primary fw-bold fs-8 px-2 py-1">
                                                    {p.label}: {formatCurrency(p.amount)}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {selectedDetail.meta_title && (
                                    <div className="bg-light-subtle rounded-3 p-3 mb-4 border">
                                        <span className="fs-8 fw-bold text-muted text-uppercase d-block mb-1">SEO Info</span>
                                        <div className="fs-7 fw-bold text-gray-800">{selectedDetail.meta_title}</div>
                                        <div className="fs-8 text-gray-600">{selectedDetail.meta_description}</div>
                                        {selectedDetail.meta_keywords && (
                                            <div className="fs-9 text-muted mt-1">Keywords: {selectedDetail.meta_keywords}</div>
                                        )}
                                    </div>
                                )}

                                {selectedDetail.description && (
                                    <div className="mb-4">
                                        <h6 className="fw-bold text-gray-800">Deskripsi Singkat</h6>
                                        <p className="text-gray-700 fs-7">{selectedDetail.description}</p>
                                    </div>
                                )}

                                {selectedDetail.story && (
                                    <div>
                                        <h6 className="fw-bold text-gray-800">Cerita / Detail Campaign</h6>
                                        <div
                                            className="bg-light rounded-3 p-4 text-gray-800 fs-7 overflow-auto"
                                            style={{ maxHeight: '300px' }}
                                            dangerouslySetInnerHTML={{ __html: selectedDetail.story }}
                                        />
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer border-top py-3">
                                <button type="button" className="btn btn-light fw-bold" onClick={() => setShowDetailModal(false)}>
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
