import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ResetPassword({ token = '', email = '' }) {
    const { data, setData, post, processing, errors } = useForm({
        token: token || '',
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/dns-admin/reset-password');
    };

    return (
        <div className="d-flex flex-column flex-root" id="kt_app_root" style={{ minHeight: '100vh', backgroundColor: '#f9f9f9' }}>
            <Head title="Reset Password Admin - SUBSENGINE // BILLING" />

            <div className="d-flex flex-column flex-lg-row flex-column-fluid">
                {/* Left Branding Side */}
                <div className="d-flex flex-lg-row-fluid w-lg-50 bgi-size-cover bgi-position-center order-1 order-lg-1 bg-primary text-white p-10 p-lg-20">
                    <div className="d-flex flex-column flex-center py-7 py-lg-15 px-5 px-md-15 w-100">
                        <a href="#" className="mb-12 text-white text-decoration-none d-flex align-items-center gap-3">
                            <div className="bg-white text-primary fw-bold rounded px-4 py-2 fs-2">SE</div>
                            <span className="fs-1 fw-bold">SUBSENGINE // BILLING</span>
                        </a>

                        <img
                            className="mx-auto w-275px w-md-500px w-xl-600px mb-10 mb-lg-20 rounded"
                            src="/assets/media/misc/auth-screens.png"
                            alt="SubsEngine Platform"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />

                        <h1 className="text-white fs-2qx fw-bolder text-center mb-7">
                            Central License &amp; Subscription Billing.
                        </h1>
                        <div className="text-white fs-base text-center opacity-75 max-w-500px">
                            Platform terpusat untuk mengelola katalog produk, langganan website klien, tagihan otomatis, dan validasi License Key.
                        </div>
                    </div>
                </div>

                {/* Right Reset Password Form Side */}
                <div className="d-flex flex-column flex-lg-row-fluid w-lg-50 p-10 order-2 order-lg-2 bg-body">
                    <div className="d-flex flex-center flex-column flex-lg-row-fluid">
                        <div className="w-100 w-md-400px p-10">
                            <form className="form w-100" onSubmit={handleSubmit} noValidate>
                                <div className="text-center mb-11">
                                    <h1 className="text-gray-900 fw-bolder mb-3 fs-2hx">Reset Password Admin</h1>
                                    <div className="text-gray-500 fw-semibold fs-6">
                                        Buat password baru untuk akun administrator Anda.
                                    </div>
                                </div>

                                {Object.keys(errors).length > 0 && (
                                    <div className="alert alert-danger d-flex align-items-center p-4 mb-5">
                                        <i className="ki-outline ki-cross-circle fs-2 me-3 text-danger"></i>
                                        <div className="d-flex flex-column">
                                            <span className="fw-bold fs-7">Gagal Mereset Password</span>
                                            <span className="fs-8">
                                                {errors.email || errors.token || errors.password || 'Periksa kembali data yang Anda masukkan.'}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <div className="fv-row mb-6">
                                    <label className="form-label fw-bold text-gray-900 fs-6">Email Administrator</label>
                                    <input
                                        type="email"
                                        placeholder="admin@subsengine.id"
                                        name="email"
                                        autoComplete="off"
                                        className={`form-control form-control-solid ${errors.email ? 'is-invalid' : ''}`}
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="fv-row mb-6">
                                    <label className="form-label fw-bold text-gray-900 fs-6">Password Baru</label>
                                    <input
                                        type="password"
                                        placeholder="Minimal 8 karakter"
                                        name="password"
                                        autoComplete="new-password"
                                        className={`form-control form-control-solid ${errors.password ? 'is-invalid' : ''}`}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="fv-row mb-8">
                                    <label className="form-label fw-bold text-gray-900 fs-6">Konfirmasi Password Baru</label>
                                    <input
                                        type="password"
                                        placeholder="Ulangi password baru"
                                        name="password_confirmation"
                                        autoComplete="new-password"
                                        className={`form-control form-control-solid ${errors.password_confirmation ? 'is-invalid' : ''}`}
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="d-grid mb-6">
                                    <button
                                        type="submit"
                                        className="btn btn-primary fw-bold"
                                        disabled={processing}
                                    >
                                        {processing ? (
                                            <span className="indicator-progress d-block">
                                                Menyimpan... <span className="spinner-border spinner-border-sm align-middle ms-2"></span>
                                            </span>
                                        ) : (
                                            <span className="indicator-label fs-5">Simpan Password Baru</span>
                                        )}
                                    </button>
                                </div>

                                <div className="text-center">
                                    <Link href="/dns-admin/login" className="link-primary fw-semibold fs-7">
                                        Kembali ke Sign In Admin
                                    </Link>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
