import React, { useEffect, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import {
    compressImageClientSide,
    formatCurrencyInput,
    formatRupiah,
    parseCurrencyInput,
} from '../../../Utils/general';

const CATEGORY_BADGES = {
    'Paket Langganan': 'badge-light-primary',
    'Add-On Lisensi': 'badge-light-info',
    'Modul / Fitur': 'badge-light-warning',
    'Setup & Infrastruktur': 'badge-light-success',
};

function slugifyText(value) {
    return String(value || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

export default function ProductsIndex({
    products = {},
    stats = {},
    categories = ['Paket Langganan', 'Add-On Lisensi', 'Modul / Fitur', 'Setup & Infrastruktur'],
    filters = {},
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView =
        isSuperAdmin ||
        userPermissions.includes('products.view') ||
        userPermissions.includes('products.read');
    const canCreate = isSuperAdmin || userPermissions.includes('products.create');
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('products.edit') ||
        userPermissions.includes('products.update');
    const canDelete = isSuperAdmin || userPermissions.includes('products.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [categoryFilter, setCategoryFilter] = useState(filters.category || 'All');
    const [statusFilter, setStatusFilter] = useState(filters.is_active ?? 'All');
    const [perPage, setPerPage] = useState(filters.per_page || products.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [slugTouched, setSlugTouched] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [thumbnailPreview, setThumbnailPreview] = useState(null);
    const [removeThumbnail, setRemoveThumbnail] = useState(false);

    const { data, setData, processing, errors, reset, clearErrors, setError } = useForm({
        sku: '',
        name: '',
        slug: '',
        category: categories[0] || 'Paket Langganan',
        short_description: '',
        description: '',
        features: [''],
        thumbnail: null,
        price_1_month: '',
        price_3_months: '',
        price_6_months: '',
        price_12_months: '',
        setup_fee: '0',
        quota_limit: '',
        is_active: true,
    });

    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) window.toastr.success(flash.success);
            if (flash?.error) window.toastr.error(flash.error);
        }
    }, [flash]);

    useEffect(() => {
        const changed =
            searchTerm !== (filters.search || '') ||
            categoryFilter !== (filters.category || 'All') ||
            String(statusFilter) !== String(filters.is_active ?? 'All');

        if (!changed) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const timer = setTimeout(() => {
            router.post(
                '/dns-admin/products/search',
                {
                    search: searchTerm,
                    category: categoryFilter,
                    is_active: statusFilter,
                    per_page: perPage,
                    page: 1,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    onFinish: () => setIsLoading(false),
                }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, categoryFilter, statusFilter]);

    const handlePerPageChange = (e) => {
        const nextPerPage = parseInt(e.target.value, 10);
        setPerPage(nextPerPage);
        setIsLoading(true);
        router.post(
            '/dns-admin/products/search',
            {
                search: searchTerm,
                category: categoryFilter,
                is_active: statusFilter,
                per_page: nextPerPage,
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
        } catch {
            pageNum = 1;
        }

        setIsLoading(true);
        router.post(
            '/dns-admin/products/search',
            {
                search: searchTerm,
                category: categoryFilter,
                is_active: statusFilter,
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
        clearErrors();
        reset();
        setEditingItem(null);
        setSlugTouched(false);
        setThumbnailPreview(null);
        setRemoveThumbnail(false);
        setData({
            sku: '',
            name: '',
            slug: '',
            category: categories[0] || 'Paket Langganan',
            short_description: '',
            description: '',
            features: [''],
            thumbnail: null,
            price_1_month: '',
            price_3_months: '',
            price_6_months: '',
            price_12_months: '',
            setup_fee: '0',
            quota_limit: '',
            is_active: true,
        });
        setShowModal(true);
    };

    const openEditModal = (item) => {
        clearErrors();
        setEditingItem(item);
        setSlugTouched(true);
        setRemoveThumbnail(false);
        setThumbnailPreview(item.thumbnail ? `/storage/${item.thumbnail}` : null);
        setData({
            sku: item.sku || '',
            name: item.name || '',
            slug: item.slug || '',
            category: item.category || categories[0] || 'Paket Langganan',
            short_description: item.short_description || '',
            description: item.description || '',
            features:
                Array.isArray(item.features) && item.features.length > 0
                    ? item.features
                    : [''],
            thumbnail: null,
            price_1_month: String(Math.round(parseFloat(item.price_1_month || 0))),
            price_3_months: String(Math.round(parseFloat(item.price_3_months || 0))),
            price_6_months: String(Math.round(parseFloat(item.price_6_months || 0))),
            price_12_months: String(Math.round(parseFloat(item.price_12_months || 0))),
            setup_fee: String(Math.round(parseFloat(item.setup_fee || 0))),
            quota_limit: item.quota_limit !== null && item.quota_limit !== undefined ? String(item.quota_limit) : '',
            is_active: Boolean(item.is_active),
        });
        setShowModal(true);
    };

    const handleNameChange = (e) => {
        const val = e.target.value;
        setData((prev) => ({
            ...prev,
            name: val,
            slug: !editingItem && !slugTouched ? slugifyText(val) : prev.slug,
        }));
    };

    const handleThumbnailChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const compressed = await compressImageClientSide(file, 1200, 0.85);
        setData('thumbnail', compressed);
        setRemoveThumbnail(false);

        const reader = new FileReader();
        reader.onload = (ev) => setThumbnailPreview(ev.target.result);
        reader.readAsDataURL(compressed);
    };

    const handleClearThumbnail = () => {
        setData('thumbnail', null);
        setThumbnailPreview(null);
        setRemoveThumbnail(true);
    };

    const handleFeatureChange = (index, value) => {
        const next = [...data.features];
        next[index] = value;
        setData('features', next);
    };

    const handleAddFeature = () => {
        setData('features', [...data.features, '']);
    };

    const handleRemoveFeature = (index) => {
        const next = data.features.filter((_, i) => i !== index);
        setData('features', next.length > 0 ? next : ['']);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        clearErrors();

        const cleanedFeatures = (data.features || [])
            .map((f) => String(f || '').trim())
            .filter(Boolean);

        const payload = {
            sku: String(data.sku || '').trim().toUpperCase(),
            name: data.name,
            slug: data.slug,
            category: data.category,
            short_description: data.short_description,
            description: data.description,
            features: JSON.stringify(cleanedFeatures),
            price_1_month: data.price_1_month === '' ? 0 : data.price_1_month,
            price_3_months: data.price_3_months === '' ? 0 : data.price_3_months,
            price_6_months: data.price_6_months === '' ? 0 : data.price_6_months,
            price_12_months: data.price_12_months === '' ? 0 : data.price_12_months,
            setup_fee: data.setup_fee === '' ? 0 : data.setup_fee,
            quota_limit: data.quota_limit === '' ? '' : data.quota_limit,
            is_active: data.is_active ? 1 : 0,
        };

        if (data.thumbnail instanceof File) {
            payload.thumbnail = data.thumbnail;
        } else if (editingItem && removeThumbnail) {
            payload.thumbnail = '';
        }

        const url = editingItem
            ? `/dns-admin/products/${editingItem.id}`
            : '/dns-admin/products';

        router.post(url, payload, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
            onError: (err) => {
                Object.entries(err || {}).forEach(([field, msg]) => {
                    setError(field, msg);
                });
            },
        });
    };

    const handleToggleStatus = (item) => {
        router.patch(
            `/dns-admin/products/${item.id}/toggle-status`,
            {},
            { preserveScroll: true }
        );
    };

    const confirmDelete = () => {
        if (!itemToDelete) return;
        router.delete(`/dns-admin/products/${itemToDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => setItemToDelete(null),
        });
    };

    if (!canView) {
        return (
            <AdminLayout title="Katalog Produk" breadcrumbs={[{ label: 'Katalog Produk' }]}>
                <Head title="Akses Ditolak" />
                <div className="alert alert-danger">
                    Anda tidak memiliki izin untuk mengakses halaman Katalog Produk.
                </div>
            </AdminLayout>
        );
    }

    const items = products.data || [];
    const links = products.links || [];

    return (
        <AdminLayout
            title="Katalog Produk Langganan"
            breadcrumbs={[
                { label: 'Dashboard', href: '/dns-admin' },
                { label: 'Katalog Produk' },
            ]}
        >
            <Head title="Katalog Produk Langganan" />

            <div className="row g-5 g-xl-10 mb-5">
                <div className="col-md-4">
                    <div className="card card-flush h-100">
                        <div className="card-body d-flex flex-column justify-content-between">
                            <span className="text-gray-500 fw-semibold fs-7 text-uppercase">Total Produk</span>
                            <div className="d-flex align-items-baseline mt-2">
                                <span className="fs-2hx fw-bold text-gray-900">{stats.total_products ?? products.total ?? 0}</span>
                                <span className="ms-2 text-muted fs-7">Item terdaftar</span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card card-flush h-100">
                        <div className="card-body d-flex flex-column justify-content-between">
                            <span className="text-gray-500 fw-semibold fs-7 text-uppercase">Produk Aktif</span>
                            <div className="d-flex align-items-baseline mt-2">
                                <span className="fs-2hx fw-bold text-success">{stats.active_products ?? 0}</span>
                                <span className="ms-2 text-muted fs-7">
                                    Aktif • {stats.inactive_products ?? 0} Nonaktif
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card card-flush h-100">
                        <div className="card-body d-flex flex-column justify-content-between">
                            <span className="text-gray-500 fw-semibold fs-7 text-uppercase">Nilai Katalog Aktif</span>
                            <div className="d-flex align-items-baseline mt-2">
                                <span className="fs-2hx fw-bold text-primary">{formatRupiah(stats.catalog_value ?? 0)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="card card-flush">
                <div className="card-header align-items-center py-5 gap-2 gap-md-5">
                    <div className="card-title flex-wrap gap-3">
                        <div className="d-flex align-items-center position-relative my-1">
                            <i className="ki-outline ki-magnifier fs-3 position-absolute ms-4"></i>
                            <input
                                type="text"
                                className="form-control form-control-solid w-250px ps-12"
                                placeholder="Cari SKU, nama, slug..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <select
                            className="form-select form-select-solid w-200px"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                        >
                            <option value="All">Semua Kategori</option>
                            {categories.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>

                        <select
                            className="form-select form-select-solid w-160px"
                            value={String(statusFilter)}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">Semua Status</option>
                            <option value="1">Aktif</option>
                            <option value="0">Nonaktif</option>
                        </select>
                    </div>

                    <div className="card-toolbar">
                        {canCreate && (
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={openCreateModal}
                            >
                                <i className="ki-outline ki-plus fs-2"></i>
                                Tambah Produk
                            </button>
                        )}
                    </div>
                </div>

                <div className="card-body pt-0">
                    <div className="table-responsive position-relative">
                        {isLoading && (
                            <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-white bg-opacity-75 z-index-1">
                                <span className="spinner-border text-primary"></span>
                            </div>
                        )}

                        <table className="table align-middle table-row-dashed fs-6 gy-5">
                            <thead>
                                <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                                    <th className="min-w-250px">Produk</th>
                                    <th className="min-w-130px">Kategori</th>
                                    <th className="min-w-220px">Skema Harga</th>
                                    <th className="min-w-100px">Status</th>
                                    <th className="text-end min-w-160px">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="text-center py-10 text-muted">
                                            Belum ada data produk langganan.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <div className="symbol symbol-50px me-4">
                                                        {item.thumbnail ? (
                                                            <img
                                                                src={`/storage/${item.thumbnail}`}
                                                                alt={item.name}
                                                                className="object-fit-cover rounded"
                                                            />
                                                        ) : (
                                                            <span className="symbol-label bg-light-primary text-primary fw-bold">
                                                                <i className="ki-outline ki-package fs-2x text-primary"></i>
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="d-flex flex-column">
                                                        <span className="text-gray-900 fw-bold fs-6">
                                                            {item.name}
                                                        </span>
                                                        <span className="text-muted fs-7">
                                                            SKU: <code>{item.sku}</code> • /{item.slug}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column gap-1">
                                                    <span
                                                        className={`badge ${
                                                            CATEGORY_BADGES[item.category] ||
                                                            'badge-light-secondary'
                                                        } fw-bold align-self-start`}
                                                    >
                                                        {item.category}
                                                    </span>
                                                    <span className="text-muted fs-8">
                                                        Kuota: {item.quota_limit ? `${item.quota_limit} Slot` : 'Unlimited'}
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="d-flex flex-column fs-7">
                                                    <span>
                                                        1 Bln:{' '}
                                                        <strong className="text-gray-900">
                                                            {formatRupiah(item.price_1_month)}
                                                        </strong>
                                                    </span>
                                                    <span>
                                                        12 Bln:{' '}
                                                        <strong className="text-gray-900">
                                                            {formatRupiah(item.price_12_months)}
                                                        </strong>
                                                    </span>
                                                    {parseFloat(item.setup_fee || 0) > 0 && (
                                                        <span className="text-warning fw-bold">
                                                            Setup: {formatRupiah(item.setup_fee)}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                {item.is_active ? (
                                                    <span className="badge badge-light-success fw-bold">
                                                        Aktif
                                                    </span>
                                                ) : (
                                                    <span className="badge badge-light-danger fw-bold">
                                                        Nonaktif
                                                    </span>
                                                )}
                                            </td>
                                            <td className="text-end">
                                                <div className="d-inline-flex gap-2">
                                                    {canEdit && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="btn btn-icon btn-light-primary btn-sm"
                                                                title="Edit Produk"
                                                                onClick={() => openEditModal(item)}
                                                            >
                                                                <i className="ki-outline ki-pencil fs-4"></i>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className={`btn btn-icon btn-sm ${
                                                                    item.is_active
                                                                        ? 'btn-light-warning'
                                                                        : 'btn-light-success'
                                                                }`}
                                                                title={
                                                                    item.is_active
                                                                        ? 'Nonaktifkan Produk'
                                                                        : 'Aktifkan Produk'
                                                                }
                                                                onClick={() => handleToggleStatus(item)}
                                                            >
                                                                <i className="ki-outline ki-switch fs-4"></i>
                                                            </button>
                                                        </>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-icon btn-light-danger btn-sm"
                                                            title="Hapus Produk"
                                                            onClick={() => setItemToDelete(item)}
                                                        >
                                                            <i className="ki-outline ki-trash fs-4"></i>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="d-flex flex-stack flex-wrap pt-5">
                        <div className="d-flex align-items-center gap-3">
                            <select
                                className="form-select form-select-sm form-select-solid w-auto"
                                value={perPage}
                                onChange={handlePerPageChange}
                            >
                                {[10, 25, 50].map((val) => (
                                    <option key={val} value={val}>
                                        {val} / halaman
                                    </option>
                                ))}
                            </select>
                            <span className="fs-7 text-gray-600">
                                Menampilkan {products.from || 0} - {products.to || 0} dari{' '}
                                {products.total || 0} produk
                            </span>
                        </div>

                        {links.length > 3 && (
                            <ul className="pagination">
                                {links.map((link, idx) => (
                                    <li
                                        key={idx}
                                        className={`page-item ${link.active ? 'active' : ''} ${
                                            !link.url ? 'disabled' : ''
                                        }`}
                                    >
                                        <a
                                            href={link.url || '#'}
                                            className="page-link"
                                            onClick={(e) => handlePageClick(e, link.url)}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>

            {showModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)', overflowY: 'auto' }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
                        <div
                            className="modal-content d-flex flex-column"
                            style={{ maxHeight: 'calc(100vh - 2rem)' }}
                        >
                            <form
                                onSubmit={handleSubmit}
                                className="d-flex flex-column flex-grow-1 overflow-hidden"
                                style={{ minHeight: 0 }}
                            >
                                <div className="modal-header flex-shrink-0">
                                    <h3 className="modal-title fw-bold">
                                        {editingItem ? 'Edit Produk Langganan' : 'Tambah Produk Langganan'}
                                    </h3>
                                    <button
                                        type="button"
                                        className="btn-close"
                                        onClick={() => setShowModal(false)}
                                    ></button>
                                </div>

                                <div
                                    className="modal-body flex-grow-1"
                                    style={{ overflowY: 'auto', minHeight: 0 }}
                                >
                                    <div className="row g-4">
                                        <div className="col-md-4">
                                            <label className="form-label required fw-semibold">SKU</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.sku ? 'is-invalid' : ''}`}
                                                placeholder="PRD-PRO-YRL"
                                                value={data.sku}
                                                onChange={(e) => setData('sku', e.target.value.toUpperCase())}
                                                required
                                            />
                                            {errors.sku && <div className="invalid-feedback">{errors.sku}</div>}
                                        </div>

                                        <div className="col-md-8">
                                            <label className="form-label required fw-semibold">Nama Produk</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                                                placeholder="Lisensi Website Klien - Paket Pro"
                                                value={data.name}
                                                onChange={handleNameChange}
                                                required
                                            />
                                            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold">Slug URL</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.slug ? 'is-invalid' : ''}`}
                                                placeholder="otomatis-dari-nama"
                                                value={data.slug}
                                                onChange={(e) => {
                                                    setSlugTouched(true);
                                                    setData('slug', e.target.value);
                                                }}
                                            />
                                            {errors.slug && <div className="invalid-feedback">{errors.slug}</div>}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label required fw-semibold">Kategori</label>
                                            <select
                                                className={`form-select ${errors.category ? 'is-invalid' : ''}`}
                                                value={data.category}
                                                onChange={(e) => setData('category', e.target.value)}
                                            >
                                                {categories.map((cat) => (
                                                    <option key={cat} value={cat}>
                                                        {cat}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.category && (
                                                <div className="invalid-feedback">{errors.category}</div>
                                            )}
                                        </div>

                                        <div className="col-md-2 d-flex align-items-end">
                                            <div className="form-check form-switch mb-2">
                                                <input
                                                    id="product_is_active"
                                                    type="checkbox"
                                                    className="form-check-input"
                                                    checked={Boolean(data.is_active)}
                                                    onChange={(e) => setData('is_active', e.target.checked)}
                                                />
                                                <label className="form-check-label fw-semibold" htmlFor="product_is_active">
                                                    Aktif
                                                </label>
                                            </div>
                                        </div>

                                        <div className="col-md-6 col-lg-3">
                                            <label className="form-label required fw-semibold">Harga 1 Bulan</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.price_1_month ? 'is-invalid' : ''}`}
                                                value={formatCurrencyInput(data.price_1_month)}
                                                onChange={(e) =>
                                                    setData('price_1_month', parseCurrencyInput(e.target.value))
                                                }
                                                required
                                            />
                                            {errors.price_1_month && (
                                                <div className="invalid-feedback">{errors.price_1_month}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6 col-lg-3">
                                            <label className="form-label required fw-semibold">Harga 3 Bulan</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.price_3_months ? 'is-invalid' : ''}`}
                                                value={formatCurrencyInput(data.price_3_months)}
                                                onChange={(e) =>
                                                    setData('price_3_months', parseCurrencyInput(e.target.value))
                                                }
                                                required
                                            />
                                            {errors.price_3_months && (
                                                <div className="invalid-feedback">{errors.price_3_months}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6 col-lg-3">
                                            <label className="form-label required fw-semibold">Harga 6 Bulan</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.price_6_months ? 'is-invalid' : ''}`}
                                                value={formatCurrencyInput(data.price_6_months)}
                                                onChange={(e) =>
                                                    setData('price_6_months', parseCurrencyInput(e.target.value))
                                                }
                                                required
                                            />
                                            {errors.price_6_months && (
                                                <div className="invalid-feedback">{errors.price_6_months}</div>
                                            )}
                                        </div>

                                        <div className="col-md-6 col-lg-3">
                                            <label className="form-label required fw-semibold">Harga 12 Bulan</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.price_12_months ? 'is-invalid' : ''}`}
                                                value={formatCurrencyInput(data.price_12_months)}
                                                onChange={(e) =>
                                                    setData('price_12_months', parseCurrencyInput(e.target.value))
                                                }
                                                required
                                            />
                                            {errors.price_12_months && (
                                                <div className="invalid-feedback">{errors.price_12_months}</div>
                                            )}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Biaya Setup (Setup Fee)</label>
                                            <input
                                                type="text"
                                                className={`form-control ${errors.setup_fee ? 'is-invalid' : ''}`}
                                                value={formatCurrencyInput(data.setup_fee)}
                                                onChange={(e) =>
                                                    setData('setup_fee', parseCurrencyInput(e.target.value))
                                                }
                                            />
                                            {errors.setup_fee && (
                                                <div className="invalid-feedback">{errors.setup_fee}</div>
                                            )}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Kuota / Slot</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className={`form-control ${errors.quota_limit ? 'is-invalid' : ''}`}
                                                placeholder="Kosongkan = Unlimited"
                                                value={data.quota_limit}
                                                onChange={(e) => setData('quota_limit', e.target.value)}
                                            />
                                            {errors.quota_limit && (
                                                <div className="invalid-feedback">{errors.quota_limit}</div>
                                            )}
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold">Thumbnail (Opsional)</label>
                                            <div className="d-flex align-items-center gap-3">
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className={`form-control ${errors.thumbnail ? 'is-invalid' : ''}`}
                                                    onChange={handleThumbnailChange}
                                                />
                                                {thumbnailPreview && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-light-danger"
                                                        onClick={handleClearThumbnail}
                                                    >
                                                        Hapus
                                                    </button>
                                                )}
                                            </div>
                                            {thumbnailPreview && (
                                                <div className="mt-2">
                                                    <img
                                                        src={thumbnailPreview}
                                                        alt="Preview"
                                                        className="rounded border"
                                                        style={{ height: '64px', width: '64px', objectFit: 'cover' }}
                                                    />
                                                </div>
                                            )}
                                            {errors.thumbnail && (
                                                <div className="text-danger fs-7 mt-1">{errors.thumbnail}</div>
                                            )}
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">Deskripsi Singkat</label>
                                            <textarea
                                                rows={2}
                                                className="form-control"
                                                value={data.short_description}
                                                onChange={(e) => setData('short_description', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-semibold">Deskripsi Lengkap</label>
                                            <textarea
                                                rows={4}
                                                className="form-control"
                                                value={data.description}
                                                onChange={(e) => setData('description', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-12">
                                            <div className="d-flex align-items-center justify-content-between mb-2">
                                                <label className="form-label fw-semibold mb-0">
                                                    Daftar Fitur Produk
                                                </label>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-light-primary"
                                                    onClick={handleAddFeature}
                                                >
                                                    <i className="ki-outline ki-plus fs-5"></i> Tambah Fitur
                                                </button>
                                            </div>

                                            <div className="d-flex flex-column gap-2">
                                                {(data.features || []).map((feat, idx) => (
                                                    <div key={idx} className="input-group">
                                                        <input
                                                            type="text"
                                                            className="form-control"
                                                            placeholder={`Fitur #${idx + 1}`}
                                                            value={feat}
                                                            onChange={(e) =>
                                                                handleFeatureChange(idx, e.target.value)
                                                            }
                                                        />
                                                        <button
                                                            type="button"
                                                            className="btn btn-light-danger"
                                                            onClick={() => handleRemoveFeature(idx)}
                                                        >
                                                            <i className="ki-outline ki-trash fs-5"></i>
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer flex-shrink-0">
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={() => setShowModal(false)}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={processing}
                                    >
                                        {editingItem ? 'Simpan Perubahan' : 'Simpan Produk'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {itemToDelete && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h4 className="modal-title fw-bold">Konfirmasi Hapus</h4>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setItemToDelete(null)}
                                ></button>
                            </div>
                            <div className="modal-body">
                                Hapus produk <strong>{itemToDelete.name}</strong> ({itemToDelete.sku})?
                                Tindakan ini tidak dapat dibatalkan.
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={() => setItemToDelete(null)}
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={confirmDelete}
                                >
                                    Ya, Hapus
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
