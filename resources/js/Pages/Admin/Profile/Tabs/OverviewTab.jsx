import React from 'react';

export default function OverviewTab({ profile, onTabChange }) {
    return (
        <div className="card mb-5 mb-xl-10" id="kt_profile_details_view">
            {/* Card Header */}
            <div className="card-header cursor-pointer">
                <div className="card-title m-0">
                    <h3 className="fw-bold m-0 text-gray-900">
                        <i className="ki-outline ki-user fs-3 text-primary me-2"></i>
                        Detail Profil Akun
                    </h3>
                </div>
                <button
                    type="button"
                    className="btn btn-sm btn-primary align-self-center"
                    onClick={() => onTabChange('settings')}
                >
                    <i className="ki-outline ki-pencil fs-6 me-1"></i>
                    Edit Profil
                </button>
            </div>

            {/* Card Body */}
            <div className="card-body p-9">
                {/* Full Name */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Nama Lengkap</label>
                    <div className="col-lg-8">
                        <span className="fw-bold fs-6 text-gray-900">{profile.name}</span>
                    </div>
                </div>

                {/* Email */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Alamat Email</label>
                    <div className="col-lg-8 d-flex align-items-center">
                        <span className="fw-semibold fs-6 text-gray-800 me-2">{profile.email}</span>
                        <span className="badge badge-light-success fs-8 fw-bold">Terverifikasi</span>
                    </div>
                </div>

                {/* Phone */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Nomor Telepon / WhatsApp</label>
                    <div className="col-lg-8">
                        <span className="fw-semibold fs-6 text-gray-800">
                            {profile.phone || <span className="text-muted fst-italic">Belum diatur</span>}
                        </span>
                    </div>
                </div>

                {/* Role */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Role & Otorisasi</label>
                    <div className="col-lg-8">
                        <span className={`badge ${profile.is_superadmin ? 'badge-light-danger' : 'badge-light-primary'} fs-7 fw-bold me-2`}>
                            {profile.is_superadmin ? 'Super Admin' : (profile.role || 'Administrator')}
                        </span>
                        {profile.roles && profile.roles.length > 0 && (
                            <span className="text-muted fs-7">
                                ({profile.roles.join(', ')})
                            </span>
                        )}
                    </div>
                </div>

                {/* Status */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Status Akun</label>
                    <div className="col-lg-8">
                        <span className="badge badge-light-success fw-bold fs-7">
                            <i className="ki-outline ki-check-circle fs-8 text-success me-1"></i>
                            {profile.status || 'Active'}
                        </span>
                    </div>
                </div>

                {/* Registered Date */}
                <div className="row mb-7">
                    <label className="col-lg-4 fw-semibold text-muted">Tanggal Terdaftar</label>
                    <div className="col-lg-8">
                        <span className="fw-semibold fs-6 text-gray-800">{profile.created_at || '-'}</span>
                    </div>
                </div>

                {/* Last Login */}
                <div className="row mb-3">
                    <label className="col-lg-4 fw-semibold text-muted">Terakhir Login</label>
                    <div className="col-lg-8">
                        <span className="fw-semibold fs-6 text-gray-800">
                            {profile.last_login_at || <span className="badge badge-light-info fs-8">Baru saja</span>}
                        </span>
                    </div>
                </div>
            </div>

            {/* Card Footer notice */}
            <div className="card-footer bg-light-primary border-0 rounded-bottom py-5 px-9">
                <div className="d-flex align-items-center">
                    <i className="ki-outline ki-shield-tick fs-2x text-primary me-4"></i>
                    <div className="d-flex flex-column">
                        <span className="fw-bold text-gray-900 fs-6">Keamanan Akun Administrator</span>
                        <span className="text-muted fs-7">
                            Untuk menjaga integritas dan keamanan sistem donasi, pastikan selalu menggunakan kata sandi yang kuat dan tidak membagikan kredensial login kepada pihak lain.
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
