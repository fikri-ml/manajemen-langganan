import React, { useState, useEffect } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

const KEEN_ICONS = [
    { class: 'ki-outline ki-element-11', label: 'Grid / Dashboard' },
    { class: 'ki-outline ki-home-2', label: 'Home' },
    { class: 'ki-outline ki-heart', label: 'Donasi / Heart' },
    { class: 'ki-outline ki-people', label: 'Donatur / People' },
    { class: 'ki-outline ki-wallet', label: 'Keuangan / Wallet' },
    { class: 'ki-outline ki-parcel', label: 'Penyaluran / Package' },
    { class: 'ki-outline ki-shield-tick', label: 'RBAC / Role' },
    { class: 'ki-outline ki-profile-user', label: 'User Admin' },
    { class: 'ki-outline ki-category', label: 'Master Menu' },
    { class: 'ki-outline ki-geolocation', label: 'Identitas / Location' },
    { class: 'ki-outline ki-setting-2', label: 'Pengaturan' },
    { class: 'ki-outline ki-folder', label: 'Folder' },
    { class: 'ki-outline ki-file', label: 'Dokumen' },
    { class: 'ki-outline ki-chart-line-up', label: 'Analitik' },
    { class: 'ki-outline ki-bank', label: 'Kas & Bank' },
    { class: 'ki-outline ki-badge', label: 'Badge' },
    { class: 'ki-outline ki-calculator', label: 'Kalkulator' },
    { class: 'ki-outline ki-lock', label: 'Keamanan' },
    { class: 'ki-outline ki-user-tick', label: 'User Verifikasi' },
    { class: 'ki-outline ki-shop', label: 'Toko / Program' },
    { class: 'ki-outline ki-key', label: 'Kunci Akses' },
    { class: 'ki-outline ki-tag', label: 'Kategori / Tag' },
    { class: 'ki-outline ki-verify', label: 'Verifikasi' },
    { class: 'ki-outline ki-briefcase', label: 'Organisasi' },
    { class: 'ki-outline ki-clipboard', label: 'Laporan' },
    { class: 'ki-outline ki-handcart', label: 'Transaksi' },
    { class: 'ki-outline ki-crown', label: 'Superadmin' },
    { class: 'ki-outline ki-notification-status', label: 'Notifikasi' },
    { class: 'ki-outline ki-message-text-2', label: 'Support / Pesan' },
    { class: 'ki-outline ki-trash', label: 'Hapus / Trash' },
    { class: 'ki-outline ki-plus', label: 'Tambah / Plus' },
    { class: 'ki-outline ki-pencil', label: 'Sunting / Edit' },
    { class: 'ki-outline ki-eye', label: 'Detail / View' },
    { class: 'ki-solid ki-element-11', label: 'Solid Grid' },
    { class: 'ki-solid ki-home', label: 'Solid Home' },
    { class: 'ki-solid ki-heart', label: 'Solid Heart' },
    { class: 'ki-solid ki-people', label: 'Solid People' },
    { class: 'ki-solid ki-wallet', label: 'Solid Wallet' },
    { class: 'ki-solid ki-shield-tick', label: 'Solid Shield' },
    { class: 'ki-solid ki-profile-user', label: 'Solid User' },
    { class: 'ki-solid ki-setting-2', label: 'Solid Setting' },
];

