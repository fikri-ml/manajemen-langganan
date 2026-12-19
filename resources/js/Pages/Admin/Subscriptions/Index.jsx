import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { formatRupiah } from '../../../Utils/general';

const STATUS_BADGES = {
    ACTIVE: 'badge-light-success',
    GRACE_PERIOD: 'badge-light-warning',
    PENDING: 'badge-light-primary',
    SUSPENDED: 'badge-light-danger',
    EXPIRED: 'badge-light-danger',
};

export default function SubscriptionsIndex({ subscriptions = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('subscriptions.edit') ||
        userPermissions.includes('subscriptions.update');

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
                '/dns-admin/subscriptions/search',
                { search: searchTerm, status: statusFilter, page: 1 },
                { preserveState: true, preserveScroll: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, statusFilter]);

    const handleStatusChange = (sub, nextStatus) => {
        router.patch(
            `/dns-admin/subscriptions/${sub.id}/status`,
            { status: nextStatus },
            { preserveScroll: true }
        );
    };

    const items = subscriptions.data || [];
    const links = subscriptions.links || [];

    return (
        <AdminLayout
            title="Data Langganan Klien"
            breadcrumbs={[
                { label: 'SUBSENGINE // BILLING', link: '/dns-admin' },
                { label: 'Data Langganan Klien' },
            ]}
        >
            <Head title="Data Langganan Klien - SUBSENGINE // BILLING" />

            <div className="card card-flush">
                <div className="card-header align-items-center py-5 gap-3">
                    <div className="card-title flex-wrap gap-3">
                        <div className="d-flex align-items-center position-relative my-1">
                            <i className="ki-outline ki-magnifier fs-3 position-absolute ms-4"></i>
                            <input
                                type="text"
                                className="form-control form-control-solid w-250px ps-12"
                                placeholder="Cari klien, email, domain..."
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
                            <option value="PENDING">PENDING</option>
                            <option value="SUSPENDED">SUSPENDED</option>
                            <option value="EXPIRED">EXPIRED</option>
                        </select>
                    </div>
                </div>

                <div className="card-body pt-0">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-6 gy-4">
                            <thead>
                                <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                                    <th>Klien &amp; Email</th>
                                    <th>Domain Target</th>
                                    <th>Produk &amp; Durasi</th>
                                    <th>License Key</th>
                                    <th className="text-end">Nominal</th>
                                    <th className="text-end">Jatuh Tempo</th>
                                    <th className="text-end">Status</th>
                                    {canEdit && <th className="text-end">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={canEdit ? 8 : 7} className="text-center py-10 text-muted">
                                            Belum ada data langganan klien.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((sub) => (
                                        <tr key={sub.id}>
                                            <td>
                                                <div className="fw-bold text-gray-900">{sub.client_name}</div>
                                                <div className="text-muted fs-7">{sub.billing_email}</div>
                                            </td>
                                            <td className="font-monospace">{sub.target_domain}</td>
                                            <td>
                                                <div>{sub.product?.name || '-'}</div>
                                                <span className="text-muted fs-7">{sub.duration_months} Bulan</span>
                                            </td>
                                            <td className="font-monospace">{sub.license?.license_key || '-'}</td>
                                            <td className="text-end fw-bold">{formatRupiah(sub.amount)}</td>
                                            <td className="text-end">
                                                {sub.expires_at ? new Date(sub.expires_at).toLocaleDateString('id-ID') : '-'}
                                            </td>
                                            <td className="text-end">
                                                <span className={`badge ${STATUS_BADGES[sub.status] || 'badge-light-secondary'}`}>
                                                    {sub.status}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td className="text-end">
                                                    {sub.status === 'SUSPENDED' ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-success fw-bold"
                                                            onClick={() => handleStatusChange(sub, 'ACTIVE')}
                                                        >
                                                            Aktifkan
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-danger fw-bold"
                                                            onClick={() => handleStatusChange(sub, 'SUSPENDED')}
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
