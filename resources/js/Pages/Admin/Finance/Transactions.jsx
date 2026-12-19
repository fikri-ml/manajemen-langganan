import React from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function Transactions() {
    const accounts = [
        { name: 'Kas Utama (Cash)', type: 'Kas', balance: 15450000 },
        { name: 'Bank BCA Yayasan', type: 'Bank', balance: 112500000 },
        { name: 'Bank Mandiri CSR', type: 'Bank', balance: 42000000 },
        { name: 'QRIS & Gateway Balance', type: 'Gateway', balance: 4500000 },
    ];

    const ledger = [
        { id: 'TRX-101', type: 'Pemasukan', source: 'Donasi Campaign Bantuan Banjir', account: 'Bank BCA', amount: 5000000, date: '04 Oct 2026' },
        { id: 'TRX-102', type: 'Pengeluaran', source: 'Penyaluran Tahap I Paket Sembako', account: 'Kas Utama', amount: 2500000, date: '03 Oct 2026' },
        { id: 'TRX-103', type: 'Pemasukan', source: 'Donasi Major Donor PT Sinergi Berkah', account: 'Bank Mandiri', amount: 10000000, date: '03 Oct 2026' },
    ];

    return (
        <AdminLayout
            title="Keuangan & Ledger Kas"
            breadcrumbs={[{ label: 'Finance', link: '#' }, { label: 'Transactions' }]}
        >
            <Head title="Keuangan - OpenDonasi Admin" />

            {/* Financial Account Cards */}
            <div className="row g-4 mb-6">
                {accounts.map((acc, idx) => (
                    <div className="col-12 col-sm-6 col-xl-3" key={idx}>
                        <div className="card shadow-sm border-0">
                            <div className="card-body p-4">
                                <span className="fs-8 fw-bold text-muted text-uppercase">{acc.type}</span>
                                <h4 className="fs-6 fw-bold text-gray-900 mt-1 mb-2">{acc.name}</h4>
                                <span className="fs-3 fw-bold text-success">Rp {acc.balance.toLocaleString('id-ID')}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Ledger Transactions Table */}
            <div className="card shadow-sm border-0">
                <div className="card-header pt-5 align-items-center">
                    <h3 className="card-title fw-bold text-gray-900 fs-5">
                        Jurnal Transaksi Keuangan
                    </h3>
                    <div className="card-toolbar gap-2">
                        <button className="btn btn-sm btn-light-success fw-bold" onClick={() => alert('Tambah Pemasukan')}>
                            <i className="ki-outline ki-plus fs-6 me-1"></i> Catat Pemasukan
                        </button>
                        <button className="btn btn-sm btn-light-danger fw-bold" onClick={() => alert('Catat Pengeluaran')}>
                            <i className="ki-outline ki-minus fs-6 me-1"></i> Catat Pengeluaran
                        </button>
                    </div>
                </div>

                <div className="card-body pt-3">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-7 gy-4">
                            <thead>
                                <tr className="text-start text-gray-400 fw-bold fs-8 text-uppercase">
                                    <th>Kode Jurnal</th>
                                    <th>Jenis Transaksi</th>
                                    <th>Keterangan / Sumber</th>
                                    <th>Akun Kas/Bank</th>
                                    <th className="text-end">Nominal</th>
                                    <th>Tanggal</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-600">
                                {ledger.map((item) => (
                                    <tr key={item.id}>
                                        <td className="fw-bold text-gray-900">{item.id}</td>
                                        <td>
                                            {item.type === 'Pemasukan' ? (
                                                <span className="badge badge-light-success fw-bold">Pemasukan</span>
                                            ) : (
                                                <span className="badge badge-light-danger fw-bold">Pengeluaran</span>
                                            )}
                                        </td>
                                        <td className="fw-bold text-gray-800">{item.source}</td>
                                        <td><span className="badge badge-light-primary">{item.account}</span></td>
                                        <td className={`text-end fw-bold ${item.type === 'Pemasukan' ? 'text-success' : 'text-danger'}`}>
                                            {item.type === 'Pemasukan' ? '+' : '-'} Rp {item.amount.toLocaleString('id-ID')}
                                        </td>
                                        <td>{item.date}</td>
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
