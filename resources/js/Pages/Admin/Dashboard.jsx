import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import { formatRupiah } from '../../Utils/general';

const STATUS_BADGES = {
    PAID: 'badge-light-success',
    PENDING: 'badge-light-warning',
    EXPIRED: 'badge-light-danger',
    FAILED: 'badge-light-danger',
};

export default function Dashboard({ stats = {}, recentTransactions = [] }) {
    const actions = (
        <>
            <Link href="/dns-admin/products" className="btn btn-sm btn-light-primary me-2 fw-bold">
                <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Produk
            </Link>
            <Link href="/dns-admin/licenses" className="btn btn-sm btn-primary fw-bold">
                <i className="ki-outline ki-key fs-6 me-1"></i> Cek Aktivasi Lisensi
            </Link>
        </>
    );

    const revenueTotal = Number(stats.revenue_total || 0);
    const revenueTarget = 60000000;
    const revenuePct = Math.min(100, Math.round((revenueTotal / revenueTarget) * 100));
    const activeDomains = Number(stats.active_domains || 0);
    const proCount = Number(stats.pro_count || 0);
    const otherCount = Number(stats.other_count || 0);
    const activeProducts = Number(stats.active_products || 0);
    const totalProducts = Number(stats.total_products || 0);
    const graceCount = Number(stats.grace_period_count || 0);

    return (
        <AdminLayout
            title="Dashboard Overview"
            breadcrumbs={[
                { label: 'SUBSENGINE // BILLING', link: '/dns-admin' },
                { label: 'Overview' },
            ]}
            actions={actions}
        >
            <Head title="Dashboard Overview - SUBSENGINE // BILLING" />

            {/* KPI Card Grid */}
            <div className="row g-5 gx-xl-10 mb-5 mb-xl-10">
                {/* Card 1: Pendapatan Langganan */}
                <div className="col-md-6 col-lg-6 col-xl-3 mb-md-5 mb-xl-10">
                    <div className="card card-flush h-md-100">
                        <div className="card-header pt-5">
                            <div className="card-title d-flex flex-column">
                                <div className="d-flex align-items-center mb-2">
                                    <span className="fs-2hx fw-bold text-gray-900 me-2 lh-1 ls-n2">
                                        {formatRupiah(revenueTotal)}
                                    </span>
                                </div>
                                <span className="text-gray-500 pt-1 fw-semibold fs-6">Pendapatan Langganan (ARR/MRR)</span>
                            </div>
                        </div>
                        <div className="card-body d-flex align-items-end pt-0">
                            <div className="d-flex align-items-center flex-column mt-3 w-100">
                                <div className="d-flex justify-content-between w-100 mt-auto mb-2">
                                    <span className="fw-bold fs-6 text-gray-900">Target {formatRupiah(revenueTarget)}</span>
                                    <span className="fw-bold fs-6 text-gray-500">{revenuePct}%</span>
                                </div>
                                <div className="h-8px w-100 bg-light-success rounded">
                                    <div className="bg-success rounded h-8px" style={{ width: `${revenuePct}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Card 2: Klien & Domain Aktif */}
                <div className="col-md-6 col-lg-6 col-xl-3 mb-md-5 mb-xl-10">
                    <div className="card card-flush h-md-100">
                        <div className="card-header pt-5">
                            <div className="card-title d-flex flex-column">
                                <div className="d-flex align-items-center mb-2">
                                    <span className="fs-2hx fw-bold text-gray-900 me-2 lh-1 ls-n2">{activeDomains} Domain</span>
                                    <span className="badge badge-light-success fs-base">
                                        {stats.active_licenses ?? 0} Lisensi
                                    </span>
                                </div>
                                <span className="text-gray-500 pt-1 fw-semibold fs-6">Klien &amp; Domain Aktif</span>
                            </div>
                        </div>
                        <div className="card-body d-flex align-items-end pt-0">
                            <div className="d-flex align-items-center flex-column mt-3 w-100">
                                <div className="d-flex justify-content-between w-100 mt-auto mb-2">
                                    <span className="fw-bold fs-6 text-gray-900">{proCount} Pro • {otherCount} Lainnya</span>
                                    <span className="fw-bold fs-6 text-gray-500">Active</span>
                                </div>
                                <div className="h-8px w-100 bg-light-primary rounded">
                                    <div className="bg-primary rounded h-8px" style={{ width: '100%' }}></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Card 3: Paket & Add-On Aktif */}
                <div className="col-md-6 col-lg-6 col-xl-3 mb-md-5 mb-xl-10">
                    <div className="card card-flush h-md-100">
                        <div className="card-header pt-5">
                            <div className="card-title d-flex flex-column">
                                <div className="d-flex align-items-center mb-2">
                                    <span className="fs-2hx fw-bold text-gray-900 me-2 lh-1 ls-n2">{activeProducts} Item</span>
                                    <span className="badge badge-light-primary fs-base">Aktif</span>
                                </div>
                                <span className="text-gray-500 pt-1 fw-semibold fs-6">Paket &amp; Add-On Aktif</span>
                            </div>
                        </div>
                        <div className="card-body d-flex align-items-end pt-0">
                            <div className="d-flex align-items-center flex-column mt-3 w-100">
                                <div className="d-flex justify-content-between w-100 mt-auto mb-2">
                                    <span className="fw-bold fs-6 text-gray-900">Dari {totalProducts} Total Katalog</span>
                                    <span className="fw-bold fs-6 text-gray-500">
                                        {totalProducts > 0 ? Math.round((activeProducts / totalProducts) * 100) : 0}%
                                    </span>
                                </div>
                                <div className="h-8px w-100 bg-light-info rounded">
                                    <div
                                        className="bg-info rounded h-8px"
                                        style={{ width: `${totalProducts > 0 ? Math.round((activeProducts / totalProducts) * 100) : 0}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Card 4: Masa Tenggang (Grace Period) */}
                <div className="col-md-6 col-lg-6 col-xl-3 mb-md-5 mb-xl-10">
                    <div className="card card-flush h-md-100">
                        <div className="card-header pt-5">
                            <div className="card-title d-flex flex-column">
                                <div className="d-flex align-items-center mb-2">
                                    <span className="fs-2hx fw-bold text-gray-900 me-2 lh-1 ls-n2">{graceCount} Klien</span>
                                    <span className="badge badge-light-warning fs-base">Peringatan</span>
                                </div>
                                <span className="text-gray-500 pt-1 fw-semibold fs-6">Masa Tenggang (Grace Period)</span>
                            </div>
                        </div>
                        <div className="card-body d-flex align-items-end pt-0">
                            <div className="d-flex align-items-center flex-column mt-3 w-100">
                                <div className="d-flex justify-content-between w-100 mt-auto mb-2">
                                    <span className="fw-bold fs-6 text-gray-900">Perlu Perpanjangan</span>
                                    <span className="fw-bold fs-6 text-gray-500">{graceCount} Akun</span>
                                </div>
                                <div className="h-8px w-100 bg-light-warning rounded">
                                    <div
                                        className="bg-warning rounded h-8px"
                                        style={{ width: `${graceCount > 0 ? Math.min(100, graceCount * 25) : 0}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table & Server Identity Section */}
            <div className="row g-5 g-xl-10 mb-5 mb-xl-10">
                <div className="col-xl-8">
                    <div className="card card-flush h-xl-100">
                        <div className="card-header pt-7">
                            <h3 className="card-title align-items-start flex-column">
                                <span className="card-label fw-bold text-gray-900">
                                    Transaksi Langganan &amp; Perpanjangan Terkini
                                </span>
                                <span className="text-gray-500 mt-1 fw-semibold fs-6">
                                    Monitoring invoice aktivasi lisensi baru dan perpanjangan siklus klien
                                </span>
                            </h3>
                            <div className="card-toolbar">
                                <Link href="/dns-admin/transactions" className="btn btn-sm btn-light-primary fw-bold">
                                    Lihat Semua Invoice
                                </Link>
                            </div>
                        </div>

                        <div className="card-body pt-5">
                            <div className="table-responsive">
                                <table className="table align-middle table-row-dashed fs-6 gy-5">
                                    <thead>
                                        <tr className="text-start text-gray-400 fw-bold fs-7 text-uppercase gs-0">
                                            <th className="min-w-180px">Klien &amp; Domain</th>
                                            <th className="min-w-160px">Paket / Durasi</th>
                                            <th className="min-w-110px text-end">Nominal</th>
                                            <th className="min-w-120px text-end">Metode Bayar</th>
                                            <th className="min-w-90px text-end">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="fw-semibold text-gray-600">
                                        {recentTransactions.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="text-center py-8 text-muted">
                                                    Belum ada transaksi langganan.
                                                </td>
                                            </tr>
                                        ) : (
                                            recentTransactions.map((tx) => (
                                                <tr key={tx.id}>
                                                    <td>
                                                        <div className="d-flex flex-column">
                                                            <span className="text-gray-900 fw-bold">{tx.client}</span>
                                                            <span className="text-muted fs-7 font-monospace">{tx.domain}</span>
                                                        </div>
                                                    </td>
                                                    <td>{tx.plan}</td>
                                                    <td className="text-end fw-bold text-gray-900">{formatRupiah(tx.amount)}</td>
                                                    <td className="text-end">
                                                        <span className="badge badge-light-primary">{tx.method}</span>
                                                    </td>
                                                    <td className="text-end">
                                                        <span className={`badge ${STATUS_BADGES[tx.status] || 'badge-light-secondary'}`}>
                                                            {tx.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Side: SUBSENGINE CENTRAL Identity */}
                <div className="col-xl-4">
                    <div className="card card-flush h-xl-100">
                        <div className="card-header pt-7">
                            <h3 className="card-title align-items-start flex-column">
                                <span className="card-label fw-bold text-gray-900">Identitas Server</span>
                                <span className="text-gray-500 mt-1 fw-semibold fs-6">SUBSENGINE // BILLING</span>
                            </h3>
                        </div>
                        <div className="card-body pt-5">
                            <div className="d-flex align-items-center mb-7">
                                <div className="symbol symbol-50px me-4">
                                    <span className="symbol-label bg-light-primary text-primary fw-bold fs-3">SE</span>
                                </div>
                                <div className="d-flex flex-column">
                                    <span className="text-gray-900 fs-6 fw-bold">SUBSENGINE CENTRAL</span>
                                    <span className="text-muted fw-bold fs-7">
                                        billing.subsengine.id • Central License &amp; Billing Server
                                    </span>
                                </div>
                            </div>
                            <div className="separator separator-dashed my-4"></div>
                            <div className="mb-4">
                                <span className="fs-7 fw-bold text-gray-800 d-block mb-1">License Verification API:</span>
                                <span className="badge badge-light-success fw-bold">POST /api/v1/license/verify • Active</span>
                            </div>
                            <div className="mb-4">
                                <span className="fs-7 fw-bold text-gray-800 d-block mb-1">Payment Webhook Sync:</span>
                                <span className="badge badge-light-info fw-bold">Connected • Real-time Provisioning</span>
                            </div>
                            <div className="pt-4">
                                <Link href="/dns-admin/settings" className="btn btn-primary w-100 fw-bold">
                                    <i className="ki-outline ki-setting-2 me-2"></i> Pengaturan Sistem
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
