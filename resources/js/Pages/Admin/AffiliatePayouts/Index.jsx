import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { formatRupiah } from '../../../Utils/general';

const PAYOUT_BADGES = {
    pending: { label: 'PENDING', cls: 'badge-light-warning' },
    approved: { label: 'APPROVED', cls: 'badge-light-info' },
    paid: { label: 'PAID', cls: 'badge-light-success' },
    rejected: { label: 'REJECTED', cls: 'badge-light-danger' },
};

export default function AffiliatePayoutsIndex({ payouts = {}, stats = {}, filters = {} }) {
    const { auth, flash } = usePage().props;
    const adminUser = auth?.admin ?? auth?.user;
    const isSuperAdmin = adminUser?.is_superadmin ?? false;
    const userPermissions = adminUser?.permission_names || [];
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('affiliate-payouts.edit') ||
        userPermissions.includes('affiliate-payouts.approve') ||
        userPermissions.includes('transactions.edit') ||
        userPermissions.includes('payments.edit');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'All');
    const [paidModalTarget, setPaidModalTarget] = useState(null);
    const [rejectModalTarget, setRejectModalTarget] = useState(null);

    const paidForm = useForm({
        transfer_proof: null,
        admin_note: '',
    });

    const rejectForm = useForm({
        admin_note: '',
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
            statusFilter !== (filters.status || 'All');
        if (!changed) return;

        const timer = setTimeout(() => {
            router.post(
                '/dns-admin/affiliate-payouts/search',
                { search: searchTerm, status: statusFilter, page: 1 },
                { preserveState: true, preserveScroll: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, statusFilter]);

    const openMarkPaidModal = (payout) => {
        paidForm.clearErrors();
        paidForm.setData({ transfer_proof: null, admin_note: '' });
        setPaidModalTarget(payout);
    };

    const openRejectModal = (payout) => {
        rejectForm.clearErrors();
        rejectForm.setData({ admin_note: '' });
        setRejectModalTarget(payout);
    };

    const submitMarkPaid = (e) => {
        e.preventDefault();
        if (!paidModalTarget) return;

        paidForm.post(`/dns-admin/affiliate-payouts/${paidModalTarget.id}/mark-paid`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setPaidModalTarget(null);
                paidForm.reset();
            },
        });
    };

    const submitReject = (e) => {
        e.preventDefault();
        if (!rejectModalTarget) return;

        rejectForm.post(`/dns-admin/affiliate-payouts/${rejectModalTarget.id}/reject`, {
            preserveScroll: true,
            onSuccess: () => {
                setRejectModalTarget(null);
                rejectForm.reset();
            },
        });
    };

    const items = payouts.data || [];
    const links = payouts.links || [];

    return (
        <AdminLayout
            title="Pencairan Affiliate"
            breadcrumbs={[
                { label: 'SUBSENGINE // BILLING', link: '/dns-admin' },
                { label: 'Pencairan Affiliate' },
            ]}
        >
            <Head title="Pencairan Affiliate - SUBSENGINE // BILLING" />

            {/* KPI Summary Cards */}
            <div className="row g-4 mb-6">
                <div className="col-md-4">
                    <div className="card border border-gray-200 rounded-4 p-5">
                        <div className="fs-8 fw-bold text-uppercase text-muted">Menunggu Review (Pending)</div>
                        <div className="fs-2 fw-bolder text-warning mt-1">{stats.pending_count || 0} Pengajuan</div>
                        <div className="fs-7 fw-semibold text-gray-700 mt-1">{formatRupiah(stats.pending_amount || 0)}</div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border border-gray-200 rounded-4 p-5">
                        <div className="fs-8 fw-bold text-uppercase text-muted">Sudah Dibayar (Paid)</div>
                        <div className="fs-2 fw-bolder text-success mt-1">{stats.paid_count || 0} Pengajuan</div>
                        <div className="fs-7 fw-semibold text-gray-700 mt-1">{formatRupiah(stats.paid_amount || 0)}</div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border border-gray-200 rounded-4 p-5">
                        <div className="fs-8 fw-bold text-uppercase text-muted">Ditolak (Rejected)</div>
                        <div className="fs-2 fw-bolder text-danger mt-1">{stats.rejected_count || 0} Pengajuan</div>
                        <div className="fs-7 fw-semibold text-gray-700 mt-1">{formatRupiah(stats.rejected_amount || 0)}</div>
                    </div>
                </div>
            </div>

            <div className="card card-flush">
                <div className="card-header align-items-center py-5 gap-3">
                    <div className="card-title flex-wrap gap-3">
                        <div className="d-flex align-items-center position-relative my-1">
                            <i className="ki-outline ki-magnifier fs-3 position-absolute ms-4"></i>
                            <input
                                type="text"
                                className="form-control form-control-solid w-250px ps-12"
                                placeholder="Cari no. payout, member, bank..."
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
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                </div>

                <div className="card-body pt-0">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-6 gy-5">
                            <thead>
                                <tr className="text-start text-gray-500 fw-bold fs-7 text-uppercase gs-0">
                                    <th>No. Pencairan</th>
                                    <th>Member / Kode</th>
                                    <th>Rekening Tujuan</th>
                                    <th className="text-end">Nominal</th>
                                    <th>Status</th>
                                    <th>Bukti &amp; Review</th>
                                    <th className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="text-center py-10 text-gray-500">
                                            Belum ada pengajuan pencairan affiliate.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((payout) => {
                                        const badge = PAYOUT_BADGES[payout.status] ?? {
                                            label: payout.status,
                                            cls: 'badge-light-secondary',
                                        };
                                        const canAction =
                                            canEdit &&
                                            (payout.status === 'pending' || payout.status === 'approved');

                                        return (
                                            <tr key={payout.id}>
                                                <td>
                                                    <div className="fw-bold text-gray-900 font-monospace">
                                                        {payout.payout_number}
                                                    </div>
                                                    <div className="text-muted fs-8">
                                                        {payout.created_at
                                                            ? new Date(payout.created_at).toLocaleString('id-ID')
                                                            : '-'}
                                                    </div>
                                                </td>
                                                <td>
                                                    <div className="fw-bold text-gray-900">
                                                        {payout.user?.name || '-'}
                                                    </div>
                                                    <div className="text-muted fs-8">
                                                        {payout.user?.email}
                                                    </div>
                                                    {payout.affiliate?.referral_code && (
                                                        <span className="badge badge-light-primary fs-8 mt-1">
                                                            {payout.affiliate.referral_code}
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="fw-bold text-gray-900">
                                                        {payout.bank_name} • {payout.account_number}
                                                    </div>
                                                    <div className="text-muted fs-8">
                                                        a.n. {payout.account_holder}
                                                    </div>
                                                    {payout.notes && (
                                                        <div className="text-gray-600 fs-8 mt-1">
                                                            Catatan: {payout.notes}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="text-end fw-bold text-gray-900 font-monospace">
                                                    {formatRupiah(payout.amount)}
                                                </td>
                                                <td>
                                                    <span className={`badge ${badge.cls} fw-bold`}>
                                                        {badge.label}
                                                    </span>
                                                </td>
                                                <td>
                                                    {payout.transfer_proof_url && (
                                                        <div>
                                                            <a
                                                                href={payout.transfer_proof_url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="text-primary fw-bold fs-8 text-decoration-underline"
                                                            >
                                                                Lihat Bukti Transfer
                                                            </a>
                                                        </div>
                                                    )}
                                                    {payout.admin_note && (
                                                        <div className="text-gray-700 fs-8 mt-1">
                                                            Note: {payout.admin_note}
                                                        </div>
                                                    )}
                                                    {payout.reviewed_by?.name && (
                                                        <div className="text-muted fs-8 mt-1">
                                                            Reviewer: {payout.reviewed_by.name}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="text-end">
                                                    {canAction ? (
                                                        <div className="d-inline-flex gap-2">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-light-success fw-bold"
                                                                onClick={() => openMarkPaidModal(payout)}
                                                            >
                                                                Tandai Dibayar
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-light-danger fw-bold"
                                                                onClick={() => openRejectModal(payout)}
                                                            >
                                                                Tolak
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted fs-8">Selesai</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {links.length > 3 && (
                        <div className="d-flex justify-content-end mt-4">
                            <ul className="pagination">
                                {links.map((link, idx) => (
                                    <li
                                        key={idx}
                                        className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}
                                    >
                                        <button
                                            type="button"
                                            className="page-link"
                                            disabled={!link.url}
                                            onClick={() =>
                                                link.url && router.visit(link.url, { preserveScroll: true })
                                            }
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Tandai Dibayar */}
            {paidModalTarget &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setPaidModalTarget(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div
                            className="modal-dialog modal-dialog-centered"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div
                                className="modal-content rounded-4 border-0"
                                style={{ pointerEvents: 'auto' }}
                            >
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold text-gray-900">
                                        Tandai Dibayar — {paidModalTarget.payout_number}
                                    </h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                        onClick={() => setPaidModalTarget(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <form onSubmit={submitMarkPaid}>
                                    <div className="modal-body">
                                        <div className="border rounded-3 bg-light p-3 mb-4 fs-7">
                                            <div>
                                                <strong>Member:</strong> {paidModalTarget.user?.name}
                                            </div>
                                            <div>
                                                <strong>Tujuan:</strong> {paidModalTarget.bank_name} •{' '}
                                                {paidModalTarget.account_number} (a.n.{' '}
                                                {paidModalTarget.account_holder})
                                            </div>
                                            <div>
                                                <strong>Nominal:</strong>{' '}
                                                {formatRupiah(paidModalTarget.amount)}
                                            </div>
                                        </div>

                                        <div className="mb-4">
                                            <label
                                                htmlFor="payout-transfer-proof"
                                                className="form-label fw-bold text-gray-800"
                                            >
                                                Bukti Transfer (Opsional - JPG/PNG/PDF, max 5MB)
                                            </label>
                                            <input
                                                id="payout-transfer-proof"
                                                type="file"
                                                accept=".jpg,.jpeg,.png,.webp,.pdf"
                                                className={`form-control form-control-solid ${paidForm.errors.transfer_proof ? 'is-invalid' : ''}`}
                                                onChange={(e) =>
                                                    paidForm.setData(
                                                        'transfer_proof',
                                                        e.target.files?.[0] || null
                                                    )
                                                }
                                                disabled={paidForm.processing}
                                            />
                                            {paidForm.errors.transfer_proof && (
                                                <div className="invalid-feedback d-block">
                                                    {paidForm.errors.transfer_proof}
                                                </div>
                                            )}
                                        </div>

                                        <div className="mb-2">
                                            <label
                                                htmlFor="payout-paid-note"
                                                className="form-label fw-bold text-gray-800"
                                            >
                                                Catatan Admin (Opsional)
                                            </label>
                                            <textarea
                                                id="payout-paid-note"
                                                rows={3}
                                                className="form-control form-control-solid"
                                                placeholder="Referensi transfer bank / catatan..."
                                                value={paidForm.data.admin_note}
                                                onChange={(e) =>
                                                    paidForm.setData('admin_note', e.target.value)
                                                }
                                                disabled={paidForm.processing}
                                            />
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button
                                            type="button"
                                            className="btn btn-light rounded-3"
                                            onClick={() => setPaidModalTarget(null)}
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-success fw-bold rounded-3"
                                            disabled={paidForm.processing}
                                        >
                                            {paidForm.processing
                                                ? 'Memproses...'
                                                : 'Konfirmasi Dibayar'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Modal Tolak Pencairan */}
            {rejectModalTarget &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setRejectModalTarget(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div
                            className="modal-dialog modal-dialog-centered"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div
                                className="modal-content rounded-4 border-0"
                                style={{ pointerEvents: 'auto' }}
                            >
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold text-gray-900">
                                        Tolak Pencairan — {rejectModalTarget.payout_number}
                                    </h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm btn-active-light-primary rounded-circle"
                                        onClick={() => setRejectModalTarget(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <form onSubmit={submitReject}>
                                    <div className="modal-body">
                                        <p className="text-muted fs-7 mb-4">
                                            Saldo sebesar{' '}
                                            <strong>{formatRupiah(rejectModalTarget.amount)}</strong>{' '}
                                            akan dikembalikan ke saldo tersedia milik{' '}
                                            <strong>{rejectModalTarget.user?.name}</strong>.
                                        </p>

                                        <div className="mb-2">
                                            <label
                                                htmlFor="payout-reject-note"
                                                className="form-label fw-bold text-gray-800"
                                            >
                                                Alasan Penolakan (Wajib)
                                            </label>
                                            <textarea
                                                id="payout-reject-note"
                                                rows={3}
                                                className={`form-control form-control-solid ${rejectForm.errors.admin_note ? 'is-invalid' : ''}`}
                                                placeholder="Contoh: Nomor rekening tidak valid atau nama pemilik tidak cocok."
                                                value={rejectForm.data.admin_note}
                                                onChange={(e) =>
                                                    rejectForm.setData('admin_note', e.target.value)
                                                }
                                                disabled={rejectForm.processing}
                                                required
                                            />
                                            {rejectForm.errors.admin_note && (
                                                <div className="invalid-feedback d-block">
                                                    {rejectForm.errors.admin_note}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="modal-footer">
                                        <button
                                            type="button"
                                            className="btn btn-light rounded-3"
                                            onClick={() => setRejectModalTarget(null)}
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-danger fw-bold rounded-3"
                                            disabled={rejectForm.processing}
                                        >
                                            {rejectForm.processing
                                                ? 'Menolak...'
                                                : 'Tolak & Kembalikan Saldo'}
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
