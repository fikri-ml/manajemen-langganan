import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function Donors() {
    const donors = [
        {
            id: 1,
            name: 'Ahmad Fauzi',
            email: 'ahmad.fauzi@gmail.com',
            whatsapp: '+6281234567890',
            segment: 'Regular Donor',
            totalDonation: 15500000,
            donationCount: 12,
            lastDonation: '04 Oct 2026',
        },
        {
            id: 2,
            name: 'Siti Rahmawati',
            email: 'siti.rahma@yahoo.com',
            whatsapp: '+6281987654321',
            segment: 'New Donor',
            totalDonation: 200000,
            donationCount: 1,
            lastDonation: '04 Oct 2026',
        },
        {
            id: 3,
            name: 'PT Sinergi Berkah',
            email: 'csr@sinergiberkah.co.id',
            whatsapp: '+6282111223344',
            segment: 'Major Donor',
            totalDonation: 100000000,
            donationCount: 5,
            lastDonation: '03 Oct 2026',
        },
        {
            id: 4,
            name: 'Budi Santoso',
            email: 'budi.santoso@gmail.com',
            whatsapp: '+6285678901234',
            segment: 'Inactive Donor',
            totalDonation: 500000,
            donationCount: 2,
            lastDonation: '12 Jan 2026',
        },
    ];

    return (
        <AdminLayout
            title="CRM & Database Donatur"
            breadcrumbs={[{ label: 'CRM', link: '#' }, { label: 'Donors' }]}
        >
            <Head title="CRM Donors - OpenDonasi Admin" />

            <div className="card shadow-sm border-0">
                <div className="card-header pt-5 align-items-center">
                    <h3 className="card-title fw-bold text-gray-900 fs-5">
                        Daftar Donatur Terdaftar
                    </h3>
                    <div className="card-toolbar">
                        <button className="btn btn-sm btn-primary fw-bold" onClick={() => alert('Tambah Donatur')}>
                            <i className="ki-outline ki-plus fs-6 me-1"></i> Tambah Donatur
                        </button>
                    </div>
                </div>

                <div className="card-body pt-3">
                    <div className="table-responsive">
                        <table className="table align-middle table-row-dashed fs-7 gy-4">
                            <thead>
                                <tr className="text-start text-gray-400 fw-bold fs-8 text-uppercase">
                                    <th>Nama Donatur</th>
                                    <th>Kontak</th>
                                    <th>Segmentasi</th>
                                    <th>Total Donasi</th>
                                    <th>Frekuensi</th>
                                    <th>Donasi Terakhir</th>
                                    <th className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fw-semibold text-gray-600">
                                {donors.map((item) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div className="d-flex align-items-center">
                                                <div className="symbol symbol-35px symbol-circle bg-light-primary text-primary fw-bold me-3 d-flex align-items-center justify-content-center">
                                                    {item.name.charAt(0)}
                                                </div>
                                                <div className="d-flex flex-column">
                                                    <span className="text-gray-900 fw-bold fs-6">{item.name}</span>
                                                    <span className="fs-8 text-muted">{item.email}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="text-gray-800">{item.whatsapp}</span>
                                        </td>
                                        <td>
                                            {item.segment === 'Major Donor' && <span className="badge badge-light-success fw-bold">Major Donor</span>}
                                            {item.segment === 'Regular Donor' && <span className="badge badge-light-primary fw-bold">Regular Donor</span>}
                                            {item.segment === 'New Donor' && <span className="badge badge-light-info fw-bold">New Donor</span>}
                                            {item.segment === 'Inactive Donor' && <span className="badge badge-light-secondary text-gray-600 fw-bold">Inactive</span>}
                                        </td>
                                        <td className="fw-bold text-gray-900">
                                            Rp {item.totalDonation.toLocaleString('id-ID')}
                                        </td>
                                        <td className="fw-bold text-gray-800">
                                            {item.donationCount} kali
                                        </td>
                                        <td>{item.lastDonation}</td>
                                        <td className="text-end">
                                            <button className="btn btn-sm btn-icon btn-light btn-active-color-primary me-2">
                                                <i className="ki-outline ki-whatsapp fs-5 text-success"></i>
                                            </button>
                                            <button className="btn btn-sm btn-icon btn-light">
                                                <i className="ki-outline ki-user fs-5"></i>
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
