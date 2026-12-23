import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

const STATUS_BADGES = {
    ACTIVE: 'badge-light-success',
    GRACE_PERIOD: 'badge-light-warning',
    SUSPENDED: 'badge-light-danger',
    REVOKED: 'badge-light-danger',
};

export default function LicensesIndex({ licenses = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const adminUser = auth?.admin ?? auth?.user;
    const isSuperAdmin = adminUser?.is_superadmin ?? false;
    const userPermissions = adminUser?.permission_names || [];
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('licenses.edit') ||
        userPermissions.includes('licenses.update');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'All');

    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) window.toastr.success(flash.success);
            if (flash?.error) window.toastr.error(flash.error);
        }
    }, [flash]);

    useEffect(() => {
        const changed =
            searchTerm !== (filters.search || '') ||
            statusFilter !== (filters.status || 'All');
        if (!changed) return;

        const timer = setTimeout(() => {
            router.post(
                '/dns-admin/licenses/search',
                { search: searchTerm, status: statusFilter, page: 1 },
                { preserveState: true, preserveScroll: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, statusFilter]);

    const handleStatusChange = (lic, nextStatus) => {
        router.patch(
            `/dns-admin/licenses/${lic.id}/status`,
            { status: nextStatus },
            { preserveScroll: true }
        );
    };

    const items = licenses.data || [];
    const links = licenses.links || [];

    return (
        <AdminLayout
            title="License Key & Domain"
            breadcrumbs={[
                { label: 'SUBSENGINE // BILLING', link: '/dns-admin' },
                { label: 'License Key & Domain' },
            ]}
        >
            <Head title="License Key & Domain - SUBSENGINE // BILLING" />

            <div className="card card-flush">
                <div className="card-header align-items-center py-5 gap-3">
                    <div className="card-title flex-wrap gap-3">
                        <div className="d-flex align-items-center position-relative my-1">
                            <i className="ki-outline ki-magnifier fs-3 position-absolute ms-4"></i>
                            <input
                                type="text"
                                className="form-control form-control-solid w-250px ps-12"
                                placeholder="Cari license key, domain, klien..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <select
                            className="form-select form-select-solid w-180px"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">Semua Status</option>
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="GRACE_PERIOD">GRACE_PERIOD</option>
                            <option value="SUSPENDED">SUSPENDED</option>
                            <option value="REVOKED">REVOKED</option>
                        </select>
                    </div>

                    <div className="card-toolbar">
                        <span className="badge badge-light-info font-monospace fs-7">
                            API: POST /api/v1/license/verify
                        </span>
                    </div>
                </div>

                <div className="card-body pt-0">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-6 gy-4">
                            <thead>
                                <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                                    <th>License Key</th>
                                    <th>Domain Terikat</th>
                                    <th>Klien &amp; Paket</th>
                                    <th>Verifikasi Terakhir</th>
                                    <th className="text-end">Status</th>
                                    {canEdit && <th className="text-end">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={canEdit ? 6 : 5} className="text-center py-10 text-muted">
                                            Belum ada License Key yang diterbitkan.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((lic) => (
                                        <tr key={lic.id}>
                                            <td className="font-monospace fw-bold text-gray-900">{lic.license_key}</td>
                                            <td className="font-monospace">
                                                <div>{lic.bound_domain}</div>
                                                <span className="badge badge-light-secondary fs-8 mt-1">
                                                    {(() => {
                                                        const p = lic.subscription?.product;
                                                        const text = [p?.short_description, ...(Array.isArray(p?.features) ? p.features : [])].join(' ');
                                                        const multi = (p?.quota_limit && Number(p.quota_limit) > 1) || /(\d+\s*subdomain|multi[- ]?subdomain|wildcard)/i.test(text);
                                                        return multi ? 'Multi-Subdomain' : 'Single Domain';
                                                    })()}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="fw-bold">{lic.subscription?.client_name || '-'}</div>
                                                <div className="text-muted fs-7">{lic.subscription?.product?.name || '-'}</div>
                                            </td>
                                            <td>
                                                {lic.last_verified_at
                                                    ? new Date(lic.last_verified_at).toLocaleString('id-ID')
                                                    : 'Belum pernah'}
                                            </td>
                                            <td className="text-end">
                                                <span className={`badge ${STATUS_BADGES[lic.status] || 'badge-light-secondary'}`}>
                                                    {lic.status}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td className="text-end">
                                                    {lic.status === 'SUSPENDED' || lic.status === 'REVOKED' ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-success rounded-none fw-bold"
                                                            onClick={() => handleStatusChange(lic, 'ACTIVE')}
                                                        >
                                                            Aktifkan Ulang
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-danger rounded-none fw-bold"
                                                            onClick={() => handleStatusChange(lic, 'SUSPENDED')}
                                                        >
                                                            Tangguhkan
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {links.length > 3 && (
                        <div className="d-flex justify-content-end pt-4">
                            <ul className="pagination">
                                {links.map((link, idx) => (
                                    <li key={idx} className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}>
                                        <a
                                            href={link.url || '#'}
                                            className="page-link"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                if (link.url) router.visit(link.url, { preserveState: true, preserveScroll: true });
                                            }}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