export default function MenusIndex({ menus = {}, parentMenus = [], filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('menus.view');
    const canCreate = isSuperAdmin || userPermissions.includes('menus.create');
    const canEdit = isSuperAdmin || userPermissions.includes('menus.edit');
    const canDelete = isSuperAdmin || userPermissions.includes('menus.delete');
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || menus.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [menuToDelete, setMenuToDelete] = useState(null);
    const [editingMenu, setEditingMenu] = useState(null);
    const [showIconPicker, setShowIconPicker] = useState(false);
    const [iconSearch, setIconSearch] = useState('');
    const [selectedMenuDetail, setSelectedMenuDetail] = useState(null);
    const [showPermissionModal, setShowPermissionModal] = useState(false);

    const openPermissionModal = (menu) => {
        setSelectedMenuDetail(menu);
        setShowPermissionModal(true);
    };

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id: '',
        parent_id: '',
        name: '',
        slug: '',
        route: '',
        icon: 'ki-outline ki-element-11',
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
                    '/dns-admin/menus/search',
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
            '/dns-admin/menus/search',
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
            '/dns-admin/menus/search',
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

    // Auto-generate slug when name changes in Create mode
    const handleNameChange = (e) => {
        const val = e.target.value;
        setData('name', val);
        if (!editingMenu) {
            const generatedSlug = val
                .toLowerCase()
                .replace(/[^a-z0-9 -]/g, '')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-');
            setData('slug', generatedSlug);
        }
    };

    const filteredIcons = KEEN_ICONS.filter(
        (ico) =>
            ico.label.toLowerCase().includes(iconSearch.toLowerCase()) ||
            ico.class.toLowerCase().includes(iconSearch.toLowerCase())
    );

    const openCreateModal = () => {
        setEditingMenu(null);
        reset();
        clearErrors();
        setShowIconPicker(false);
        setIconSearch('');
        setShowModal(true);
    };

    const openEditModal = (menu) => {
        setEditingMenu(menu);
        clearErrors();
        setShowIconPicker(false);
        setIconSearch('');
        setData({
            id: menu.id,
            parent_id: menu.parent_id || '',
            name: menu.name,
            slug: menu.slug,
            route: menu.route || '',
            icon: menu.icon || 'ki-outline ki-element-11',
            order: menu.order || 0,
            is_active: menu.is_active ?? true,
        });
        setShowModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingMenu) {
            put(`/dns-admin/menus/${editingMenu.id}`, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        } else {
            post('/dns-admin/menus', {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        }
    };

    const promptDeleteMenu = (menu) => {
        if (menu.children_count > 0) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.error(`Menu "${menu.name}" memiliki sub-menu dan tidak dapat dihapus.`);
            }
            return;
        }

        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Menu Ini?',
                text: `Apakah Anda yakin ingin menghapus menu "${menu.name}"? Hak akses terkait akan terhapus.`,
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
                    performDelete(menu);
                }
            });
        } else {
            setMenuToDelete(menu);
        }
    };

    const performDelete = (menu) => {
        router.delete(`/dns-admin/menus/${menu.id}`, {
            onSuccess: () => {
                setMenuToDelete(null);
            },
            onError: () => {
                setMenuToDelete(null);
            },
        });
    };

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Menu
        </button>
    ) : null;

    const menuItems = menus.data || [];

    return (
        <AdminLayout
            title="Kelola Master Menu"
            breadcrumbs={[{ label: 'System' }, { label: 'Master Menu' }]}
            actions={actions}
        >
            <Head title="Kelola Master Menu - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search Header */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-2">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {menus.total || 0} Menus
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
                            placeholder="Cari Menu..."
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
                                <span className="text-gray-800 fw-bold fs-7">Memuat menu...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO</th>
                                    <th className="min-w-200px">MENU & ICON</th>
                                    <th className="min-w-150px">SLUG</th>
                                    <th className="min-w-150px">PARENT MENU</th>
                                    <th className="min-w-150px">ROUTE / URL</th>
                                    <th className="min-w-180px">HAK AKSES</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-100px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {menuItems.length > 0 ? (
                                    menuItems.map((m, index) => {
                                        const isSubMenu = !!m.parent_id;
                                        const rowNo = (menus.from || 1) + index;
                                        return (
                                            <tr key={m.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 fw-semibold text-muted">
                                                    {rowNo}
                                                </td>

                                                {/* Name & Icon */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="symbol symbol-35px symbol-circle bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center">
                                                            <i className={`${m.icon || 'ki-outline ki-element-11'} fs-4 text-primary`}></i>
                                                        </div>
                                                        <div className="d-flex flex-column">
                                                            <span className={`fw-bold fs-6 ${isSubMenu ? 'ps-3 text-gray-800' : 'text-gray-900'}`}>
                                                                {isSubMenu && <span className="text-muted me-1">↳</span>}
                                                                {m.name}
                                                            </span>
                                                            <span className="text-muted fs-8">ID #{m.id} (Order #{m.order})</span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Slug */}
                                                <td>
                                                    <span className="badge badge-light-info text-info fw-semibold font-monospace fs-8 px-2 py-1">
                                                        {m.slug}
                                                    </span>
                                                </td>

                                                {/* Parent Menu */}
                                                <td>
                                                    {m.parent ? (
                                                        <span className="badge badge-light-warning text-warning-emphasis fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            <i className="ki-outline ki-folder fs-8 me-1 text-warning"></i>
                                                            {m.parent.name}
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">
                                                            Root (Top Level)
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Route */}
                                                <td>
                                                    <span className="text-gray-700 fs-7 fw-mono">{m.route || '-'}</span>
                                                </td>

                                                {/* Permissions */}
                                                <td>
                                                    <div className="d-flex flex-wrap gap-1 align-items-center">
                                                        {m.permissions && m.permissions.length > 0 ? (
                                                            m.permissions.slice(0, 3).map((p) => {
                                                                const actionCode = p.action?.code || 'read';
                                                                let badgeClass = 'badge-light-primary text-primary';
                                                                if (actionCode === 'create') badgeClass = 'badge-light-success text-success';
                                                                if (actionCode === 'update') badgeClass = 'badge-light-warning text-warning-emphasis';
                                                                if (actionCode === 'delete') badgeClass = 'badge-light-danger text-danger';

                                                                return (
                                                                    <span key={p.id} className={`badge fw-bold fs-9 px-2 py-1 rounded-1 ${badgeClass}`}>
                                                                        {p.action?.label || p.name}
                                                                    </span>
                                                                );
                                                            })
                                                        ) : (
                                                            <span className="badge badge-light-secondary text-gray-500 fs-9">Tanpa Akses</span>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => openPermissionModal(m)}
                                                            className="badge badge-light-primary text-primary border border-primary-subtle cursor-pointer hover-scale fw-bold fs-9 px-2 py-1 ms-1"
                                                            title="Detail Hak Akses RBAC"
                                                        >
                                                            {m.permissions && m.permissions.length > 3 ? `+${m.permissions.length - 3} Akses` : 'Detail'}
                                                        </button>
                                                    </div>
                                                </td>

                                                {/* Status Pill */}
                                                <td>
                                                    {m.is_active ? (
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
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(m)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit Menu"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button
                                                                onClick={() => promptDeleteMenu(m)}
                                                                className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                title="Hapus Menu"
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
                                            Belum ada data menu. Klik tombol <strong>Tambah Menu</strong> untuk membuat menu baru.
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
                            Showing {menus.from || 0} to {menus.to || 0} of {menus.total || 0} records
                        </span>
                    </div>

                    {menus.links && menus.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {menus.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === menus.links.length - 1;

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

            {/* Permission Detail Modal */}
            {showPermissionModal && selectedMenuDetail && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-key fs-2 text-primary me-2"></i>
                                    Hak Akses RBAC: {selectedMenuDetail.name}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowPermissionModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                <p className="text-muted fs-7 mb-4">
                                    Daftar permission otomatis yang terhubung pada menu <strong>{selectedMenuDetail.name}</strong> (`{selectedMenuDetail.slug}`) dalam Dynamic RBAC Matrix:
                                </p>
                                <div className="table-responsive rounded-3 border border-gray-200 mb-4">
                                    <table className="table table-striped align-middle fs-7 mb-0">
                                        <thead className="bg-light">
                                            <tr className="text-muted fw-bold fs-8 text-uppercase">
                                                <th className="ps-4">AKSI</th>
                                                <th>PERMISSION KEY</th>
                                                <th>LABEL OTORISASI</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedMenuDetail.permissions && selectedMenuDetail.permissions.length > 0 ? (
                                                selectedMenuDetail.permissions.map((p) => (
                                                    <tr key={p.id}>
                                                        <td className="ps-4">
                                                            <span className="badge badge-light-primary fw-bold fs-8">
                                                                {p.action?.label || p.action?.code || 'Custom'}
                                                            </span>
                                                        </td>
                                                        <td className="fw-mono text-gray-800">{p.name}</td>
                                                        <td className="text-gray-600">{p.label}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="3" className="text-center py-4 text-muted">Belum ada permission terdaftar.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="modal-footer d-flex justify-content-between">
                                <a href="/dns-admin/roles" className="btn btn-sm btn-light-primary fw-bold rounded-3">
                                    <i className="ki-outline ki-shield-tick me-1"></i> Atur Matriks di Role Management
                                </a>
                                <button type="button" className="btn btn-light btn-sm fw-bold rounded-3" onClick={() => setShowPermissionModal(false)}>
                                    Tutup
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal Fallback */}
            {menuToDelete && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content rounded-4 border-0 text-center p-6">
                            <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger mx-auto mb-4 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-trash fs-1 text-danger"></i>
                            </div>
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Menu Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus menu <strong>{menuToDelete.name}</strong>? Hak akses RBAC terkait akan terhapus.
                            </p>
                            <div className="d-flex justify-content-center gap-3">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setMenuToDelete(null)}>
                                    Batal
                                </button>
                                <button type="button" className="btn btn-danger rounded-pill px-5 fw-bold" onClick={() => performDelete(menuToDelete)}>
                                    Ya, Hapus!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create/Edit Menu Modal */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingMenu ? 'Edit Menu' : 'Tambah Menu Baru'}
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <form onSubmit={handleSubmit}>
                                <div className="modal-body">
                                    {/* RBAC Integration Info Card */}
                                    <div className="card border border-primary-subtle bg-light-primary rounded-3 p-4 mb-5">
                                        <div className="d-flex align-items-center">
                                            <i className="ki-outline ki-key text-primary fs-2 me-3"></i>
                                            <div>
                                                <h6 className="fw-bold text-primary mb-1">Integrasi Hak Akses RBAC</h6>
                                                <p className="fs-8 text-gray-700 mb-0">
                                                    {editingMenu ? (
                                                        <span>Menu ini memiliki <strong>{editingMenu.permissions_count || 0} permission CRUD</strong> yang dikonfigurasi di matriks Role.</span>
                                                    ) : (
                                                        <span>Menyimpan menu ini akan men-generate 4 permission dasar (<code>.read</code>, <code>.create</code>, <code>.update</code>, <code>.delete</code>) secara otomatis.</span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-8">
                                            <label className="form-label fw-bold text-gray-800">Nama Menu</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid rounded-3 ${errors.name ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: Kelola Campaign"
                                                value={data.name}
                                                onChange={handleNameChange}
                                                required
                                            />
                                            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800">Urutan (Order)</label>
                                            <input
                                                type="number"
                                                className="form-control form-control-solid rounded-3"
                                                value={data.order}
                                                onChange={(e) => setData('order', parseInt(e.target.value, 10) || 0)}
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Parent Menu</label>
                                        <select
                                            className="form-select form-select-solid rounded-3"
                                            value={data.parent_id}
                                            onChange={(e) => setData('parent_id', e.target.value)}
                                        >
                                            <option value="">Tidak Ada (Top Level / Root Menu)</option>
                                            {parentMenus.map((pm) => (
                                                <option key={pm.id} value={pm.id} disabled={editingMenu && editingMenu.id === pm.id}>
                                                    {pm.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Slug Menu</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid rounded-3 ${errors.slug ? 'is-invalid' : ''}`}
                                                placeholder="campaigns"
                                                value={data.slug}
                                                onChange={(e) => setData('slug', e.target.value)}
                                                required
                                            />
                                            {errors.slug && <div className="invalid-feedback">{errors.slug}</div>}
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Route / URL</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid rounded-3"
                                                placeholder="/admin/campaigns"
                                                value={data.route}
                                                onChange={(e) => setData('route', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="row g-3 mb-4">
                                        <div className="col-md-8">
                                            {/* KeenIcons Selector Input & Live Visual Grid */}
                                            <div>
                                                <label className="form-label fw-bold text-gray-800 d-flex align-items-center justify-content-between mb-1">
                                                    <span>Class Icon (KeenIcons)</span>
                                                    <span className="fs-8 text-muted fw-normal">Klik untuk memilih ikon</span>
                                                </label>

                                                <div className="input-group">
                                                    <span className="input-group-text bg-light border border-gray-300 rounded-start-3 px-3">
                                                        <i className={`${data.icon || 'ki-outline ki-element-11'} fs-2 text-primary`}></i>
                                                    </span>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid fw-bold text-gray-800 fs-7"
                                                        placeholder="ki-outline ki-heart"
                                                        value={data.icon}
                                                        onChange={(e) => setData('icon', e.target.value)}
                                                    />
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm fw-bold ${showIconPicker ? 'btn-secondary text-gray-700' : 'btn-light-primary text-primary'}`}
                                                        onClick={() => setShowIconPicker(!showIconPicker)}
                                                    >
                                                        <i className={`ki-outline ${showIconPicker ? 'ki-cross' : 'ki-element-11'} me-1`}></i>
                                                        {showIconPicker ? 'Tutup' : 'Pilih Icon'}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold text-gray-800 mb-1">Status Menu</label>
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

                                    {/* Interactive Icon Grid Picker Panel */}
                                    {showIconPicker && (
                                        <div className="border rounded-3 p-3 bg-light-subtle shadow-sm mb-4">
                                            <div className="position-relative mb-3">
                                                <i className="ki-outline ki-magnifier fs-5 text-gray-500 position-absolute top-50 translate-middle-y ms-3"></i>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-solid form-control-sm ps-9 fs-7"
                                                    placeholder="Cari ikon (heart, user, wallet, folder, dll)..."
                                                    value={iconSearch}
                                                    onChange={(e) => setIconSearch(e.target.value)}
                                                />
                                            </div>

                                            <div className="d-flex flex-wrap gap-2 overflow-auto custom-scroll p-1" style={{ maxHeight: '180px' }}>
                                                {filteredIcons.map((ico, idx) => {
                                                    const isSelected = data.icon === ico.class;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => {
                                                                setData('icon', ico.class);
                                                                setShowIconPicker(false);
                                                            }}
                                                            className={`btn btn-sm d-flex flex-column align-items-center justify-content-center p-2 rounded-3 border transition-all ${isSelected
                                                                ? 'btn-primary active border-primary shadow-sm'
                                                                : 'btn-light text-gray-800 hover-bg-light border-gray-200'
                                                                }`}
                                                            style={{ width: '85px', height: '65px' }}
                                                            title={ico.label}
                                                        >
                                                            <i className={`${ico.class} fs-2 mb-1 ${isSelected ? 'text-white' : 'text-primary'}`}></i>
                                                            <span className={`text-truncate w-100 text-center ${isSelected ? 'text-white' : 'text-gray-700'}`} style={{ fontSize: '10px' }}>
                                                                {ico.label}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                                {filteredIcons.length === 0 && (
                                                    <div className="text-center w-100 py-4 text-muted fs-8">
                                                        Ikon tidak ditemukan. Anda dapat memasukkan class ikon manual di atas.
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="modal-footer">
                                    <button type="button" className="btn btn-light rounded-3" onClick={() => setShowModal(false)}>Batal</button>
                                    <button type="submit" className="btn btn-primary fw-bold rounded-3" disabled={processing}>
                                        {processing ? 'Menyimpan...' : 'Simpan Menu'}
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

