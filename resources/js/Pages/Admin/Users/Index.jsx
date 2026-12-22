import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Head, Link, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function UsersIndex({ users, filters, roles = [] }) {
    const { auth, flash } = usePage().props;
    const adminUser = auth?.admin ?? auth?.user;
    const isSuperAdmin = adminUser?.is_superadmin ?? false;
    const userPermissions = adminUser?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('users.view');
    const canCreate = isSuperAdmin || userPermissions.includes('users.create');
    const canEdit = isSuperAdmin || userPermissions.includes('users.edit');
    const canDelete = isSuperAdmin || userPermissions.includes('users.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [perPage, setPerPage] = useState(filters.per_page || users.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedUserDetail, setSelectedUserDetail] = useState(null);
    const [userToDelete, setUserToDelete] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [showPassword, setShowPassword] = useState(false);

    const availableRoles = React.useMemo(() => {
        if (!isSuperAdmin) {
            return (roles || []).filter(r => !r.is_superadmin && r.slug !== 'superadmin');
        }
        return roles || [];
    }, [roles, isSuperAdmin]);

    const displayUsersData = React.useMemo(() => {
        if (!isSuperAdmin) {
            return (users?.data || []).filter(u => {
                const hasSuperAdminRole = u.roles?.some(r => r.is_superadmin || r.slug === 'superadmin');
                const isSuperAdminStr = u.role === 'Superadmin' || u.role === 'superadmin';
                return !hasSuperAdminRole && !isSuperAdminStr;
            });
        }
        return users?.data || [];
    }, [users, isSuperAdmin]);

    const defaultRole = availableRoles.length > 0 ? availableRoles[0].name : 'Admin';

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id: '',
        name: '',
        email: '',
        password: '',
        role: defaultRole,
        phone: '',
        status: 'Active',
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

    // Auto Search with 350ms Debounce (No Enter Required)
    useEffect(() => {
        if (searchTerm !== (filters.search || '')) {
            setIsLoading(true);
        }
        const timer = setTimeout(() => {
            if (searchTerm !== (filters.search || '')) {
                router.post(
                    '/dns-admin/users/search',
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
            '/dns-admin/users/search',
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
            '/dns-admin/users/search',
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

    const closeModal = () => {
        setShowModal(false);
        setShowPassword(false);
    };

    const openCreateModal = () => {
        setEditingUser(null);
        setShowPassword(false);
        reset();
        clearErrors();
        setData('role', defaultRole);
        setShowModal(true);
    };

    const openEditModal = (user) => {
        setEditingUser(user);
        setShowPassword(false);
        clearErrors();
        const userRoleName = user.roles && user.roles.length > 0 ? user.roles[0].name : (user.role || defaultRole);
        setData({
            id: user.id ?? '',
            name: user.name ?? '',
            email: user.email ?? '',
            password: '',
            role: userRoleName || defaultRole,
            phone: user.phone ?? '',
            status: user.status || 'Active',
        });
        setShowModal(true);
    };

    const openDetailModal = (user) => {
        setSelectedUserDetail(user);
        setShowDetailModal(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingUser) {
            put(`/dns-admin/users/${editingUser.id}`, {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        } else {
            post('/dns-admin/users', {
                onSuccess: () => {
                    setShowModal(false);
                    reset();
                },
            });
        }
    };

    // Elegant Delete Choice Handler
    const promptDeleteUser = (user) => {
        const isUserSuperAdmin = user?.roles?.some(r => r.is_superadmin || r.slug === 'superadmin') || user?.role === 'Superadmin' || user?.role === 'superadmin';
        if (isUserSuperAdmin) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Pengguna dengan akses Superadmin tidak dapat dihapus.');
            }
            return;
        }

        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus User Ini?',
                text: `Apakah Anda yakin ingin menghapus user "${user.name}"?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus!',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'btn btn-danger font-weight-bold px-6',
                    cancelButton: 'btn btn-light font-weight-bold px-6'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    performDelete(user);
                }
            });
        } else {
            // Fallback to elegant Modal
            setUserToDelete(user);
        }
    };

    const performDelete = (user) => {
        router.delete(`/dns-admin/users/${user.id}`, {
            onSuccess: () => {
                setUserToDelete(null);
            },
            onError: () => {
                setUserToDelete(null);
            },
        });
    };

    const actions = canCreate ? (
        <button className="btn btn-sm btn-primary fw-bold" onClick={openCreateModal}>
            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah User
        </button>
    ) : null;

    return (
        <AdminLayout
            title="User Management"
            breadcrumbs={[{ label: 'User Management' }]}
            actions={actions}
        >
            <Head title="User Management - OpenDonasi Admin" />

            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search Header (Auto Search on Type, No Enter Required) */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-end">
                    <div className="position-relative">
                        {isLoading ? (
                            <span className="spinner-border spinner-border-sm text-primary position-absolute top-50 translate-middle-y ms-4" role="status"></span>
                        ) : (
                            <i className="ki-outline ki-magnifier fs-4 text-gray-500 position-absolute top-50 translate-middle-y ms-4"></i>
                        )}
                        <input
                            type="text"
                            className="form-control form-control-solid form-control-sm ps-11 pe-4 w-250px rounded-pill bg-light border-0 text-gray-700 fw-semibold"
                            placeholder="Search Users..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table List Layout */}
                <div className="card-body p-0 position-relative">
                    {isLoading && (
                        <div
                            className="position-absolute top-0 bottom-0 start-0 end-0 bg-white bg-opacity-75 d-flex align-items-center justify-content-center"
                            style={{ zIndex: 10, minHeight: '150px' }}
                        >
                            <div className="d-flex align-items-center gap-3 bg-body shadow-sm px-5 py-3 rounded-pill border border-gray-200">
                                <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                <span className="text-gray-800 fw-bold fs-7">Memuat data user...</span>
                            </div>
                        </div>
                    )}
                    <div className="table-responsive">
                        <table className="table align-middle text-gray-700 fs-7 gy-4 mb-0">
                            <thead>
                                <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                    <th className="ps-6 min-w-50px">NO <i className="ki-outline ki-up fs-9 text-muted ms-1"></i></th>
                                    <th className="min-w-200px">NAME</th>
                                    <th className="min-w-150px">ROLE</th>
                                    <th className="min-w-150px">PHONE</th>
                                    <th className="min-w-100px">STATUS</th>
                                    <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayUsersData && displayUsersData.length > 0 ? (
                                    displayUsersData.map((u, index) => {
                                        const rowNo = (users.from || 1) + index;
                                        return (
                                            <tr key={u.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                {/* Index No */}
                                                <td className="ps-6 text-muted fw-semibold">
                                                    {rowNo}
                                                </td>

                                                {/* Name & Email */}
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="symbol symbol-35px symbol-circle bg-light-primary text-primary fw-bold me-3 d-flex align-items-center justify-content-center fs-6">
                                                            {u.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="d-flex flex-column">
                                                            <span className="text-gray-900 fw-bold fs-6">{u.name}</span>
                                                            <span className="text-muted fs-8">{u.email}</span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Role Badge */}
                                                <td>
                                                    <div className="d-flex flex-wrap gap-1 align-items-start">
                                                        {u.roles && u.roles.length > 0 ? (
                                                            u.roles.map((r) => (
                                                                <span
                                                                    key={r.id}
                                                                    className={`badge fw-bold fs-8 px-3 py-1 rounded-pill w-auto align-self-start ${
                                                                        r.is_superadmin
                                                                            ? 'badge-light-primary text-primary border border-primary-subtle'
                                                                            : 'badge-light-info text-info border border-info-subtle'
                                                                    }`}
                                                                >
                                                                    {r.name}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="badge badge-light-secondary text-gray-700 fw-bold fs-8 px-3 py-1 rounded-pill w-auto align-self-start">
                                                                {u.role || 'User'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Phone */}
                                                <td>
                                                    <span className="text-gray-700 fw-semibold">{u.phone || '-'}</span>
                                                </td>

                                                {/* Status Pill */}
                                                <td>
                                                    {u.status === 'Active' ? (
                                                        <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill w-auto align-self-start">
                                                            Active
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-light-danger text-danger fw-bold fs-8 px-3 py-1 rounded-pill w-auto align-self-start">
                                                            Inactive
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Action Icons */}
                                                <td className="pe-6 text-end">
                                                    <div className="d-flex align-items-center justify-content-end gap-1">
                                                        <button
                                                            onClick={() => openDetailModal(u)}
                                                            className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                                            title="Detail User"
                                                        >
                                                            <i className="ki-outline ki-eye fs-5 text-primary"></i>
                                                        </button>
                                                        {canEdit && (
                                                            <button
                                                                onClick={() => openEditModal(u)}
                                                                className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                title="Edit User"
                                                            >
                                                                <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                            </button>
                                                        )}
                                                        {(() => {
                                                            const isUserTargetSuperAdmin = u.roles?.some(r => r.is_superadmin || r.slug === 'superadmin') || u.role === 'Superadmin' || u.role === 'superadmin';
                                                            return canDelete && !isUserTargetSuperAdmin ? (
                                                                <button
                                                                    onClick={() => promptDeleteUser(u)}
                                                                    className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                    title="Hapus User"
                                                                >
                                                                    <i className="ki-outline ki-trash fs-5 text-danger"></i>
                                                                </button>
                                                            ) : null;
                                                        })()}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center py-8 text-muted fs-6">
                                            Belum ada data user.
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
                            Showing {users.from || 0} to {users.to || 0} of {users.total || 0} records
                        </span>
                    </div>

                    {users.links && users.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {users.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === users.links.length - 1;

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

            {/* Elegant Delete Confirmation Modal */}
            {userToDelete && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content rounded-4 border-0 text-center p-6">
                            <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger mx-auto mb-4 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-trash fs-1 text-danger"></i>
                            </div>
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus User Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus user <strong>{userToDelete.name}</strong>? Tindakan ini tidak dapat dibatalkan.
                            </p>
                            <div className="d-flex justify-content-center gap-3">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setUserToDelete(null)}>
                                    Batal
                                </button>
                                <button type="button" className="btn btn-danger rounded-pill px-5 fw-bold" onClick={() => performDelete(userToDelete)}>
                                    Ya, Hapus!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* User Detail Modal */}
            {showDetailModal && selectedUserDetail && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header">
                                <h3 className="modal-title fw-bold text-gray-900 d-flex align-items-center">
                                    <i className="ki-outline ki-eye fs-2 text-primary me-2"></i>
                                    Detail User
                                </h3>
                                <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={() => setShowDetailModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>
                            <div className="modal-body py-5">
                                <div className="d-flex align-items-center mb-6">
                                    <div className="symbol symbol-60px symbol-circle bg-light-primary text-primary fw-bold me-4 d-flex align-items-center justify-content-center fs-2">
                                        {selectedUserDetail.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h4 className="fw-bold text-gray-900 mb-1">{selectedUserDetail.name}</h4>
                                        <span className="text-muted fs-7">{selectedUserDetail.email}</span>
                                    </div>
                                </div>

                                <div className="border rounded-3 p-4 bg-light">
                                    <div className="row g-3">
                                        <div className="col-6">
                                            <span className="fs-8 text-muted fw-bold text-uppercase d-block mb-1">ROLE RBAC</span>
                                            {selectedUserDetail.roles && selectedUserDetail.roles.length > 0 ? (
                                                selectedUserDetail.roles.map(r => (
                                                    <span key={r.id} className="badge badge-light-primary text-primary me-1">{r.name}</span>
                                                ))
                                            ) : (
                                                <span className="badge badge-light-secondary">{selectedUserDetail.role || 'User'}</span>
                                            )}
                                        </div>
                                        <div className="col-6">
                                            <span className="fs-8 text-muted fw-bold text-uppercase d-block mb-1">STATUS</span>
                                            <span className={`badge ${selectedUserDetail.status === 'Active' ? 'badge-light-success' : 'badge-light-danger'}`}>
                                                {selectedUserDetail.status}
                                            </span>
                                        </div>
                                        <div className="col-6 mt-3">
                                            <span className="fs-8 text-muted fw-bold text-uppercase d-block mb-1">NO WHATSAPP</span>
                                            <span className="fw-semibold text-gray-800">{selectedUserDetail.phone || '-'}</span>
                                        </div>
                                        <div className="col-6 mt-3">
                                            <span className="fs-8 text-muted fw-bold text-uppercase d-block mb-1">ID AKUN</span>
                                            <span className="fw-semibold text-gray-800">#{selectedUserDetail.id}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-light" onClick={() => setShowDetailModal(false)}>Tutup</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Create/Edit User Modal */}
            {showModal &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={closeModal}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content rounded-4 border-0" style={{ pointerEvents: 'auto' }}>
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold text-gray-900">
                                        {editingUser ? 'Edit User' : 'Tambah User Baru'}
                                    </h3>
                                    <button type="button" className="btn btn-icon btn-sm btn-active-light-primary rounded-circle" onClick={closeModal}>
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <form onSubmit={handleSubmit}>
                                    <div className="modal-body">
                                        <div className="mb-4">
                                            <label htmlFor="user-modal-name" className="form-label fw-bold text-gray-800">Nama Lengkap</label>
                                            <input
                                                id="user-modal-name"
                                                name="name"
                                                type="text"
                                                autoComplete="off"
                                                className={`form-control form-control-solid rounded-3 ${errors.name ? 'is-invalid' : ''}`}
                                                value={data.name ?? ''}
                                                onChange={(e) => setData('name', e.target.value)}
                                                disabled={processing}
                                                required
                                            />
                                            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                                        </div>

                                        <div className="mb-4">
                                            <label htmlFor="user-modal-email" className="form-label fw-bold text-gray-800">Email Address</label>
                                            <input
                                                id="user-modal-email"
                                                name="email"
                                                type="email"
                                                autoComplete="off"
                                                className={`form-control form-control-solid rounded-3 ${errors.email ? 'is-invalid' : ''}`}
                                                value={data.email ?? ''}
                                                onChange={(e) => setData('email', e.target.value)}
                                                disabled={processing}
                                                required
                                            />
                                            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                                        </div>

                                        <div className="mb-4">
                                            <label htmlFor="user-modal-password" className="form-label fw-bold text-gray-800">
                                                Password {editingUser && <span className="text-muted fw-normal">(Kosongkan jika tidak diubah)</span>}
                                            </label>
                                            <div className="input-group">
                                                <input
                                                    id="user-modal-password"
                                                    name="password"
                                                    type={showPassword ? 'text' : 'password'}
                                                    autoComplete="new-password"
                                                    placeholder={editingUser ? 'Kosongkan jika tidak diubah' : 'Minimal 8 karakter'}
                                                    className={`form-control form-control-solid rounded-start-3 ${errors.password ? 'is-invalid' : ''}`}
                                                    value={data.password ?? ''}
                                                    onChange={(e) => setData('password', e.target.value)}
                                                    disabled={processing}
                                                    required={!editingUser}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-light border border-gray-300 rounded-end-3 px-3"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    disabled={processing}
                                                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                                >
                                                    <i className={`ki-outline ${showPassword ? 'ki-eye-slash' : 'ki-eye'} fs-4 text-gray-600`}></i>
                                                </button>
                                            </div>
                                            {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}
                                        </div>

                                        <div className="row g-3 mb-4">
                                            <div className="col-md-6">
                                                <label htmlFor="user-modal-role" className="form-label fw-bold text-gray-800">Role Akses (RBAC)</label>
                                                <select
                                                    id="user-modal-role"
                                                    name="role"
                                                    className={`form-select form-select-solid rounded-3 ${errors.role ? 'is-invalid' : ''}`}
                                                    value={data.role ?? defaultRole}
                                                    onChange={(e) => setData('role', e.target.value)}
                                                    disabled={processing}
                                                >
                                                    {availableRoles.map((r) => (
                                                        <option key={r.id} value={r.name}>{r.name}</option>
                                                    ))}
                                                </select>
                                                {errors.role && <div className="invalid-feedback">{errors.role}</div>}
                                            </div>
                                            <div className="col-md-6">
                                                <label htmlFor="user-modal-status" className="form-label fw-bold text-gray-800">Status</label>
                                                <select
                                                    id="user-modal-status"
                                                    name="status"
                                                    className="form-select form-select-solid rounded-3"
                                                    value={data.status ?? 'Active'}
                                                    onChange={(e) => setData('status', e.target.value)}
                                                    disabled={processing}
                                                >
                                                    <option value="Active">Active</option>
                                                    <option value="Inactive">Inactive</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div className="mb-4">
                                            <label htmlFor="user-modal-phone" className="form-label fw-bold text-gray-800">Nomor WhatsApp / HP</label>
                                            <input
                                                id="user-modal-phone"
                                                name="phone"
                                                type="text"
                                                autoComplete="off"
                                                className="form-control form-control-solid rounded-3"
                                                placeholder="+6281234567890"
                                                value={data.phone ?? ''}
                                                onChange={(e) => setData('phone', e.target.value)}
                                                disabled={processing}
                                            />
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-light rounded-3" onClick={closeModal}>Batal</button>
                                        <button type="submit" className="btn btn-primary fw-bold rounded-3" disabled={processing}>
                                            {processing ? 'Menyimpan...' : 'Simpan User'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </AdminLayout>
    );
}
