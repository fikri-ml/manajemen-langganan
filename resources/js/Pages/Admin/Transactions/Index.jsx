import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { formatRupiah } from '../../../Utils/general';

const PAYMENT_BADGES = {
    PAID: 'badge-light-success',
    PENDING: 'badge-light-warning',
    EXPIRED: 'badge-light-danger',
    FAILED: 'badge-light-danger',
};

export default function TransactionsIndex({ transactions = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('transactions.edit') ||
        userPermissions.includes('transactions.update');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.payment_status || 'All');

    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) window.toastr.success(flash.success);
            if (flash?.error) window.toastr.error(flash.error);
        }
    }, [flash]);

    useEffect(() => {
        const changed =
            searchTerm !== (filters.search || '') ||
            statusFilter !== (filters.payment_status || 'All');
        if (!changed) return;

        const timer = setTimeout(() => {
            router.post(
                '/dns-admin/transactions/search',
                { search: searchTerm, payment_status: statusFilter, page: 1 },
                { preserveState: true, preserveScroll: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, statusFilter]);

    const handleMarkPaid = (tx) => {
        router.post(
            `/dns-admin/transactions/${tx.id}/mark-paid`,
            {},
            { preserveScroll: true }
        );
    };

    const items = transactions.data || [];
    const links = transactions.links || [];

    return (
        <AdminLayout
            title="Riwayat Invoice & Transaksi"
            breadcrumbs={[
                { label: 'SUBSENGINE // BILLING', link: '/dns-admin' },
                { label: 'Riwayat Invoice' },
            ]}
        >
            <Head title="Riwayat Invoice - SUBSENGINE // BILLING" />

            <div className="card card-flush">
                <div className="card-header align-items-center py-5 gap-3">
                    <div className="card-title flex-wrap gap-3">
                        <div className="d-flex align-items-center position-relative my-1">
                            <i className="ki-outline ki-magnifier fs-3 position-absolute ms-4"></i>
                            <input
                                type="text"
                                className="form-control form-control-solid w-250px ps-12"
                                placeholder="Cari invoice, klien, catatan..."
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
                            <option value="PAID">PAID</option>
                            <option value="PENDING">PENDING</option>
                            <option value="EXPIRED">EXPIRED</option>
                            <option value="FAILED">FAILED</option>
                        </select>
                    </div>
                </div>

                <div className="card-body pt-0">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-6 gy-4">
                            <thead>
                                <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                                    <th>No. Invoice</th>
                                    <th>Klien</th>
                                    <th>Keterangan</th>
                                    <th>Metode Bayar</th>
                                    <th className="text-end">Total</th>
                                    <th className="text-end">Status</th>
                                    {canEdit && <th className="text-end">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={canEdit ? 7 : 6} className="text-center py-10 text-muted">
                                            Belum ada riwayat invoice.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((tx) => (
                                        <tr key={tx.id}>
                                            <td className="font-monospace fw-bold text-gray-900">{tx.transaction_number}</td>
                                            <td>
                                                <div className="fw-bold">{tx.donor_name}</div>
                                                <div className="text-muted fs-7">{tx.donor_email}</div>
                                            </td>
                                            <td>{tx.notes || '-'}</td>
                                            <td>{tx.payment_method?.name || tx.payment_provider_id || '-'}</td>
                                            <td className="text-end fw-bold">{formatRupiah(tx.total_amount)}</td>
                                            <td className="text-end">
                                                <span className={`badge ${PAYMENT_BADGES[tx.payment_status] || 'badge-light-secondary'}`}>
                                                    {tx.payment_status}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td className="text-end">
                                                    {tx.payment_status === 'PENDING' && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-success fw-bold"
                                                            onClick={() => handleMarkPaid(tx)}
                                                        >
                                                            Tandai Lunas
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
