import React, { useState, useEffect } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function RolesIndex({ roles, isSuperAdmin: propsSuperAdmin }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = propsSuperAdmin || (auth?.user?.is_superadmin ?? false);
    const userPermissions = auth?.user?.permission_names || [];

    const canView = isSuperAdmin || userPermissions.includes('roles.view');
    const canCreate = isSuperAdmin || userPermissions.includes('roles.create');
    const canEdit = isSuperAdmin || userPermissions.includes('roles.edit');
    const canDelete = isSuperAdmin || userPermissions.includes('roles.delete');
    const [roleToDelete, setRoleToDelete] = useState(null);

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

    // Elegant Delete Choice Handler
    const promptDeleteRole = (role) => {
        if (role.is_default || role.is_superadmin) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Role bawaan sistem tidak dapat dihapus.');
            } else {
                alert('Role bawaan sistem tidak dapat dihapus.');
            }
            return;
        }

        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Role Ini?',
                text: `Apakah Anda yakin ingin menghapus role "${role.name}"?`,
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
                    performDelete(role);
                }
            });
        } else {
            // Fallback to elegant Modal
            setRoleToDelete(role);
        }
    };

    const performDelete = (role) => {
        router.delete(`/dns-admin/roles/${role.id}`, {
            onSuccess: () => {
                setRoleToDelete(null);
            },
            onError: () => {
                setRoleToDelete(null);
            },
        });
    };

    const displayRoles = React.useMemo(() => {
        if (!isSuperAdmin) {
            return (roles || []).filter(r => !r.is_superadmin && r.slug !== 'superadmin');
        }
        return roles || [];
    }, [roles, isSuperAdmin]);

    return (
        <AdminLayout
            title="Role & Hak Akses (RBAC)"
            breadcrumbs={[
                { label: 'Pengguna', link: '/dns-admin/users' },
                { label: 'Role & Otorisasi' },
            ]}
            actions={
                canCreate ? (
                    <Link href="/dns-admin/roles/create" className="btn btn-sm btn-primary">
                        <i className="ki-outline ki-plus fs-2 me-1"></i> Tambah Role Baru
                    </Link>
                ) : null
            }
        >
            {flash?.success && (
                <div className="alert alert-success d-flex align-items-center p-5 mb-5 rounded-3">
                    <i className="ki-outline ki-shield-tick fs-2hx text-success me-4"></i>
                    <div className="d-flex flex-column">
                        <h5 className="mb-1 text-success fw-bold">Berhasil</h5>
                        <span>{flash.success}</span>
                    </div>
                </div>
            )}

            {flash?.error && (
                <div className="alert alert-danger d-flex align-items-center p-5 mb-5 rounded-3">
                    <i className="ki-outline ki-cross-circle fs-2hx text-danger me-4"></i>
                    <div className="d-flex flex-column">
                        <h5 className="mb-1 text-danger fw-bold">Gagal</h5>
                        <span>{flash.error}</span>
                    </div>
                </div>
            )}

            <div className="row g-6 g-xl-9">
                {displayRoles.map((role) => (
                    <div className="col-md-6 col-xl-4" key={role.id}>
                        <div className="card h-100 border border-gray-300">
                            <div className="card-header border-0 pt-5">
                                <div className="card-title m-0">
                                    <h3 className="fw-bold m-0 d-flex align-items-center">
                                        {role.name}
                                        {role.is_superadmin && (
                                            <span className="badge badge-light-primary fw-bold fs-8 px-2 py-1 ms-2">Superadmin</span>
                                        )}
                                        {role.is_default && !role.is_superadmin && (
                                            <span className="badge badge-light-info fw-bold fs-8 px-2 py-1 ms-2">Default</span>
                                        )}
                                    </h3>
                                </div>
                            </div>
                            <div className="card-body pt-1 pb-4">
                                <div className="fw-semibold text-gray-600 mb-5">
                                    {role.description || 'Tidak ada deskripsi.'}
                                </div>

                                <div className="d-flex flex-column gap-2">
                                    <div className="d-flex align-items-center text-gray-700 fs-7">
                                        <i className="ki-outline ki-people fs-4 me-2 text-primary"></i>
                                        <span>Total Pengguna: <strong>{role.users_count} User</strong></span>
                                    </div>
                                    <div className="d-flex align-items-center text-gray-700 fs-7">
                                        <i className="ki-outline ki-key fs-4 me-2 text-success"></i>
                                        <span>
                                            Total Otorisasi: {role.is_superadmin ? (
                                                <strong className="text-primary">Bypass Akses Penuh (All)</strong>
                                            ) : (
                                                <strong>{role.permissions_count} Permission</strong>
                                            )}
                                        </span>
                                    </div>
                                    {role.creator && (
                                        <div className="d-flex align-items-center text-muted fs-8 mt-2">
                                            <i className="ki-outline ki-user fs-6 me-1"></i>
                                            <span>Dibuat oleh: {role.creator.name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="card-footer border-0 d-flex justify-content-end gap-2 pt-0 pb-5">
                                {canEdit && (
                                    <Link href={`/dns-admin/roles/${role.id}/edit`} className="btn btn-sm btn-light btn-active-light-primary">
                                        Edit Otorisasi
                                    </Link>
                                )}
                                {!role.is_default && !role.is_superadmin && canDelete && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-light-danger"
                                        onClick={() => promptDeleteRole(role)}
                                    >
                                        Hapus
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Elegant Delete Confirmation Modal */}
            {roleToDelete && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content rounded-4 border-0 text-center p-6">
                            <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger mx-auto mb-4 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-trash fs-1 text-danger"></i>
                            </div>
                            <h4 className="fw-bold text-gray-900 mb-2">Hapus Role Ini?</h4>
                            <p className="text-muted fs-7 mb-6">
                                Apakah Anda yakin ingin menghapus role <strong>{roleToDelete.name}</strong>? Tindakan ini tidak dapat dibatalkan.
                            </p>
                            <div className="d-flex justify-content-center gap-3">
                                <button type="button" className="btn btn-light rounded-pill px-5 fw-bold" onClick={() => setRoleToDelete(null)}>
                                    Batal
                                </button>
                                <button type="button" className="btn btn-danger rounded-pill px-5 fw-bold" onClick={() => performDelete(roleToDelete)}>
                                    Ya, Hapus!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

