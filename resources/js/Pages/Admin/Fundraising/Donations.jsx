import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function Donations() {
    const [statusFilter, setStatusFilter] = useState('All');

    const donations = [
        {
            id: 'DON-20260901-01',
            donor: 'Hamba Allah',
            email: 'anonim@opendonasi.id',
            campaign: 'Bantuan Darurat Bencana Banjir Demak',
            amount: 500000,
            method: 'QRIS (Midtrans)',
            status: 'Paid',
            date: '04 Oct 2026 10:20',
        },
        {
            id: 'DON-20260901-02',
            donor: 'Ahmad Fauzi',
            email: 'ahmad.fauzi@gmail.com',
            campaign: 'Beasiswa Santri Penghafal Al-Qur\'an',
            amount: 1500000,
            method: 'Manual Transfer BCA',
            status: 'Pending Verification',
            date: '04 Oct 2026 09:45',
            proof: '/assets/media/stock/600x400/img-1.jpg',
        },
        {
            id: 'DON-20260901-03',
            donor: 'Siti Rahmawati',
            email: 'siti.rahma@yahoo.com',
            campaign: 'Renovasi Masjid Baitul Jannah',
            amount: 200000,
            method: 'Tripay Virtual Account',
            status: 'Paid',
            date: '04 Oct 2026 08:30',
        },
        {
            id: 'DON-20260901-04',
            donor: 'PT Sinergi Berkah',
            email: 'csr@sinergiberkah.co.id',
            campaign: 'Beasiswa Santri Penghafal Al-Qur\'an',
            amount: 10000000,
            method: 'Manual Transfer Mandiri',
            status: 'Paid',
            date: '03 Oct 2026 16:15',
        },
    ];

    const filtered = donations.filter((item) => statusFilter === 'All' || item.status === statusFilter);

    return (
        <AdminLayout
            title="Kelola Transaksi Donasi"
            breadcrumbs={[{ label: 'Fundraising', link: '#' }, { label: 'Donations' }]}
        >
            <Head title="Donations - OpenDonasi Admin" />

            <div className="card shadow-sm border-0">
                <div className="card-header pt-5 align-items-center">
                    <h3 className="card-title fw-bold text-gray-900 fs-5">
                        Daftar Transaksi Donasi
                    </h3>
                    <div className="card-toolbar d-flex gap-2">
                        <select
                            className="form-select form-select-solid form-select-sm w-180px"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">Semua Status</option>
                            <option value="Paid">Terbayar (Paid)</option>
                            <option value="Pending Verification">Perlu Verifikasi</option>
                        </select>
                    </div>
                </div>

                <div className="card-body pt-3">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-7 gy-4">
                            <thead>
                                <tr className="text-start text-gray-400 fw-bold fs-8 text-uppercase">
                                    <th>Kode Transaksi</th>
                                    <th>Nama Donatur</th>
                                    <th>Campaign</th>
                                    <th>Nominal</th>
                                    <th>Metode Pembayaran</th>
                                    <th>Status</th>
                                    <th className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-600">
                                {filtered.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <span className="fw-bold text-gray-900">{item.id}</span>
                                            <span className="fs-9 text-muted d-block">{item.date}</span>
                                        </td>
                                        <td>
                                            <div className="d-flex flex-column">
                                                <span className="text-gray-900 fw-bold">{item.donor}</span>
                                                <span className="fs-8 text-muted">{item.email}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="text-gray-800">{item.campaign}</span>
                                        </td>
                                        <td className="fw-bold text-gray-900">
                                            Rp {item.amount.toLocaleString('id-ID')}
                                        </td>
                                        <td>
                                            <span className="badge badge-light-primary">{item.method}</span>
                                        </td>
                                        <td>
                                            {item.status === 'Paid' ? (
                                                <span className="badge badge-light-success fw-bold">Terbayar</span>
                                            ) : (
                                                <span className="badge badge-light-warning fw-bold">Perlu Verifikasi</span>
                                            )}
                                        </td>
                                        <td className="text-end">
                                            {item.status === 'Pending Verification' ? (
                                                <button
                                                    onClick={() => alert(`Verifikasi Bukti Transfer untuk ${item.id}`)}
                                                    className="btn btn-sm btn-success fw-bold"
                                                >
                                                    <i className="ki-outline ki-check fs-6 me-1"></i> Verifikasi
                                                </button>
                                            ) : (
                                                <button className="btn btn-sm btn-icon btn-light">
                                                    <i className="ki-outline ki-eye fs-5"></i>
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
