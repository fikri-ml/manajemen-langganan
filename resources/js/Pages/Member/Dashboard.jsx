import React from 'react';
import { Head } from '@inertiajs/react';

export default function MemberDashboard() {
    return (
        <div className="container py-10">
            <Head title="Member Dashboard - OpenDonasi" />
            <div className="card shadow-sm border-0 rounded-4 p-8">
                <h2 className="fw-bold text-gray-900 mb-2">Area Dashboard Donatur / Member</h2>
                <p className="text-muted fs-6 mb-0">
                    Selamat datang di portal member OpenDonasi. Modul dan fitur khusus donatur/member akan dikembangkan di sini.
                </p>
            </div>
        </div>
    );
}
