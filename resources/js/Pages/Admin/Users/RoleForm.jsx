import React, { useMemo } from 'react';
import { Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function RoleForm({ role, menuMatrix, creatorPermissions = [], isSuperAdmin = false }) {
    const { data, setData, post, put, processing, errors } = useForm({
        name: role?.name || '',
        description: role?.description || '',
        permissions: role?.permissions || [],
    });

    const isEdit = !!role?.id;

    // Helper: Check if creator can assign this permission
    const canAssignPermission = (permId) => {
        if (isSuperAdmin) return true;
        return creatorPermissions.includes(permId);
    };

    // Extract unique actions list across all menus for matrix column headers
    const actionsList = useMemo(() => {
        const actionMap = new Map();
        menuMatrix.forEach(menu => {
            menu.permissions.forEach(perm => {
                if (!actionMap.has(perm.action_code)) {
                    actionMap.set(perm.action_code, {
                        code: perm.action_code,
                        label: perm.action_label,
                    });
                }
            });
        });
        return Array.from(actionMap.values());
    }, [menuMatrix]);

    // Hierarchical Tree Sorting: Group Mother (Root) and Child Menus
    const structuredMenuTree = useMemo(() => {
        if (!menuMatrix || menuMatrix.length === 0) return [];

        const roots = menuMatrix.filter(m => !m.parent_id);
        const result = [];

        roots.forEach(root => {
            const children = menuMatrix.filter(m => m.parent_id === root.id);
            result.push({
                ...root,
                isMother: true,
                hasChildren: children.length > 0,
                childrenList: children,
            });

            children.forEach(child => {
                result.push({
                    ...child,
                    isChild: true,
                    motherName: root.name,
                    motherId: root.id,
                });
            });
        });

        // Add orphaned menus (parent_id points to non-existent root) if any
        const processedIds = new Set(result.map(m => m.id));
        menuMatrix.forEach(m => {
            if (!processedIds.has(m.id)) {
                result.push({
                    ...m,
                    isChild: !!m.parent_id,
                });
            }
        });

        return result;
    }, [menuMatrix]);

    // Total permissions counts
    const totalAllPermissionsCount = useMemo(() => {
        return menuMatrix.flatMap(m => m.permissions).length;
    }, [menuMatrix]);

    const totalSelectedCount = data.permissions.length;

    // Toggle single permission
    const handleCheckboxChange = (permId) => {
        if (!canAssignPermission(permId)) return;

        if (data.permissions.includes(permId)) {
            setData('permissions', data.permissions.filter(id => id !== permId));
        } else {
            setData('permissions', [...data.permissions, permId]);
        }
    };

    // Toggle all permissions for a specific menu row (including children if Mother Menu)
    const handleToggleMenuRow = (menuItem) => {
        let targetGroup = [menuItem];
        if (menuItem.isMother && menuItem.childrenList && menuItem.childrenList.length > 0) {
            targetGroup = [menuItem, ...menuItem.childrenList];
        }

        const assignablePermIds = targetGroup
            .flatMap(m => m.permissions)
            .filter(p => canAssignPermission(p.id))
            .map(p => p.id);

        if (assignablePermIds.length === 0) return;

        const isAllSelected = assignablePermIds.every(id => data.permissions.includes(id));

        if (isAllSelected) {
            // Uncheck all for this row/group
            setData('permissions', data.permissions.filter(id => !assignablePermIds.includes(id)));
        } else {
            // Check all assignable for this row/group
            const newPerms = new Set([...data.permissions, ...assignablePermIds]);
            setData('permissions', Array.from(newPerms));
        }
    };

    // Toggle all permissions for a specific Action Column
    const handleToggleActionColumn = (actionCode) => {
        const columnPermIds = menuMatrix
            .flatMap(m => m.permissions)
            .filter(p => p.action_code === actionCode && canAssignPermission(p.id))
            .map(p => p.id);

        if (columnPermIds.length === 0) return;

        const isAllColumnSelected = columnPermIds.every(id => data.permissions.includes(id));

        if (isAllColumnSelected) {
            // Uncheck all for this column
            setData('permissions', data.permissions.filter(id => !columnPermIds.includes(id)));
        } else {
            // Check all assignable for this column
            const newPerms = new Set([...data.permissions, ...columnPermIds]);
            setData('permissions', Array.from(newPerms));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isEdit) {
            put(`/dns-admin/roles/${role.id}`);
        } else {
            post('/dns-admin/roles');
        }
    };

    return (
        <AdminLayout
            title={isEdit ? `Edit Role: ${role.name}` : 'Tambah Role & Permission'}
            breadcrumbs={[
                { label: 'Pengguna', link: '/dns-admin/users' },
                { label: 'Role & Otorisasi', link: '/dns-admin/roles' },
                { label: isEdit ? 'Edit Role' : 'Tambah Role' },
            ]}
        >
            <div className="mb-4">
                <Link href="/dns-admin/roles" className="text-muted text-hover-primary text-decoration-none fw-semibold fs-7 d-inline-flex align-items-center">
                    <i className="ki-outline ki-arrow-left fs-5 me-1"></i> Kembali ke Daftar Role
                </Link>
            </div>

            <form onSubmit={handleSubmit}>
                {/* 1. Informasi Role Card */}
                <div className="card shadow-sm border border-gray-200 rounded-4 mb-6">
                    <div className="card-body p-6">
                        <h4 className="fw-bold text-gray-900 mb-5">Informasi Role</h4>
                        <div className="row g-4">
                            <div className="col-md-6">
                                <label className="form-label text-uppercase fs-8 fw-bolder text-muted mb-2">
                                    NAMA ROLE <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    className="form-control form-control-solid rounded-3 border-gray-300 fs-7 fw-semibold"
                                    placeholder="Contoh: Kepala Sekolah / Bendahara"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    disabled={role?.is_default}
                                    required
                                />
                                {errors.name && <div className="text-danger mt-1 fs-7">{errors.name}</div>}
                            </div>
                            <div className="col-md-6">
                                <label className="form-label text-uppercase fs-8 fw-bolder text-muted mb-2">DESKRIPSI</label>
                                <input
                                    type="text"
                                    className="form-control form-control-solid rounded-3 border-gray-300 fs-7 fw-semibold"
                                    placeholder="Role deskripsi..."
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                />
                                {errors.description && <div className="text-danger mt-1 fs-7">{errors.description}</div>}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Permission Matrix Card */}
                <div className="card shadow-sm border border-gray-200 rounded-4 mb-6">
                    <div className="card-body p-6">
                        <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
                            <div>
                                <h4 className="fw-bold text-gray-900 mb-1">Permission Matrix</h4>
                                <span className="text-muted fs-7">Centang menu dan aksi yang diizinkan untuk role ini</span>
                            </div>
                            <span className="badge badge-light-primary border border-primary-subtle fs-7 fw-bold px-4 py-2 rounded-pill">
                                {totalSelectedCount} / {totalAllPermissionsCount} permission dipilih
                            </span>
                        </div>

                        {/* Instruction Info Banner */}
                        <div className="alert bg-light-primary border border-primary-subtle text-primary d-flex align-items-center p-4 mb-6 rounded-3">
                            <i className="ki-outline ki-information-5 fs-3 text-primary me-3"></i>
                            <span className="fs-7 fw-semibold">
                                Klik nama kolom aksi (Lihat, Tambah, dll.) untuk centang semua menu sekaligus. Klik checkbox di baris menu untuk centang semua aksi pada menu tersebut.
                            </span>
                        </div>

                        {errors.permissions && (
                            <div className="alert alert-danger p-4 mb-4 fs-7">
                                {errors.permissions}
                            </div>
                        )}

                        {/* Permission Table Grid Matrix */}
                        <div className="table-responsive rounded-3 border border-gray-200">
                            <table className="table table-bordered align-middle text-center gs-4 gy-3 mb-0">
                                <thead>
                                    <tr className="bg-light fw-bold text-uppercase fs-8 text-muted">
                                        <th className="text-start min-w-200px ps-4">MENU</th>
                                        {actionsList.map((action) => (
                                            <th
                                                key={action.code}
                                                className="min-w-90px cursor-pointer user-select-none hover-text-primary"
                                                onClick={() => handleToggleActionColumn(action.code)}
                                                title={`Klik untuk centang/batal semua modul aksi ${action.label}`}
                                            >
                                                {action.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {structuredMenuTree.map((menu) => {
                                        let targetGroup = [menu];
                                        if (menu.isMother && menu.childrenList && menu.childrenList.length > 0) {
                                            targetGroup = [menu, ...menu.childrenList];
                                        }

                                        const assignablePerms = targetGroup
                                            .flatMap(m => m.permissions)
                                            .filter(p => canAssignPermission(p.id));

                                        const isRowAllSelected = assignablePerms.length > 0 && assignablePerms.every(p => data.permissions.includes(p.id));

                                        return (
                                            <tr
                                                key={menu.id}
                                                className={`transition-all ${menu.isMother
                                                        ? 'bg-light-subtle fw-bolder border-top border-gray-300'
                                                        : 'hover-bg-light'
                                                    }`}
                                            >
                                                {/* Menu Name Column with Mother & Child Hierarchy */}
                                                <td className="text-start ps-4">
                                                    <div className="d-flex align-items-center">
                                                        {menu.isChild ? (
                                                            <div className="d-flex align-items-center ps-4 me-2">
                                                                <span className="text-muted fw-bold fs-7 me-2">└─</span>
                                                                <i className="ki-outline ki-category text-gray-500 me-2 fs-6"></i>
                                                            </div>
                                                        ) : menu.isMother ? (
                                                            <i className="ki-outline ki-folder text-primary me-2 fs-5"></i>
                                                        ) : null}

                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input me-3 h-15px w-15px rounded-1 cursor-pointer"
                                                            checked={isRowAllSelected}
                                                            disabled={assignablePerms.length === 0}
                                                            onChange={() => handleToggleMenuRow(menu)}
                                                            title={
                                                                menu.isMother && menu.childrenList?.length > 0
                                                                    ? 'Centang / batal semua aksi untuk menu induk & sub-menu ini'
                                                                    : 'Centang / batal semua aksi untuk menu ini'
                                                            }
                                                        />

                                                        <span className={menu.isMother ? 'fw-bolder text-gray-900 fs-7' : 'fw-bold text-gray-700 fs-7'}>
                                                            {menu.name}
                                                        </span>

                                                        {menu.isMother && menu.hasChildren && (
                                                            <span className="badge badge-light-primary border border-primary-subtle fs-9 ms-2 px-2 py-1">
                                                                Menu Induk ({menu.childrenList.length} sub-menu)
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                {/* Matrix Action Cells */}
                                                {actionsList.map((action) => {
                                                    const perm = menu.permissions.find(p => p.action_code === action.code);

                                                    if (!perm) {
                                                        return (
                                                            <td key={action.code} className="bg-light-subtle opacity-50">
                                                                <span className="text-muted fs-8">-</span>
                                                            </td>
                                                        );
                                                    }

                                                    const allowed = canAssignPermission(perm.id);
                                                    const isChecked = data.permissions.includes(perm.id);

                                                    return (
                                                        <td key={action.code} className="vertical-align-middle">
                                                            <div className="d-flex justify-content-center align-items-center">
                                                                <input
                                                                    type="checkbox"
                                                                    className="form-check-input h-15px w-15px rounded-1 cursor-pointer"
                                                                    checked={isChecked}
                                                                    disabled={!allowed}
                                                                    onChange={() => handleCheckboxChange(perm.id)}
                                                                    title={!allowed ? 'Anda tidak memiliki hak akses ini untuk didelegasikan' : perm.name}
                                                                />
                                                            </div>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="card-footer bg-light py-4 d-flex align-items-center justify-content-between">
                        <span className="fs-7 text-gray-600">
                            Pastikan hak akses yang Anda berikan sesuai dengan tanggung jawab pengguna.
                        </span>
                        <div className="d-flex align-items-center gap-3">
                            <Link href="/dns-admin/roles" className="btn btn-light btn-active-light-primary fw-semibold px-6">
                                Batal
                            </Link>
                            <button type="submit" className="btn btn-primary fw-bold px-8" disabled={processing}>
                                <i className="ki-outline ki-check fs-2 me-1"></i> Simpan Role
                            </button>
                        </div>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
