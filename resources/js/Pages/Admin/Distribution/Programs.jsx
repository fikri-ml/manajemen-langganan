import React from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function Programs() {
    const programs = [
        {
            id: 1,
            title: 'Penyaluran Sembako Darurat Bencana Banjir Demak',
            location: 'Kec. Karanganyar, Kab. Demak',
            beneficiaries: 450,
            allocatedBudget: 50000000,
            realizedAmount: 38500000,
            date: '02 Oct 2026',
            status: 'In Progress',
        },
        {
            id: 2,
            title: 'Penyaluran Beasiswa Bulanan Santri Tahfizh',
            location: 'Pesantren Al-Ikhlas, Semarang',
            beneficiaries: 85,
            allocatedBudget: 25000000,
            realizedAmount: 25000000,
            date: '28 Sep 2026',
            status: 'Completed',
        },
    ];

    return (
        <AdminLayout
            title="Penyaluran & Penerima Manfaat"
            breadcrumbs={[{ label: 'Distribution', link: '#' }, { label: 'Programs' }]}
        >
            <Head title="Penyaluran - OpenDonasi Admin" />

            <div className="card shadow-sm border-0">
                <div className="card-header pt-5 align-items-center">
                    <h3 className="card-title fw-bold text-gray-900 fs-5">
                        Program Penyaluran & Impact Report
                    </h3>
                    <div className="card-toolbar">
                        <button className="btn btn-sm btn-primary fw-bold" onClick={() => alert('Buat Program Penyaluran')}>
                            <i className="ki-outline ki-plus fs-6 me-1"></i> Buat Program Penyaluran
                        </button>
                    </div>
                </div>

                <div className="card-body pt-3">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-7 gy-4">
                            <thead>
                                <tr className="text-start text-gray-400 fw-bold fs-8 text-uppercase">
                                    <th>Program Penyaluran</th>
                                    <th>Lokasi</th>
                                    <th>Penerima Manfaat</th>
                                    <th>Anggaran Allocated</th>
                                    <th>Realisasi Dana</th>
                                    <th>Status</th>
                                    <th className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-600">
                                {programs.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <span className="text-gray-900 fw-bold fs-6">{item.title}</span>
                                            <span className="fs-9 text-muted d-block">Tanggal: {item.date}</span>
                                        </td>
                                        <td><span className="text-gray-800">{item.location}</span></td>
                                        <td className="fw-bold text-gray-900">{item.beneficiaries} Jiwa</td>
                                        <td className="fw-bold text-gray-800">Rp {item.allocatedBudget.toLocaleString('id-ID')}</td>
                                        <td className="fw-bold text-success">Rp {item.realizedAmount.toLocaleString('id-ID')}</td>
                                        <td>
                                            {item.status === 'Completed' ? (
                                                <span className="badge badge-light-success fw-bold">Selesai</span>
                                            ) : (
                                                <span className="badge badge-light-warning fw-bold">Berjalan</span>
                                            )}
                                        </td>
                                        <td className="text-end">
                                            <button className="btn btn-sm btn-icon btn-light me-2">
                                                <i className="ki-outline ki-document fs-5"></i>
                                            </button>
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
