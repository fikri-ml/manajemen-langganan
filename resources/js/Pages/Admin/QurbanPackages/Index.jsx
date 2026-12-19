import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import QuillEditor from '../../../Components/QuillEditor';
import {
    formatRupiah,
    formatCurrencyInput,
    parseCurrencyInput,
    compressImageClientSide,
} from '../../../Utils/general';

export default function QurbanPackagesIndex({ qurbanPackages = {}, campaigns = [], fundCategories = [], filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('qurban-packages.view') || userPermissions.includes('qurban-packages.read');
    const canCreate = isSuperAdmin || userPermissions.includes('qurban-packages.create');
    const canEdit = isSuperAdmin || userPermissions.includes('qurban-packages.edit') || userPermissions.includes('qurban-packages.update');
    const canDelete = isSuperAdmin || userPermissions.includes('qurban-packages.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [animalTypeFilter, setAnimalTypeFilter] = useState(filters.animal_type || 'All');
    const [perPage, setPerPage] = useState(filters.per_page || qurbanPackages.per_page || 10);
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
        campaign_id: '',
        fund_category_id: '',
        name: '',
        slug: '',
        animal_type: 'KAMBING',
        weight_range: '',
        price: '',
        operational_fee: '',
        max_capacity: 1,
        stock: 0,
        target_location: '',
        image: null,
        short_description: '',
        description: '',
        is_active: true,
        meta_title: '',
        meta_description: '',
        meta_keywords: '',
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

    // Auto Search & Filter with 350ms Debounce
    useEffect(() => {
        if (searchTerm !== (filters.search || '') || animalTypeFilter !== (filters.animal_type || 'All')) {
            setIsLoading(true);
        }
        const timer = setTimeout(() => {
            if (searchTerm !== (filters.search || '') || animalTypeFilter !== (filters.animal_type || 'All')) {
                router.post(
                    '/dns-admin/qurban-packages/search',
                    { search: searchTerm, animal_type: animalTypeFilter, per_page: perPage, page: 1 },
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
    }, [searchTerm, animalTypeFilter]);

    const handlePerPageChange = (e) => {
        const newPerPage = parseInt(e.target.value, 10);
        setPerPage(newPerPage);
        setIsLoading(true);
        router.post(
            '/dns-admin/qurban-packages/search',
            { search: searchTerm, animal_type: animalTypeFilter, per_page: newPerPage, page: 1 },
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
            '/dns-admin/qurban-packages/search',
            {
                search: searchTerm,
                animal_type: animalTypeFilter,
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
        const fileInput = document.getElementById('qurban-image-input-wizard');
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

    const handleNameChange = (e) => {
        const val = e.target.value;
        setData((prev) => ({
            ...prev,
            name: val,
            slug: editingItem ? prev.slug : slugify(val),
            meta_title: prev.meta_title ? prev.meta_title : val,
        }));
    };

    const handleAnimalTypeChange = (typeVal) => {
        setData('animal_type', typeVal);
        if (typeVal === 'SAPI_KOLEKTIF') {
            setData((prev) => ({ ...prev, animal_type: typeVal, max_capacity: 7 }));
        } else if (['KAMBING', 'DOMBA', 'SAPI_SEEKOR', 'UNTA'].includes(typeVal)) {
            setData((prev) => ({ ...prev, animal_type: typeVal, max_capacity: 1 }));
        }
    };

    const openCreateModal = () => {
        setEditingItem(null);
        setCurrentStep(1);
        reset();
        clearErrors();
        setImagePreview(null);
        const fileInput = document.getElementById('qurban-image-input-wizard');
        if (fileInput) fileInput.value = '';
        setData({
            id: '',
            campaign_id: '',
            fund_category_id: fundCategories.length > 0 ? fundCategories[0].id : '',
            name: '',
            slug: '',
            animal_type: 'KAMBING',
            weight_range: '',
            price: '',
            operational_fee: '0',
            max_capacity: 1,
            stock: 10,
            target_location: '',
            image: null,
            short_description: '',
            description: '',
            is_active: true,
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
        const fileInput = document.getElementById('qurban-image-input-wizard');
        if (fileInput) fileInput.value = '';
        setData({
            id: item.id,
            campaign_id: item.campaign_id || '',
            fund_category_id: item.fund_category_id || '',
            name: item.name || '',
            slug: item.slug || slugify(item.name || ''),
            animal_type: item.animal_type || 'KAMBING',
            weight_range: item.weight_range || '',
            price: item.price || '',
            operational_fee: item.operational_fee || '0',
            max_capacity: item.max_capacity ?? 1,
            stock: item.stock ?? 0,
            target_location: item.target_location || '',
            image: item.image || null,
            short_description: item.short_description || '',
            description: item.description || '',
            is_active: Boolean(item.is_active),
            meta_title: item.meta_title || '',
            meta_description: item.meta_description || '',
            meta_keywords: item.meta_keywords || '',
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

    // Wizard Step Navigation
    const nextStep = () => {
        if (currentStep === 1) {
            if (!data.name || data.name.trim() === '') {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.warning('Nama paket qurban wajib diisi terlebih dahulu.');
                }
                return;
            }
        }
        if (currentStep === 2) {
            if (!data.price || parseFloat(data.price) <= 0) {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.warning('Harga paket per ekor / slot wajib diisi.');
                }
                return;
            }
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
                const firstMsg = Object.values(errs)[0];
                if (firstMsg) {
                    window.toastr.error(firstMsg);
                    return;
                }
            }
            window.toastr.error('Gagal menyimpan paket qurban. Silakan periksa kembali inputan Anda.');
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

        if (!data.name || data.name.trim() === '') {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Nama paket qurban wajib diisi.');
            }
            setCurrentStep(1);
            return;
        }

        if (!data.price || parseFloat(data.price) <= 0) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Harga paket per ekor / slot wajib diisi.');
            }
            setCurrentStep(2);
            return;
        }

        if (editingItem) {
            router.post(`/dns-admin/qurban-packages/${editingItem.id}`, {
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
            post('/dns-admin/qurban-packages', {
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
                title: 'Hapus Paket Qurban Ini?',
                text: `Apakah Anda yakin ingin menghapus paket qurban "${item.name}"?`,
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
        router.delete(`/dns-admin/qurban-packages/${item.id}`, {
            onSuccess: () => {
                setItemToDelete(null);
            },
            onError: () => {
                setItemToDelete(null);
            },
        });
    };


    const getAnimalTypeBadge = (type) => {
        switch (type) {
            case 'KAMBING':
                return <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-tag fs-8 me-1 text-success"></i> Kambing</span>;
            case 'DOMBA':
                return <span className="badge badge-light-info text-info fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-tag fs-8 me-1 text-info"></i> Domba</span>;
            case 'SAPI_SEEKOR':
                return <span className="badge badge-light-primary text-primary fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-tag fs-8 me-1 text-primary"></i> Sapi Seekor</span>;
            case 'SAPI_KOLEKTIF':
                return <span className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-profile-user fs-8 me-1 text-danger"></i> Sapi Kolektif 1/7</span>;
            case 'UNTA':
                return <span className="badge badge-light-warning text-warning fw-bold fs-8 px-3 py-1 rounded-pill"><i className="ki-outline ki-tag fs-8 me-1 text-warning"></i> Unta</span>;
            default:
                return <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill">{type}</span>;
        }
    };

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Paket Qurban
        </button>
    ) : null;

    const itemsList = qurbanPackages.data || [];

    const getPackageImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('blob:') || imagePath.startsWith('data:') || imagePath.startsWith('http')) {
            return imagePath;
        }
        return imagePath.startsWith('/') ? imagePath : '/storage/' + imagePath;
    };

    return (
        <AdminLayout
            title="Kelola Paket Qurban"
            breadcrumbs={[{ label: 'Fundraising' }, { label: 'Paket Qurban' }]}
            actions={actions}
        >
            <Head title="Kelola Paket Qurban - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Header Search & Filter */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {qurbanPackages.total || 0} Paket Qurban
                        </span>
                        <select
                            className="form-select form-select-solid form-select-sm rounded-pill border-0 bg-light text-gray-700 fw-bold w-180px"
                            value={animalTypeFilter}
                            onChange={(e) => setAnimalTypeFilter(e.target.value)}
                        >
                            <option value="All">-- Semua Hewan --</option>
                            <option value="KAMBING">Kambing</option>
                            <option value="DOMBA">Domba</option>
                            <option value="SAPI_SEEKOR">Sapi Seekor</option>
                            <option value="SAPI_KOLEKTIF">Sapi Kolektif 1/7</option>
                            <option value="UNTA">Unta</option>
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
                            placeholder="Cari Nama / Lokasi Paket..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat paket qurban...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-220px">NAMA PAKET & HEWAN</th>
                                    <th className="min-w-150px">BOBOT & LOKASI</th>
                                    <th className="min-w-180px">HARGA & BIAYA OPS</th>
                                    <th className="min-w-120px">KAPASITAS & STOK</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {itemsList.length > 0 ? (
                                    itemsList.map((item, index) => {
                                        const rowNo = (qurbanPackages.from || 1) + index;
                                        const imgUrl = getPackageImageUrl(item.image);
                                        return (
                                            <tr key={item.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Name & Animal Badge */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        {imgUrl ? (
                                                            <div className="rounded-3 me-3 overflow-hidden border border-gray-200 flex-shrink-0 shadow-sm" style={{ width: '84px', height: '48px' }}>
                                                                <img src={imgUrl} alt={item.name} style={{ width: '84px', height: '48px', objectFit: 'cover' }} />
                                                            </div>
                                                        ) : (
                                                            <div className="rounded-3 bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center flex-shrink-0 border border-gray-200" style={{ width: '84px', height: '48px' }}>
                                                                <i className="ki-outline ki-tag fs-3 text-primary"></i>
                                                            </div>
                                                        )}
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-bold fs-6 text-gray-900 mb-1">
                                                                {item.name}
                                                            </span>
                                                            <div>
                                                                {getAnimalTypeBadge(item.animal_type)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Weight & Location */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-semibold text-gray-800 fs-7">
                                                            <i className="ki-outline ki-weight me-1 text-muted"></i>
                                                            {item.weight_range || '-'}
                                                        </span>
                                                        <span className="text-muted fs-8">
                                                            <i className="ki-outline ki-geolocation me-1 text-muted"></i>
                                                            {item.target_location || 'Lokal'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Price & Fee */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-bold text-primary fs-6">
                                                            {formatRupiah(item.price)}
                                                        </span>
                                                        {parseFloat(item.operational_fee) > 0 ? (
                                                            <span className="text-muted fs-8">
                                                                Ops: {formatRupiah(item.operational_fee)}
                                                            </span>
                                                        ) : (
                                                            <span className="badge badge-light-success text-success fs-9 w-fit">Gratis Ops</span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Capacity & Stock */}
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-bold text-gray-800 fs-7">
                                                            Kapasitas: {item.max_capacity} Orang
                                                        </span>
                                                        <span className="text-gray-600 fs-8">
                                                            Stok: <strong className="text-dark">{item.stock}</strong> Ekor
                                                        </span>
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
                                                            title="Detail Paket"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Paket"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteItem(item)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Paket"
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
                                            Belum ada data paket qurban. Klik tombol <strong>Tambah Paket Qurban</strong> untuk membuat paket baru.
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
                            Showing {qurbanPackages.from || 0} to {qurbanPackages.to || 0} of {qurbanPackages.total || 0} records
                        </span>
                    </div>

                    {qurbanPackages.links && qurbanPackages.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {qurbanPackages.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === qurbanPackages.links.length - 1;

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
                                    <i className="ki-outline ki-tag fs-2 text-primary me-2"></i>
                                    Detail Paket Qurban: {selectedDetail.name}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                {selectedDetail.image ? (
                                    <div className="mb-5 rounded-4 overflow-hidden border border-gray-200 shadow-sm" style={{ maxHeight: '250px' }}>
                                        <img
                                            src={getPackageImageUrl(selectedDetail.image)}
                                            alt={selectedDetail.name}
                                            className="w-100 h-100"
                                            style={{ objectFit: 'cover' }}
                                        />
                                    </div>
                                ) : null}

                                <div className="table-responsive rounded-3 border border-gray-200 mb-4">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <tbody>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted w-200px">Nama Paket</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.name}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Tipe Hewan</td>
                                                <td className="pe-4">{getAnimalTypeBadge(selectedDetail.animal_type)}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Bobot Estimasi</td>
                                                <td className="pe-4 fw-semibold text-gray-800">{selectedDetail.weight_range || '-'}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Harga Paket Per Ekor/Slot</td>
                                                <td className="pe-4 fw-bold text-primary fs-6">{formatRupiah(selectedDetail.price)}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Biaya Operasional / Potong</td>
                                                <td className="pe-4 text-gray-800">{formatRupiah(selectedDetail.operational_fee)}</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Kapasitas Pengurban</td>
                                                <td className="pe-4 fw-bold text-gray-900">{selectedDetail.max_capacity} Orang Per Ekor</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Stok Tersedia</td>
                                                <td className="pe-4 fw-bold text-dark">{selectedDetail.stock} Ekor</td>
                                            </tr>
                                            <tr>
                                                <td className="ps-4 fw-bold text-muted">Target Lokasi Penyaluran</td>
                                                <td className="pe-4 fw-semibold text-gray-800">{selectedDetail.target_location || 'Lokal'}</td>
                                            </tr>
                                            {selectedDetail.campaign && (
                                                <tr>
                                                    <td className="ps-4 fw-bold text-muted">Relasi Campaign</td>
                                                    <td className="pe-4 text-primary font-monospace">{selectedDetail.campaign.title}</td>
                                                </tr>
                                            )}
                                            {selectedDetail.short_description && (
                                                <tr>
                                                    <td className="ps-4 fw-bold text-muted">Deskripsi Singkat</td>
                                                    <td className="pe-4 text-gray-800">{selectedDetail.short_description}</td>
                                                </tr>
                                            )}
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

                                {selectedDetail.meta_title && (
                                    <div className="bg-light-subtle rounded-3 p-3 mb-4 border border-gray-200">
                                        <span className="fs-8 fw-bold text-muted text-uppercase d-block mb-1">SEO Info</span>
                                        <div className="fs-7 fw-bold text-gray-800">{selectedDetail.meta_title}</div>
                                        {selectedDetail.meta_description && <div className="fs-8 text-gray-600">{selectedDetail.meta_description}</div>}
                                        {selectedDetail.meta_keywords && (
                                            <div className="fs-9 text-muted mt-1">Keywords: {selectedDetail.meta_keywords}</div>
                                        )}
                                    </div>
                                )}

                                {selectedDetail.description && (
                                    <div className="mb-2">
                                        <h6 className="fw-bold text-gray-800 mb-2">Detail & Catatan Paket Qurban</h6>
                                        <div
                                            className="bg-light rounded-3 p-4 text-gray-800 fs-7 overflow-auto border border-gray-200"
                                            style={{ maxHeight: '300px' }}
                                            dangerouslySetInnerHTML={{ __html: selectedDetail.description }}
                                        />
                                    </div>
                                )}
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
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Paket Qurban Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus paket qurban <strong>{itemToDelete.name}</strong>?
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
                                    {editingItem ? 'Edit Paket Qurban' : 'Tambah Paket Qurban Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            {/* Modal Body with Metronic Stepper Links */}
                            <div className="modal-body px-6 py-5">
                                <div className="stepper stepper-links d-flex flex-column" id="kt_modal_create_qurban_stepper">
                                    {/* Stepper Navigation Header */}
                                    <div className="stepper-nav justify-content-center py-2 mb-6 border-bottom pb-4 flex-wrap gap-2">
                                        {[
                                            { step: 1, label: 'Informasi Paket & Hewan' },
                                            { step: 2, label: 'Harga, Ops & Stok' },
                                            { step: 3, label: 'Foto & Deskripsi Detail' },
                                            { step: 4, label: 'SEO Optimization' },
                                        ].map((s) => {
                                            const isCurrent = currentStep === s.step;
                                            const isCompleted = currentStep > s.step;

                                            return (
                                                <div
                                                    key={s.step}
                                                    className={`stepper-item me-3 me-md-6 cursor-pointer ${isCurrent ? 'current' : ''} ${isCompleted ? 'completed' : ''}`}
                                                    onClick={() => {
                                                        if (s.step < currentStep || data.name) {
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
                                    <form className="w-100 pt-2 pb-2" id="kt_modal_create_qurban_stepper_form" onSubmit={handleSubmit}>

                                        {/* STEP 1: Informasi Paket & Jenis Hewan */}
                                        {currentStep === 1 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        1. Informasi Paket & Jenis Hewan
                                                        <span className="ms-2" title="Informasi identitas paket qurban">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Masukkan nama paket, URL slug, kategori dana, tipe hewan, estimasi bobot, dan target lokasi penyaluran.
                                                    </div>
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800 required">Nama Paket Qurban</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.name ? 'is-invalid' : ''}`}
                                                        placeholder="Contoh: Sapi Kolektif 1/7 Pelosok NTT"
                                                        value={data.name}
                                                        onChange={handleNameChange}
                                                        required
                                                    />
                                                    {errors.name && <div className="invalid-feedback d-block mt-1">{errors.name}</div>}
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">URL Slug (SEO Permalink)</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fs-8 text-muted">/qurban/</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.slug ? 'is-invalid' : ''}`}
                                                                placeholder="nama-paket-qurban"
                                                                value={data.slug}
                                                                onChange={(e) => setData('slug', e.target.value)}
                                                            />
                                                        </div>
                                                        {errors.slug && <div className="text-danger fs-8 mt-1">{errors.slug}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Kategori Dana (Fund Category)</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.fund_category_id ? 'is-invalid' : ''}`}
                                                            value={data.fund_category_id}
                                                            onChange={(e) => setData('fund_category_id', e.target.value)}
                                                        >
                                                            <option value="">-- Pilih Kategori Dana --</option>
                                                            {fundCategories
                                                                .filter((fc) => !fc.fund_type_id || fc.fund_type_id === 'QURBAN')
                                                                .map((fc) => (
                                                                    <option key={fc.id} value={fc.id}>
                                                                        {fc.name}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                        {errors.fund_category_id && <div className="invalid-feedback d-block mt-1">{errors.fund_category_id}</div>}
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800 required">Tipe Hewan Qurban</label>
                                                        <select
                                                            className={`form-select form-select-lg form-select-solid ${errors.animal_type ? 'is-invalid' : ''}`}
                                                            value={data.animal_type}
                                                            onChange={(e) => handleAnimalTypeChange(e.target.value)}
                                                        >
                                                            <option value="KAMBING">Kambing</option>
                                                            <option value="DOMBA">Domba</option>
                                                            <option value="SAPI_SEEKOR">Sapi Seekor</option>
                                                            <option value="SAPI_KOLEKTIF">Sapi Kolektif 1/7</option>
                                                            <option value="UNTA">Unta</option>
                                                        </select>
                                                        {errors.animal_type && <div className="invalid-feedback d-block mt-1">{errors.animal_type}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Estimasi Bobot Hewan</label>
                                                        <input
                                                            type="text"
                                                            className={`form-control form-control-lg form-control-solid ${errors.weight_range ? 'is-invalid' : ''}`}
                                                            placeholder="Contoh: 28 - 32 kg"
                                                            value={data.weight_range}
                                                            onChange={(e) => setData('weight_range', e.target.value)}
                                                        />
                                                        {errors.weight_range && <div className="invalid-feedback d-block mt-1">{errors.weight_range}</div>}
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Target Lokasi Penyaluran</label>
                                                        <input
                                                            type="text"
                                                            className={`form-control form-control-lg form-control-solid ${errors.target_location ? 'is-invalid' : ''}`}
                                                            placeholder="Contoh: Pelosok NTT, Gaza, Al-Quds"
                                                            value={data.target_location}
                                                            onChange={(e) => setData('target_location', e.target.value)}
                                                        />
                                                        {errors.target_location && <div className="invalid-feedback d-block mt-1">{errors.target_location}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Relasi Campaign (Opsional)</label>
                                                        <select
                                                            className="form-select form-select-lg form-select-solid"
                                                            value={data.campaign_id}
                                                            onChange={(e) => setData('campaign_id', e.target.value)}
                                                        >
                                                            <option value="">-- Tanpa Spesifik Campaign --</option>
                                                            {campaigns
                                                                .filter((c) => !c.fund_category?.fund_type_id || c.fund_category?.fund_type_id === 'QURBAN')
                                                                .map((c) => (
                                                                    <option key={c.id} value={c.id}>
                                                                        {c.title}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 2: Harga, Operasional & Kuota */}
                                        {currentStep === 2 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        2. Harga, Biaya Operasional & Stok
                                                        <span className="ms-2" title="Pengaturan harga per slot/ekor dan kuota">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Atur harga paket per slot/ekor, biaya operasional pemotongan/distribusi, kapasitas per ekor, dan stok hewan.
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800 required">Harga Paket Per Ekor/Slot</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.price ? 'is-invalid' : ''}`}
                                                                placeholder="2.500.000"
                                                                value={formatCurrencyInput(data.price)}
                                                                onChange={(e) => setData('price', parseCurrencyInput(e.target.value))}
                                                                required
                                                            />
                                                        </div>
                                                        {errors.price && <div className="invalid-feedback d-block mt-1">{errors.price}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Biaya Operasional / Potong</label>
                                                        <div className="input-group input-group-lg input-group-solid">
                                                            <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                            <input
                                                                type="text"
                                                                className={`form-control font-monospace ${errors.operational_fee ? 'is-invalid' : ''}`}
                                                                placeholder="0"
                                                                value={formatCurrencyInput(data.operational_fee)}
                                                                onChange={(e) => setData('operational_fee', parseCurrencyInput(e.target.value))}
                                                            />
                                                        </div>
                                                        <span className="fs-9 text-muted mt-1 d-block">Isi 0 jika gratis biaya operasional / potong.</span>
                                                        {errors.operational_fee && <div className="invalid-feedback d-block mt-1">{errors.operational_fee}</div>}
                                                    </div>
                                                </div>

                                                <div className="row g-4 mb-6">
                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Kapasitas Orang Per Ekor</label>
                                                        <input
                                                            type="number"
                                                            className={`form-control form-control-lg form-control-solid ${errors.max_capacity ? 'is-invalid' : ''}`}
                                                            placeholder="1"
                                                            value={data.max_capacity}
                                                            onChange={(e) => setData('max_capacity', parseInt(e.target.value, 10) || 1)}
                                                        />
                                                        <span className="fs-9 text-muted mt-1 d-block">Batas pengurban per hewan. (Kambing/Domba/Sapi Seekor = 1, Sapi Kolektif = 7).</span>
                                                        {errors.max_capacity && <div className="invalid-feedback d-block mt-1">{errors.max_capacity}</div>}
                                                    </div>

                                                    <div className="col-md-6">
                                                        <label className="form-label fw-bold text-gray-800">Stok Hewan Tersedia (Ekor)</label>
                                                        <input
                                                            type="number"
                                                            className={`form-control form-control-lg form-control-solid ${errors.stock ? 'is-invalid' : ''}`}
                                                            placeholder="10"
                                                            value={data.stock}
                                                            onChange={(e) => setData('stock', parseInt(e.target.value, 10) || 0)}
                                                        />
                                                        <span className="fs-9 text-muted mt-1 d-block">Jumlah hewan/slot yang siap dipesan donatur.</span>
                                                        {errors.stock && <div className="invalid-feedback d-block mt-1">{errors.stock}</div>}
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 3: Foto & Deskripsi Detail */}
                                        {currentStep === 3 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        3. Foto, Catatan Detail & Status Publikasi
                                                        <span className="ms-2" title="Media visual dan status keterlihatan">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Unggah foto paket hewan qurban, tulis deskripsi singkat & cerita rincian fasilitas dengan editor, serta tentukan status aktif.
                                                    </div>
                                                </div>

                                                {/* Upload Banner / Foto Paket */}
                                                <div className="mb-6">
                                                    <label className="d-block fw-bold fs-6 mb-3">Foto Hewan / Paket Qurban</label>
                                                    <div className="d-flex flex-column flex-sm-row align-items-start gap-4">
                                                        {imagePreview ? (
                                                            <div className="position-relative">
                                                                <img
                                                                    src={imagePreview}
                                                                    alt="Preview Foto Qurban"
                                                                    className="rounded-3 border border-gray-300 shadow-sm"
                                                                    style={{ width: '220px', height: '140px', objectFit: 'cover' }}
                                                                />
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-icon btn-circle btn-active-color-primary w-25px h-25px bg-body shadow position-absolute top-0 end-0 translate-middle"
                                                                    onClick={clearImage}
                                                                    title="Hapus Foto"
                                                                >
                                                                    <i className="ki-outline ki-cross fs-4"></i>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div
                                                                className="border border-dashed border-gray-400 rounded-3 p-4 text-center d-flex flex-column align-items-center justify-content-center bg-light cursor-pointer"
                                                                style={{ width: '220px', height: '140px' }}
                                                                onClick={() => document.getElementById('qurban-image-input-wizard')?.click()}
                                                            >
                                                                <i className="ki-outline ki-picture fs-2x text-gray-400 mb-1"></i>
                                                                <span className="fs-8 text-muted fw-semibold">Pilih Foto Paket Qurban</span>
                                                            </div>
                                                        )}

                                                        <div className="flex-grow-1 w-100">
                                                            <input
                                                                id="qurban-image-input-wizard"
                                                                type="file"
                                                                accept="image/*"
                                                                className="form-control form-control-lg form-control-solid"
                                                                onChange={handleImageFileChange}
                                                            />
                                                            <div className="form-text mt-2">
                                                                Format gambar akan dikompresi otomatis ke <strong>.WebP</strong> (super ringan ~30KB) sebelum di-upload.
                                                            </div>
                                                            {errors.image && <div className="invalid-feedback d-block mt-1">{errors.image}</div>}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800">Deskripsi Singkat</label>
                                                    <textarea
                                                        className={`form-control form-control-solid ${errors.short_description ? 'is-invalid' : ''}`}
                                                        rows="2"
                                                        placeholder="Ringkasan singkat paket qurban untuk kartu katalog..."
                                                        value={data.short_description}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setData((prev) => ({
                                                                ...prev,
                                                                short_description: val,
                                                                meta_description: prev.meta_description ? prev.meta_description : val,
                                                            }));
                                                        }}
                                                    ></textarea>
                                                    {errors.short_description && <div className="invalid-feedback d-block mt-1">{errors.short_description}</div>}
                                                </div>

                                                <div className="mb-6">
                                                    <label className="form-label fw-bold text-gray-800">Detail Lengkap / Catatan Paket Qurban (Rich Text Editor)</label>
                                                    <QuillEditor
                                                        value={data.description}
                                                        onChange={(val) => setData('description', val)}
                                                        placeholder="Tuliskan rincian spesifikasi hewan, fasilitas penyembelihan, laporan dokumentasi qurban, dan kisah penerima manfaat..."
                                                    />
                                                    {errors.description && <div className="invalid-feedback d-block mt-1">{errors.description}</div>}
                                                </div>

                                                <div className="d-flex align-items-center justify-content-between p-4 bg-light rounded-3 border border-gray-200">
                                                    <div className="d-flex flex-column">
                                                        <label className="form-check-label fw-bold text-gray-800 mb-1 cursor-pointer" htmlFor="qurban_active_toggle">
                                                            Status Aktif Paket Qurban
                                                        </label>
                                                        <span className="fs-8 text-muted">
                                                            {data.is_active ? 'Paket qurban aktif dan dapat dibeli publik' : 'Paket qurban non-aktif (disembunyikan dari katalog)'}
                                                        </span>
                                                    </div>
                                                    <div className="form-check form-switch form-check-custom form-check-solid form-check-success me-0">
                                                        <input
                                                            className="form-check-input h-25px w-45px cursor-pointer"
                                                            type="checkbox"
                                                            id="qurban_active_toggle"
                                                            checked={Boolean(data.is_active)}
                                                            onChange={(e) => setData('is_active', e.target.checked)}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* STEP 4: SEO Optimization */}
                                        {currentStep === 4 && (
                                            <div className="w-100 animate__animated animate__fadeIn">
                                                <div className="pb-6">
                                                    <h2 className="fw-bold d-flex align-items-center text-gray-900 fs-4">
                                                        4. SEO Optimization & Meta Tags
                                                        <span className="ms-2" title="Pengaturan Meta Tag untuk Mesin Pencari Google">
                                                            <i className="ki-outline ki-information-5 text-gray-500 fs-6"></i>
                                                        </span>
                                                    </h2>
                                                    <div className="text-muted fw-semibold fs-7">
                                                        Optimasi pencarian Google agar paket qurban lebih mudah ditemukan publik secara organik.
                                                    </div>
                                                </div>

                                                {/* Live Google Search Preview Card */}
                                                <div className="card border border-primary-subtle bg-light-subtle rounded-3 p-4 mb-6">
                                                    <span className="fs-8 fw-bold text-uppercase text-muted d-block mb-2">
                                                        <i className="ki-outline ki-magnifier me-1 text-primary"></i> Live Google SERP Snippet Preview
                                                    </span>
                                                    <div className="bg-white rounded-3 p-4 border border-gray-200 shadow-sm">
                                                        <div className="fs-9 text-success mb-1 text-truncate">
                                                            https://opendonasi.id/qurban/{data.slug || 'nama-paket-qurban'}
                                                        </div>
                                                        <div className="fs-5 fw-bold text-primary text-hover-underline cursor-pointer text-truncate mb-1">
                                                            {data.meta_title || data.name || 'Judul Meta SEO Paket Qurban'}
                                                        </div>
                                                        <div className="fs-8 text-gray-600 line-clamp-2">
                                                            {data.meta_description || data.short_description || 'Deskripsi meta paket qurban ini akan tampil pada cuplikan hasil pencarian Google, Bing, dan sosial media...'}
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

                                                <div className="mb-4">
                                                    <label className="form-label fw-bold mb-2">Meta Keywords (Kata Kunci SEO)</label>
                                                    <input
                                                        type="text"
                                                        className={`form-control form-control-lg form-control-solid ${errors.meta_keywords ? 'is-invalid' : ''}`}
                                                        placeholder="e.g. qurban kambing, sapi qurban murah, qurban ntt"
                                                        value={data.meta_keywords}
                                                        onChange={(e) => setData('meta_keywords', e.target.value)}
                                                    />
                                                    <span className="fs-9 text-muted mt-1 d-block">Pisahkan kata kunci dengan koma.</span>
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
                                                {currentStep < 4 ? (
                                                    <button key="btn-qurban-step-continue" type="button" className="btn btn-lg btn-primary" onClick={nextStep}>
                                                        Lanjut <i className="ki-outline ki-arrow-right fs-3 ms-1 me-0"></i>
                                                    </button>
                                                ) : (
                                                    <button key="btn-qurban-step-submit" type="button" className="btn btn-lg btn-primary" disabled={processing} onClick={handleSubmit}>
                                                        {processing ? (
                                                            <span>Memproses... <span className="spinner-border spinner-border-sm align-middle ms-2"></span></span>
                                                        ) : (
                                                            <span>{editingItem ? 'Simpan Perubahan' : 'Simpan Paket Qurban'} <i className="ki-outline ki-check fs-3 ms-2 me-0"></i></span>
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
