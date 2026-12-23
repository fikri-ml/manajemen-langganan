import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { formatRupiah } from '../../../Utils/general';

const PAYMENT_BADGES = {
    PAID: 'badge-light-success',
    PENDING: 'badge-light-warning',
    CANCELLED: 'badge-light-secondary',
    EXPIRED: 'badge-light-danger',
    FAILED: 'badge-light-danger',
};

export default function TransactionsIndex({ transactions = {}, filters = {} }) {
    const { auth, flash, errors: pageErrors } = usePage().props;
    const adminUser = auth?.admin ?? auth?.user;
    const isSuperAdmin = adminUser?.is_superadmin ?? false;
    const userPermissions = adminUser?.permission_names || [];
    const canEdit =
        isSuperAdmin ||
        userPermissions.includes('transactions.edit') ||
        userPermissions.includes('transactions.update');
    const canDelete = isSuperAdmin || userPermissions.includes('transactions.delete');

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.payment_status || 'All');

    const [detailModal, setDetailModal] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [markPaidTarget, setMarkPaidTarget] = useState(null);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [actionBusy, setActionBusy] = useState(false);

    const cancelForm = useForm({
        cancel_reason: '',
    });

    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) window.toastr.success(flash.success);
            if (flash?.error) window.toastr.error(flash.error);
            if (pageErrors?.status) window.toastr.error(pageErrors.status);
        }
    }, [flash, pageErrors]);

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

    const openDetailModal = async (tx) => {
        setDetailLoading(true);
        setDetailModal({ transaction_number: tx.transaction_number });
        try {
            const response = await fetch(`/dns-admin/invoices/${tx.id}`, {
                headers: { Accept: 'application/json' },
            });
            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                if (window.toastr) {
                    window.toastr.error(json.message || 'Gagal memuat detail invoice.');
                }
                setDetailModal(null);
                return;
            }
            setDetailModal(json.invoice);
        } catch {
            if (window.toastr) {
                window.toastr.error('Terjadi kesalahan jaringan saat memuat detail invoice.');
            }
            setDetailModal(null);
        } finally {
            setDetailLoading(false);
        }
    };

    const confirmMarkPaid = () => {
        if (!markPaidTarget || actionBusy) return;
        setActionBusy(true);
        router.post(
            `/dns-admin/invoices/${markPaidTarget.id}/mark-paid`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => setMarkPaidTarget(null),
                onError: (errs) => {
                    if (window.toastr && errs?.status) {
                        window.toastr.error(errs.status);
                    }
                },
                onFinish: () => setActionBusy(false),
            }
        );
    };

    const openCancelModal = (tx) => {
        cancelForm.clearErrors();
        cancelForm.setData({ cancel_reason: '' });
        setCancelTarget(tx);
    };

    const submitCancel = (e) => {
        e.preventDefault();
        if (!cancelTarget) return;

        cancelForm.post(`/dns-admin/invoices/${cancelTarget.id}/cancel`, {
            preserveScroll: true,
            onSuccess: () => {
                setCancelTarget(null);
                cancelForm.reset();
            },
            onError: (errs) => {
                if (window.toastr && errs?.status) {
                    window.toastr.error(errs.status);
                }
            },
        });
    };

    const confirmSoftDelete = () => {
        if (!deleteTarget || actionBusy) return;
        setActionBusy(true);
        router.delete(`/dns-admin/invoices/${deleteTarget.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setActionBusy(false),
        });
    };

    const handleRestore = (tx) => {
        router.post(
            `/dns-admin/invoices/${tx.id}/restore`,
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
                            <option value="PENDING">PENDING</option>
                            <option value="PAID">PAID</option>
                            <option value="CANCELLED">CANCELLED</option>
                            <option value="EXPIRED">EXPIRED</option>
                            <option value="FAILED">FAILED</option>
                            <option value="TRASHED">TRASHED (Arsip)</option>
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
                                    <th className="text-end min-w-220px">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-700">
                                {items.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="text-center py-10 text-muted">
                                            Belum ada riwayat invoice.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((tx) => {
                                        const isTrashed = Boolean(tx.deleted_at);
                                        const isPending = tx.payment_status === 'PENDING' && !isTrashed;

                                        return (
                                            <tr key={tx.id}>
                                                <td className="font-monospace fw-bold text-gray-900">
                                                    <div>{tx.transaction_number}</div>
                                                    {tx.referral_code_used && (
                                                        <span className="badge badge-light-info fs-8 mt-1">
                                                            Ref: {tx.referral_code_used}
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="fw-bold">{tx.donor_name}</div>
                                                    <div className="text-muted fs-7">{tx.donor_email}</div>
                                                </td>
                                                <td>
                                                    <div>{tx.notes || '-'}</div>
                                                    {tx.cancel_reason && (
                                                        <div className="text-danger fs-8 mt-1">
                                                            Alasan batal: {tx.cancel_reason}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>{tx.payment_method?.name || tx.payment_provider_id || '-'}</td>
                                                <td className="text-end fw-bold">{formatRupiah(tx.total_amount)}</td>
                                                <td className="text-end">
                                                    <span className={`badge ${PAYMENT_BADGES[tx.payment_status] || 'badge-light-secondary'}`}>
                                                        {tx.payment_status}
                                                    </span>
                                                    {isTrashed && (
                                                        <span className="badge badge-light-dark ms-1">
                                                            TRASHED
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="text-end">
                                                    <div className="d-inline-flex flex-wrap justify-content-end gap-1">
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light rounded-none border border-gray-300 px-2.5 py-1 fw-bold fs-8"
                                                            onClick={() => openDetailModal(tx)}
                                                        >
                                                            Detail
                                                        </button>

                                                        {canEdit && isPending && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-light-success rounded-none border border-success-subtle px-2.5 py-1 fw-bold fs-8"
                                                                    onClick={() => setMarkPaidTarget(tx)}
                                                                >
                                                                    Tandai Lunas
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-light-warning rounded-none border border-warning-subtle px-2.5 py-1 fw-bold fs-8"
                                                                    onClick={() => openCancelModal(tx)}
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </>
                                                        )}

                                                        {canDelete && !isTrashed && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-light-danger rounded-none border border-danger-subtle px-2.5 py-1 fw-bold fs-8"
                                                                onClick={() => setDeleteTarget(tx)}
                                                            >
                                                                Hapus
                                                            </button>
                                                        )}

                                                        {canEdit && isTrashed && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-light-primary rounded-none border border-primary-subtle px-2.5 py-1 fw-bold fs-8"
                                                                onClick={() => handleRestore(tx)}
                                                            >
                                                                Pulihkan
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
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

            {/* Modal Detail Invoice */}
            {detailModal &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setDetailModal(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div
                            className="modal-dialog modal-dialog-centered modal-lg"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="modal-content rounded-none border border-dark" style={{ pointerEvents: 'auto' }}>
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold font-monospace">
                                        Detail Invoice — {detailModal.transaction_number}
                                    </h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm btn-active-light-primary rounded-none"
                                        onClick={() => setDetailModal(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <div className="modal-body">
                                    {detailLoading ? (
                                        <div className="py-8 text-center text-muted fw-bold">
                                            Memuat detail invoice...
                                        </div>
                                    ) : (
                                        <div className="space-y-4 fs-7">
                                            <div className="row g-3">
                                                <div className="col-md-6">
                                                    <div className="border p-3 bg-light">
                                                        <div className="text-muted fs-8 text-uppercase fw-bold">Klien</div>
                                                        <div className="fw-bold text-gray-900">{detailModal.client_name}</div>
                                                        <div className="text-muted">{detailModal.billing_email}</div>
                                                        <div className="font-monospace mt-1">Domain: {detailModal.target_domain}</div>
                                                    </div>
                                                </div>
                                                <div className="col-md-6">
                                                    <div className="border p-3 bg-light">
                                                        <div className="text-muted fs-8 text-uppercase fw-bold">Pembayaran &amp; Status</div>
                                                        <div className="fw-bold">
                                                            Status:{' '}
                                                            <span className={`badge ${PAYMENT_BADGES[detailModal.payment_status] || 'badge-light-secondary'}`}>
                                                                {detailModal.payment_status}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1">Metode: {detailModal.payment_method}</div>
                                                        {detailModal.referral_code_used && (
                                                            <div className="mt-1 font-monospace">
                                                                Affiliate: {detailModal.referral_code_used}{' '}
                                                                {detailModal.affiliate_owner ? `(${detailModal.affiliate_owner})` : ''}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {Array.isArray(detailModal.items) && detailModal.items.length > 0 && (
                                                <div className="border p-3">
                                                    <div className="text-muted fs-8 text-uppercase fw-bold mb-2">Rincian Item</div>
                                                    <table className="table table-sm mb-0">
                                                        <thead>
                                                            <tr className="text-muted fs-8 text-uppercase">
                                                                <th>Produk</th>
                                                                <th>Durasi</th>
                                                                <th>Qty</th>
                                                                <th className="text-end">Subtotal</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {detailModal.items.map((item) => (
                                                                <tr key={item.id}>
                                                                    <td>
                                                                        <div className="fw-bold">{item.product_name}</div>
                                                                        {item.license_key && (
                                                                            <div className="font-monospace fs-8 text-success">
                                                                                Key: {item.license_key}
                                                                            </div>
                                                                        )}
                                                                    </td>
                                                                    <td>{item.duration_months} Bulan</td>
                                                                    <td>{item.qty}</td>
                                                                    <td className="text-end font-monospace fw-bold">
                                                                        {formatRupiah(item.subtotal)}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}

                                            <div className="border p-3 bg-light">
                                                <div className="d-flex justify-content-between">
                                                    <span>Subtotal</span>
                                                    <span className="font-monospace fw-bold">{formatRupiah(detailModal.amount || 0)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mt-1">
                                                    <span>Biaya Layanan</span>
                                                    <span className="font-monospace fw-bold">{formatRupiah(detailModal.fee_amount || 0)}</span>
                                                </div>
                                                <div className="d-flex justify-content-between mt-2 pt-2 border-top fw-bolder fs-6">
                                                    <span>Total Tagihan</span>
                                                    <span className="font-monospace">{formatRupiah(detailModal.total_amount || 0)}</span>
                                                </div>
                                            </div>

                                            {Array.isArray(detailModal.status_history) && (
                                                <div className="border p-3">
                                                    <div className="text-muted fs-8 text-uppercase fw-bold mb-2">Riwayat Status</div>
                                                    <ul className="list-unstyled mb-0 space-y-1">
                                                        {detailModal.status_history.map((h, i) => (
                                                            <li key={i} className="fs-8">
                                                                <strong className="font-monospace">[{h.status}]</strong> {h.at} — {h.note}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn btn-light rounded-none"
                                        onClick={() => setDetailModal(null)}
                                    >
                                        Tutup
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Modal Konfirmasi Tandai Lunas */}
            {markPaidTarget &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setMarkPaidTarget(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content rounded-none border border-dark" style={{ pointerEvents: 'auto' }}>
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold">Konfirmasi Tandai Lunas</h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm rounded-none"
                                        onClick={() => setMarkPaidTarget(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <div className="modal-body fs-7">
                                    Tandai invoice <strong className="font-monospace">{markPaidTarget.transaction_number}</strong> sebesar{' '}
                                    <strong>{formatRupiah(markPaidTarget.total_amount)}</strong> sebagai <strong>PAID</strong>? Langganan, License Key, dan komisi affiliate terkait akan diaktifkan otomatis.
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-light rounded-none" onClick={() => setMarkPaidTarget(null)}>
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-success fw-bold rounded-none"
                                        disabled={actionBusy}
                                        onClick={confirmMarkPaid}
                                    >
                                        {actionBusy ? 'Memproses...' : 'Ya, Tandai Lunas'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Modal Cancel Invoice */}
            {cancelTarget &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setCancelTarget(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content rounded-none border border-dark" style={{ pointerEvents: 'auto' }}>
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold">Batalkan Invoice</h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm rounded-none"
                                        onClick={() => setCancelTarget(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <form onSubmit={submitCancel}>
                                    <div className="modal-body fs-7">
                                        <p className="mb-3">
                                            Batalkan invoice <strong className="font-monospace">{cancelTarget.transaction_number}</strong>? Status akan berubah menjadi <strong>CANCELLED</strong>.
                                        </p>
                                        <label htmlFor="invoice-cancel-reason" className="form-label fw-bold">
                                            Alasan Pembatalan (Opsional)
                                        </label>
                                        <textarea
                                            id="invoice-cancel-reason"
                                            rows={3}
                                            className={`form-control form-control-solid rounded-none ${cancelForm.errors.cancel_reason ? 'is-invalid' : ''}`}
                                            placeholder="Contoh: Dibatalkan atas permintaan klien."
                                            value={cancelForm.data.cancel_reason}
                                            onChange={(e) => cancelForm.setData('cancel_reason', e.target.value)}
                                            disabled={cancelForm.processing}
                                        />
                                        {cancelForm.errors.cancel_reason && (
                                            <div className="invalid-feedback d-block">{cancelForm.errors.cancel_reason}</div>
                                        )}
                                    </div>
                                    <div className="modal-footer">
                                        <button type="button" className="btn btn-light rounded-none" onClick={() => setCancelTarget(null)}>
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-warning fw-bold rounded-none"
                                            disabled={cancelForm.processing}
                                        >
                                            {cancelForm.processing ? 'Membatalkan...' : 'Konfirmasi Cancel'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Modal Konfirmasi Soft Delete */}
            {deleteTarget &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="modal fade show d-block"
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setDeleteTarget(null)}
                        style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1055 }}
                    >
                        <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content rounded-none border border-dark" style={{ pointerEvents: 'auto' }}>
                                <div className="modal-header">
                                    <h3 className="modal-title fw-bold">Hapus Invoice (Soft Delete)</h3>
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm rounded-none"
                                        onClick={() => setDeleteTarget(null)}
                                    >
                                        <i className="ki-outline ki-cross fs-2"></i>
                                    </button>
                                </div>
                                <div className="modal-body fs-7">
                                    Arsipkan invoice <strong className="font-monospace">{deleteTarget.transaction_number}</strong>? Data tetap tersimpan di database (`deleted_at`) dan dapat dilihat kembali melalui filter <strong>TRASHED</strong>.
                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn btn-light rounded-none" onClick={() => setDeleteTarget(null)}>
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger fw-bold rounded-none"
                                        disabled={actionBusy}
                                        onClick={confirmSoftDelete}
                                    >
                                        {actionBusy ? 'Menghapus...' : 'Ya, Hapus'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </AdminLayout>
    );
}
