import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    CheckCircle2,
    Package,
    Pencil,
    Plus,
    Power,
    RotateCcw,
    Search,
    Sparkles,
    Trash2,
} from 'lucide-react';
import AdminLayout from '../../../Layouts/Client/AdminLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
    BrutalModal,
    BrutalSelect,
} from '../../../Components/Client/Brutal';

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount || 0);
}

function formatShortDate(date = new Date()) {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

const PRODUCT_CATEGORIES = [
    'Paket Langganan',
    'Add-On Lisensi',
    'Modul / Fitur',
    'Setup & Infrastruktur',
];

const BILLING_TYPE_OPTIONS = [
    { value: 'monthly', label: 'Bulanan' },
    { value: 'annual', label: 'Tahunan' },
    { value: 'one_time', label: 'Sekali Bayar (One-Time)' },
];

const BILLING_TYPE_LABELS = {
    monthly: 'Bulanan',
    annual: 'Tahunan',
    one_time: 'Sekali Bayar (One-Time)',
};

const STATUS_OPTIONS = [
    { value: 'active', label: 'Aktif' },
    { value: 'draft', label: 'Draft' },
    { value: 'inactive', label: 'Nonaktif' },
];

const STATUS_LABELS = {
    active: 'Aktif',
    draft: 'Draft',
    inactive: 'Nonaktif',
};

const CATEGORY_PREFIX = {
    'Paket Langganan': 'PRD',
    'Add-On Lisensi': 'ADD',
    'Modul / Fitur': 'MOD',
    'Setup & Infrastruktur': 'SET',
};

const BILLING_BADGE_LABEL = {
    monthly: 'Langganan Bulanan',
    annual: 'Langganan Tahunan',
    one_time: 'Sekali Bayar / Setup',
};

const STATUS_BADGE_VARIANT = {
    active: 'success',
    draft: 'warning',
    inactive: 'danger',
};

const INITIAL_PRODUCTS = [
    {
        id: 1,
        sku: 'PRD-PRO-YRL',
        name: 'Lisensi Website Klien - Paket Pro Tahunan',
        category: 'Paket Langganan',
        billing_type: 'annual',
        billing_type_label: 'Tahunan',
        price: 5000000,
        is_unlimited_stock: true,
        stock_quota: null,
        status: 'active',
        status_label: 'Aktif',
        description:
            'Lisensi penuh aplikasi web bisnis hingga 3 subdomain terikat, Auto-Debit, dan Webhook Sync real-time.',
        updated_at_formatted: '08 Des 2026',
    },
    {
        id: 2,
        sku: 'PRD-BSC-MTH',
        name: 'Lisensi Website Klien - Paket Basic Bulanan',
        category: 'Paket Langganan',
        billing_type: 'monthly',
        billing_type_label: 'Bulanan',
        price: 250000,
        is_unlimited_stock: true,
        stock_quota: null,
        status: 'active',
        status_label: 'Aktif',
        description:
            'Paket langganan bulanan untuk 1 domain website klien dengan SSL otomatis dan backup harian 7 hari.',
        updated_at_formatted: '08 Des 2026',
    },
    {
        id: 3,
        sku: 'ADD-DOM-SSL',
        name: 'Custom Domain + SSL Dedicated',
        category: 'Add-On Lisensi',
        billing_type: 'annual',
        billing_type_label: 'Tahunan',
        price: 750000,
        is_unlimited_stock: false,
        stock_quota: 25,
        status: 'active',
        status_label: 'Aktif',
        description:
            'Binding domain tambahan di luar kuota paket utama lengkap dengan sertifikat SSL TLS 1.3.',
        updated_at_formatted: '08 Des 2026',
    },
    {
        id: 4,
        sku: 'MOD-WHK-PRO',
        name: 'Modul Dedicated Webhook Sync & Audit Log',
        category: 'Modul / Fitur',
        billing_type: 'monthly',
        billing_type_label: 'Bulanan',
        price: 350000,
        is_unlimited_stock: false,
        stock_quota: 12,
        status: 'active',
        status_label: 'Aktif',
        description:
            'Antrean webhook khusus berlatensi rendah dengan retry otomatis dan retensi audit log 90 hari.',
        updated_at_formatted: '08 Des 2026',
    },
    {
        id: 5,
        sku: 'SET-INF-001',
        name: 'Biaya Setup Awal, Provisioning & Migrasi Database',
        category: 'Setup & Infrastruktur',
        billing_type: 'one_time',
        billing_type_label: 'Sekali Bayar (One-Time)',
        price: 1500000,
        is_unlimited_stock: false,
        stock_quota: 5,
        status: 'draft',
        status_label: 'Draft',
        description:
            'Layanan onboarding satu kali untuk provisioning instance terisolasi, DNS, dan migrasi database klien.',
        updated_at_formatted: '08 Des 2026',
    },
    {
        id: 6,
        sku: 'ADD-STG-ENV',
        name: 'Staging Environment & Auto-Backup Harian',
        category: 'Setup & Infrastruktur',
        billing_type: 'monthly',
        billing_type_label: 'Bulanan',
        price: 450000,
        is_unlimited_stock: false,
        stock_quota: 0,
        status: 'inactive',
        status_label: 'Nonaktif',
        description:
            'Lingkungan staging terpisah untuk pengujian rilis sebelum deploy ke domain produksi klien.',
        updated_at_formatted: '08 Des 2026',
    },
];

const INITIAL_FORM_DATA = {
    name: '',
    sku: '',
    category: PRODUCT_CATEGORIES[0],
    billing_type: 'annual',
    price: '',
    is_unlimited_stock: false,
    stock_quota: '10',
    status: 'active',
    description: '',
};

export default function Products() {
    const [products, setProducts] = useState(INITIAL_PRODUCTS);
    const [flashSuccess, setFlashSuccess] = useState('');

    // Filter state (pure client-side)
    const [searchText, setSearchText] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');

    // Modal Create / Edit state
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState(INITIAL_FORM_DATA);
    const [formErrors, setFormErrors] = useState({});

    // Modal Delete confirmation state
    const [deleteTarget, setDeleteTarget] = useState(null);

    const updateField = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setFormErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const filteredProducts = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        return products.filter((product) => {
            const matchesSearch =
                q === '' ||
                product.name.toLowerCase().includes(q) ||
                product.sku.toLowerCase().includes(q) ||
                product.category.toLowerCase().includes(q);

            const matchesCategory =
                categoryFilter === 'all' || product.category === categoryFilter;

            const matchesStatus =
                statusFilter === 'all' || product.status === statusFilter;

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [products, searchText, categoryFilter, statusFilter]);

    const metrics = useMemo(() => {
        return {
            total_products: products.length,
            active_products: products.filter((p) => p.status === 'active').length,
            total_catalog_value: products.reduce(
                (sum, p) => sum + (Number(p.price) || 0),
                0
            ),
        };
    }, [products]);

    const hasActiveFilters =
        Boolean(searchText) || categoryFilter !== 'all' || statusFilter !== 'all';

    const handleResetFilters = () => {
        setSearchText('');
        setCategoryFilter('all');
        setStatusFilter('all');
    };

    const openCreateModal = () => {
        setFormErrors({});
        setEditingProduct(null);
        setFormData(INITIAL_FORM_DATA);
        setFormModalOpen(true);
    };

    const openEditModal = (product) => {
        setFormErrors({});
        setEditingProduct(product);
        setFormData({
            name: product.name,
            sku: product.sku,
            category: product.category,
            billing_type: product.billing_type,
            price: String(product.price),
            is_unlimited_stock: Boolean(product.is_unlimited_stock),
            stock_quota: product.stock_quota !== null ? String(product.stock_quota) : '0',
            status: product.status,
            description: product.description || '',
        });
        setFormModalOpen(true);
    };

    const handleAutoGenerateSku = () => {
        const prefix = CATEGORY_PREFIX[formData.category] || 'PRD';
        const cleanWords = (formData.name || 'ITEM')
            .replace(/[^a-zA-Z0-9\s]/g, '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
        const codePart =
            cleanWords.length >= 2
                ? (cleanWords[0].slice(0, 2) + cleanWords[1].slice(0, 1)).toUpperCase()
                : (cleanWords[0] || 'ITM').slice(0, 3).toUpperCase().padEnd(3, 'X');
        const numPart = String(Math.floor(100 + Math.random() * 900));
        updateField('sku', `${prefix}-${codePart}-${numPart}`);
    };

    const handleSubmitProduct = (e) => {
        e.preventDefault();

        const nextErrors = {};
        const normalizedName = formData.name.trim();
        const normalizedSku = formData.sku.trim().toUpperCase();
        const parsedPrice = Number(formData.price);
        const parsedQuota = Number(formData.stock_quota);

        if (!normalizedName) {
            nextErrors.name = 'Nama barang wajib diisi.';
        }

        if (!normalizedSku) {
            nextErrors.sku = 'Kode / SKU wajib diisi.';
        } else {
            const duplicateSku = products.some(
                (item) =>
                    item.sku.toUpperCase() === normalizedSku &&
                    item.id !== editingProduct?.id
            );
            if (duplicateSku) {
                nextErrors.sku = `SKU ${normalizedSku} sudah digunakan di katalog.`;
            }
        }

        if (formData.price === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
            nextErrors.price = 'Harga harus berupa angka 0 atau lebih.';
        }

        if (!formData.is_unlimited_stock) {
            if (
                formData.stock_quota === '' ||
                Number.isNaN(parsedQuota) ||
                parsedQuota < 0
            ) {
                nextErrors.stock_quota = 'Kuota slot harus berupa angka 0 atau lebih.';
            }
        }

        if (Object.keys(nextErrors).length > 0) {
            setFormErrors(nextErrors);
            return;
        }

        const payload = {
            sku: normalizedSku,
            name: normalizedName,
            category: formData.category,
            billing_type: formData.billing_type,
            billing_type_label:
                BILLING_TYPE_LABELS[formData.billing_type] || formData.billing_type,
            price: Math.trunc(parsedPrice),
            is_unlimited_stock: Boolean(formData.is_unlimited_stock),
            stock_quota: formData.is_unlimited_stock ? null : Math.trunc(parsedQuota),
            status: formData.status,
            status_label: STATUS_LABELS[formData.status] || formData.status,
            description: formData.description.trim(),
            updated_at_formatted: formatShortDate(),
        };

        if (editingProduct) {
            setProducts((prev) =>
                prev.map((item) =>
                    item.id === editingProduct.id ? { ...item, ...payload } : item
                )
            );
            setFlashSuccess(
                `Barang ${payload.sku} (${payload.name}) berhasil diperbarui.`
            );
        } else {
            const nextId =
                products.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
            setProducts((prev) => [{ id: nextId, ...payload }, ...prev]);
            setFlashSuccess(
                `Barang ${payload.sku} (${payload.name}) berhasil ditambahkan ke katalog.`
            );
        }

        setFormModalOpen(false);
    };

    const handleToggleStatus = (product) => {
        const nextStatus = product.status === 'active' ? 'inactive' : 'active';
        const nextLabel = STATUS_LABELS[nextStatus] || nextStatus;

        setProducts((prev) =>
            prev.map((item) =>
                item.id === product.id
                    ? {
                          ...item,
                          status: nextStatus,
                          status_label: nextLabel,
                          updated_at_formatted: formatShortDate(),
                      }
                    : item
            )
        );
        setFlashSuccess(`Status ${product.sku} diubah menjadi ${nextLabel}.`);
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        const { id, sku, name } = deleteTarget;
        setProducts((prev) => prev.filter((item) => item.id !== id));
        setDeleteTarget(null);
        setFlashSuccess(`Barang ${sku} (${name}) telah dihapus dari katalog.`);
    };

    return (
        <AdminLayout maxWidth="max-w-5xl">
            <Head title="List Produk & Item Layanan" />

            {/* Flash Alert */}
            {flashSuccess && (
                <div
                    role="status"
                    className="rounded-none mb-5 flex items-center gap-2.5 border-2 border-[#111111] bg-[#7CE38B] px-4 py-3 text-sm font-bold text-[#111111] shadow-[3px_3px_0px_#111111]"
                >
                    <CheckCircle2 className="h-4 w-4 shrink-0 stroke-[2.5]" />
                    <span>{flashSuccess}</span>
                </div>
            )}

            {/* Header Bagian */}
            <section className="mb-6 flex flex-col gap-4 border-b-2 border-[#111111] pb-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="font-mono text-xl font-bold uppercase tracking-tight text-[#111111] sm:text-2xl">
                        LIST PRODUK &amp; ITEM LAYANAN
                    </h1>
                    <p className="mt-1 text-sm font-medium text-[#111111]/80">
                        Kelola katalog paket langganan, add-on lisensi, modul, dan biaya setup yang dapat ditagihkan ke website klien.
                    </p>
                </div>

                <BrutalButton
                    variant="primary"
                    size="md"
                    onClick={openCreateModal}
                    className="self-start shadow-[3px_3px_0px_#111111] sm:self-center shrink-0"
                >
                    <Plus className="h-4 w-4 stroke-[2.6]" />
                    <span>+ Tambah Barang</span>
                </BrutalButton>
            </section>

            {/* Ringkasan Metrik Singkat (3 Kotak Sejajar) */}
            <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-none border-2 border-[#111111] bg-[#FFFFFF] p-4 shadow-[3px_3px_0px_#111111]">
                    <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                        Total Barang
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                        {metrics.total_products}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#111111]/75">
                        Item terdaftar di katalog
                    </div>
                </div>

                <div className="rounded-none border-2 border-[#111111] bg-[#7CE38B]/30 p-4 shadow-[3px_3px_0px_#111111]">
                    <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                        Barang Aktif
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                        {metrics.active_products}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#111111]/75">
                        Siap ditagihkan ke klien
                    </div>
                </div>

                <div className="rounded-none border-2 border-[#111111] bg-[#F5D547]/35 p-4 shadow-[3px_3px_0px_#111111]">
                    <div className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                        Total Nilai Katalog / Setup
                    </div>
                    <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                        {formatRupiah(metrics.total_catalog_value)}
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#111111]/75">
                        Akumulasi nilai unit katalog
                    </div>
                </div>
            </section>

            {/* Baris Filter & Pencarian Tajam */}
            <BrutalCard className="mb-6" shadow="sm" padding="p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
                    <div className="md:col-span-5">
                        <label
                            htmlFor="product-search"
                            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]"
                        >
                            Cari Barang / SKU / Kategori
                        </label>
                        <div className="flex items-stretch">
                            <span className="rounded-none inline-flex items-center border-2 border-r-0 border-[#111111] bg-[#FDF8EE] px-3">
                                <Search className="h-4 w-4 stroke-[2.3] text-[#111111]" />
                            </span>
                            <input
                                id="product-search"
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Cari PRD-PRO-YRL, SSL, atau nama barang..."
                                className="rounded-none w-full border-2 border-[#111111] bg-[#FFFFFF] px-3 py-2 text-sm font-medium text-[#111111] placeholder:text-[#111111]/45 focus:bg-[#FDF8EE] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="md:col-span-3">
                        <BrutalSelect
                            label="Kategori"
                            name="filter_category"
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Kategori' },
                                ...PRODUCT_CATEGORIES.map((cat) => ({
                                    value: cat,
                                    label: cat,
                                })),
                            ]}
                            selectClassName="py-2"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <BrutalSelect
                            label="Status"
                            name="filter_status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: 'all', label: 'Semua Status' },
                                ...STATUS_OPTIONS,
                            ]}
                            selectClassName="py-2"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <BrutalButton
                            variant="secondary"
                            size="md"
                            fullWidth
                            onClick={handleResetFilters}
                            disabled={!hasActiveFilters}
                        >
                            <RotateCcw className="h-3.5 w-3.5 stroke-[2.2]" />
                            <span>Reset</span>
                        </BrutalButton>
                    </div>
                </div>
            </BrutalCard>

            {/* Tabel List Produk atau Empty State */}
            {filteredProducts.length === 0 ? (
                <BrutalCard shadow="lg" padding="p-8 sm:p-10">
                    <div className="mx-auto flex max-w-md flex-col items-center text-center">
                        <div className="rounded-none mb-4 flex h-14 w-14 items-center justify-center border-2 border-[#111111] bg-[#F5D547] shadow-[3px_3px_0px_#111111]">
                            <Package className="h-7 w-7 stroke-[2.2] text-[#111111]" />
                        </div>
                        <h2 className="text-lg font-bold text-[#111111]">
                            {hasActiveFilters
                                ? 'Tidak Ada Barang Sesuai Filter'
                                : 'Katalog Produk Masih Kosong'}
                        </h2>
                        <p className="mt-1.5 text-sm font-medium text-[#111111]/75">
                            {hasActiveFilters
                                ? 'Coba ubah kata kunci pencarian atau reset filter kategori dan status.'
                                : 'Tambahkan paket langganan, add-on lisensi, atau biaya setup pertama Anda.'}
                        </p>
                        <div className="mt-5 flex flex-wrap justify-center gap-3">
                            {hasActiveFilters && (
                                <BrutalButton variant="secondary" onClick={handleResetFilters}>
                                    Reset Filter
                                </BrutalButton>
                            )}
                            <BrutalButton variant="primary" onClick={openCreateModal}>
                                <Plus className="h-4 w-4 stroke-[2.5]" />
                                <span>+ Tambah Barang</span>
                            </BrutalButton>
                        </div>
                    </div>
                </BrutalCard>
            ) : (
                <div className="rounded-none border-2 border-[#111111] bg-[#FFFFFF] shadow-[4px_4px_0px_#111111]">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="border-b-2 border-[#111111] bg-[#FDF8EE] font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                                    <th className="px-4 py-3.5">Kode / SKU &amp; Nama Barang</th>
                                    <th className="px-4 py-3.5">Kategori &amp; Tipe Tagihan</th>
                                    <th className="px-4 py-3.5">Harga</th>
                                    <th className="px-4 py-3.5">Stok / Kuota</th>
                                    <th className="px-4 py-3.5">Status</th>
                                    <th className="px-4 py-3.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-[#111111] text-sm">
                                {filteredProducts.map((product) => {
                                    const stockEmpty =
                                        !product.is_unlimited_stock && product.stock_quota === 0;
                                    const stockLow =
                                        !product.is_unlimited_stock &&
                                        product.stock_quota > 0 &&
                                        product.stock_quota <= 5;

                                    return (
                                        <tr
                                            key={product.id}
                                            className="transition-colors hover:bg-[#FDF8EE]/70"
                                        >
                                            <td className="px-4 py-4 align-top">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="rounded-none border border-[#111111] bg-[#F5D547] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#111111]">
                                                        {product.sku}
                                                    </span>
                                                    <span className="font-mono text-[11px] font-medium tabular-nums text-[#111111]/65">
                                                        Update: {product.updated_at_formatted}
                                                    </span>
                                                </div>
                                                <div className="mt-1.5 font-bold text-[#111111]">
                                                    {product.name}
                                                </div>
                                                {product.description && (
                                                    <p className="mt-0.5 line-clamp-2 max-w-xs text-xs font-medium text-[#111111]/75">
                                                        {product.description}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="px-4 py-4 align-top">
                                                <div className="font-bold text-[#111111]">
                                                    {product.category}
                                                </div>
                                                <div className="mt-1.5">
                                                    <BrutalBadge variant="neutral">
                                                        {BILLING_BADGE_LABEL[product.billing_type] ||
                                                            product.billing_type_label}
                                                    </BrutalBadge>
                                                </div>
                                            </td>

                                            <td className="px-4 py-4 align-top whitespace-nowrap">
                                                <span className="font-mono text-sm font-bold tabular-nums text-[#111111]">
                                                    {formatRupiah(product.price)}
                                                </span>
                                            </td>

                                            <td className="px-4 py-4 align-top whitespace-nowrap">
                                                {product.is_unlimited_stock ? (
                                                    <BrutalBadge variant="neutral" tabular>
                                                        Unlimited
                                                    </BrutalBadge>
                                                ) : stockEmpty ? (
                                                    <BrutalBadge variant="danger" tabular>
                                                        0 Slot (Habis)
                                                    </BrutalBadge>
                                                ) : stockLow ? (
                                                    <BrutalBadge variant="warning" tabular>
                                                        {product.stock_quota} Slot
                                                    </BrutalBadge>
                                                ) : (
                                                    <BrutalBadge variant="neutral" tabular>
                                                        {product.stock_quota} Slot
                                                    </BrutalBadge>
                                                )}
                                            </td>

                                            <td className="px-4 py-4 align-top whitespace-nowrap">
                                                <BrutalBadge
                                                    variant={
                                                        STATUS_BADGE_VARIANT[product.status] || 'neutral'
                                                    }
                                                >
                                                    {product.status_label}
                                                </BrutalBadge>
                                            </td>

                                            <td className="px-4 py-4 align-top">
                                                <div className="flex flex-wrap justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(product)}
                                                        className="rounded-none inline-flex cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#111111] hover:bg-[#F5D547]"
                                                        title="Edit Barang"
                                                    >
                                                        <Pencil className="h-3.5 w-3.5 stroke-[2.2]" />
                                                        <span>Edit</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleStatus(product)}
                                                        className="rounded-none inline-flex cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#111111] hover:bg-[#7CE38B]"
                                                        title="Toggle Aktif/Nonaktif"
                                                    >
                                                        <Power className="h-3.5 w-3.5 stroke-[2.2]" />
                                                        <span>
                                                            {product.status === 'active'
                                                                ? 'Nonaktifkan'
                                                                : 'Aktifkan'}
                                                        </span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(product)}
                                                        className="rounded-none inline-flex cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#F27D93] px-2.5 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#111111] hover:bg-[#ef657f]"
                                                        title="Hapus Barang"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5 stroke-[2.2]" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal Tambah / Edit Barang */}
            <BrutalModal
                open={formModalOpen}
                onClose={() => setFormModalOpen(false)}
                title={editingProduct ? `Edit Barang • ${editingProduct.sku}` : 'Tambah Barang Baru'}
                maxWidth="max-w-2xl"
                headerBg="bg-[#F5D547]"
            >
                <form onSubmit={handleSubmitProduct} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <BrutalInput
                            label="Nama Barang"
                            name="name"
                            value={formData.name}
                            onChange={(e) => updateField('name', e.target.value)}
                            placeholder="Lisensi Multi-Domain Starter"
                            error={formErrors.name}
                            required
                        />

                        <div>
                            <label
                                htmlFor="sku"
                                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]"
                            >
                                Kode / SKU <span className="text-[#F27D93]">*</span>
                            </label>
                            <div className="flex items-stretch gap-2">
                                <input
                                    id="sku"
                                    name="sku"
                                    type="text"
                                    value={formData.sku}
                                    onChange={(e) =>
                                        updateField('sku', e.target.value.toUpperCase())
                                    }
                                    placeholder="PRD-STR-001"
                                    required
                                    className="rounded-none w-full border-2 border-[#111111] bg-[#FFFFFF] px-3 py-2.5 font-mono text-sm font-bold uppercase tabular-nums text-[#111111] placeholder:text-[#111111]/45 focus:bg-[#FDF8EE] focus:shadow-[3px_3px_0px_#111111] focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={handleAutoGenerateSku}
                                    className="rounded-none inline-flex shrink-0 cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#FDF8EE] px-3 py-2 text-xs font-bold hover:bg-[#7CE38B]"
                                    title="Generate SKU Otomatis"
                                >
                                    <Sparkles className="h-3.5 w-3.5 stroke-[2.2]" />
                                    <span>Auto</span>
                                </button>
                            </div>
                            {formErrors.sku && (
                                <p className="mt-1.5 inline-block border border-[#111111] bg-[#F27D93] px-2 py-1 text-xs font-bold text-[#111111]">
                                    {formErrors.sku}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <BrutalSelect
                            label="Kategori"
                            name="category"
                            value={formData.category}
                            onChange={(e) => updateField('category', e.target.value)}
                            options={PRODUCT_CATEGORIES}
                            error={formErrors.category}
                            required
                        />

                        <BrutalSelect
                            label="Tipe Penagihan"
                            name="billing_type"
                            value={formData.billing_type}
                            onChange={(e) => updateField('billing_type', e.target.value)}
                            options={BILLING_TYPE_OPTIONS}
                            error={formErrors.billing_type}
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <BrutalInput
                            label="Harga (IDR)"
                            name="price"
                            type="number"
                            min="0"
                            step="1000"
                            prefix="Rp"
                            value={formData.price}
                            onChange={(e) => updateField('price', e.target.value)}
                            placeholder="500000"
                            inputClassName="font-mono font-bold tabular-nums"
                            helperText={
                                formData.price !== ''
                                    ? `Preview: ${formatRupiah(Number(formData.price))}`
                                    : 'Masukkan nominal dalam Rupiah penuh'
                            }
                            error={formErrors.price}
                            required
                        />

                        <div>
                            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]">
                                Stok / Kuota Slot
                            </label>
                            <div className="space-y-2">
                                <label className="rounded-none flex cursor-pointer items-center gap-2.5 border-2 border-[#111111] bg-[#FDF8EE] px-3 py-2 text-xs font-bold">
                                    <input
                                        type="checkbox"
                                        checked={formData.is_unlimited_stock}
                                        onChange={(e) =>
                                            updateField('is_unlimited_stock', e.target.checked)
                                        }
                                        className="rounded-none h-4 w-4 accent-[#111111]"
                                    />
                                    <span>Kuota Unlimited</span>
                                </label>
                                {!formData.is_unlimited_stock && (
                                    <input
                                        type="number"
                                        name="stock_quota"
                                        min="0"
                                        value={formData.stock_quota}
                                        onChange={(e) =>
                                            updateField('stock_quota', e.target.value)
                                        }
                                        placeholder="Jumlah slot tersedia"
                                        className="rounded-none w-full border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2 font-mono text-sm font-bold tabular-nums text-[#111111] focus:bg-[#FDF8EE] focus:shadow-[3px_3px_0px_#111111] focus:outline-none"
                                        required
                                    />
                                )}
                            </div>
                            {formErrors.stock_quota && (
                                <p className="mt-1.5 inline-block border border-[#111111] bg-[#F27D93] px-2 py-1 text-xs font-bold text-[#111111]">
                                    {formErrors.stock_quota}
                                </p>
                            )}
                        </div>
                    </div>

                    <BrutalSelect
                        label="Status Publikasi"
                        name="status"
                        value={formData.status}
                        onChange={(e) => updateField('status', e.target.value)}
                        options={STATUS_OPTIONS}
                        error={formErrors.status}
                        required
                    />

                    <div>
                        <label
                            htmlFor="description"
                            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]"
                        >
                            Deskripsi Singkat
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            rows={3}
                            value={formData.description}
                            onChange={(e) => updateField('description', e.target.value)}
                            placeholder="Jelaskan cakupan layanan, kuota domain, atau integrasi Webhook Sync..."
                            className="rounded-none w-full border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#111111] placeholder:text-[#111111]/45 focus:bg-[#FDF8EE] focus:shadow-[3px_3px_0px_#111111] focus:outline-none"
                        />
                        {formErrors.description && (
                            <p className="mt-1.5 inline-block border border-[#111111] bg-[#F27D93] px-2 py-1 text-xs font-bold text-[#111111]">
                                {formErrors.description}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col-reverse gap-2.5 border-t-2 border-[#111111] pt-4 sm:flex-row sm:justify-end">
                        <BrutalButton
                            variant="secondary"
                            onClick={() => setFormModalOpen(false)}
                        >
                            Batal
                        </BrutalButton>
                        <BrutalButton type="submit" variant="primary">
                            <span>Simpan Barang</span>
                        </BrutalButton>
                    </div>
                </form>
            </BrutalModal>

            {/* Modal Konfirmasi Hapus */}
            <BrutalModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Konfirmasi Hapus Barang"
                headerBg="bg-[#F27D93]"
            >
                {deleteTarget && (
                    <div className="space-y-4">
                        <div className="border-2 border-[#111111] bg-[#FDF8EE] p-4 text-sm">
                            <p className="font-bold text-[#111111]">
                                Hapus item ini dari katalog?
                            </p>
                            <p className="mt-1.5 font-mono text-xs font-bold tabular-nums text-[#111111]">
                                {deleteTarget.sku} — {deleteTarget.name}
                            </p>
                            <p className="mt-2 text-xs font-medium text-[#111111]/80">
                                Tindakan ini menghapus data barang dari daftar katalog. Langganan aktif yang sudah terbit sebelumnya tidak ikut terhapus.
                            </p>
                        </div>

                        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                            <BrutalButton
                                variant="secondary"
                                onClick={() => setDeleteTarget(null)}
                            >
                                Batal
                            </BrutalButton>
                            <BrutalButton variant="danger" onClick={handleConfirmDelete}>
                                <Trash2 className="h-4 w-4 stroke-[2.3]" />
                                <span>Ya, Hapus Barang</span>
                            </BrutalButton>
                        </div>
                    </div>
                )}
            </BrutalModal>
        </AdminLayout>
    );
}
