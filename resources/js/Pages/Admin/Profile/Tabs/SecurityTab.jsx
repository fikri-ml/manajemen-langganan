import React, { useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';

export default function SecurityTab() {
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const { errors: pageErrors = {}, flash = {} } = usePage().props;

    const { data, setData, put, processing, errors, reset, clearErrors } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    // Merge errors from page props and current form instance
    const mergedErrors = { ...pageErrors, ...errors };
    const hasErrors = Object.keys(mergedErrors).length > 0;

    const isConfirmPasswordInvalid = Boolean(
        mergedErrors.password_confirmation ||
        (mergedErrors.password && mergedErrors.password.toLowerCase().includes('konfirmasi'))
    );

    const handleSubmit = (e) => {
        e.preventDefault();

        // Client-side validation checks
        if (!data.current_password) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Password saat ini wajib diisi.');
            }
            return;
        }

        if (!data.password) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Password baru wajib diisi.');
            }
            return;
        }

        if (data.password.length < 8) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Password baru minimal harus 8 karakter.');
            }
            return;
        }

        if (data.password !== data.password_confirmation) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Konfirmasi password baru tidak cocok.');
            }
            return;
        }

        put('/dns-admin/profile/password', {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                reset();
                clearErrors();
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.success('Password berhasil diperbarui!');
                }
            },
            onError: (errs) => {
                if (typeof window !== 'undefined' && window.toastr) {
                    if (errs && typeof errs === 'object') {
                        const firstMsg = Object.values(errs)[0];
                        if (firstMsg) {
                            window.toastr.error(firstMsg);
                            return;
                        }
                    }
                    window.toastr.error('Gagal memperbarui password. Silakan periksa kembali input Anda.');
                }
            },
        });
    };

    const handleReset = () => {
        reset();
        clearErrors();
    };

    return (
        <div className="card mb-5 mb-xl-10">
            {/* Card Header */}
            <div className="card-header border-0 cursor-pointer">
                <div className="card-title m-0">
                    <h3 className="fw-bold m-0 text-gray-900">
                        <i className="ki-outline ki-key fs-3 text-primary me-2"></i>
                        Ganti Kata Sandi (Password)
                    </h3>
                </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="form" noValidate>
                <div className="card-body border-top p-9">
                    {/* Notice */}
                    <div className="notice d-flex bg-light-warning rounded border-warning border border-dashed p-6 mb-8">
                        <i className="ki-outline ki-information fs-2tx text-warning me-4"></i>
                        <div className="d-flex flex-stack flex-grow-1">
                            <div className="fw-semibold">
                                <h4 className="text-gray-900 fw-bold">Tips Keamanan Password</h4>
                                <div className="fs-7 text-gray-700">
                                    Gunakan kombinasi minimal 8 karakter yang terdiri dari huruf besar, huruf kecil, angka, dan karakter khusus/simbol untuk memastikan keamanan akun Anda.
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* General Error Alert Banner */}
                    {(hasErrors || flash?.error) && (
                        <div className="alert alert-danger d-flex align-items-start p-5 mb-8 rounded-3">
                            <i className="ki-outline ki-cross-circle fs-2hx text-danger me-4 mt-1"></i>
                            <div className="d-flex flex-column">
                                <h5 className="mb-1 text-danger fw-bold">Gagal Memperbarui Password</h5>
                                <div className="fs-7 text-gray-800">
                                    {flash?.error && <div className="fw-semibold mb-1">{flash.error}</div>}
                                    {hasErrors && (
                                        <ul className="mb-0 ps-4">
                                            {Object.entries(mergedErrors).map(([key, msg]) => (
                                                <li key={key}>{msg}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Current Password */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label required fw-semibold fs-6">
                            Password Saat Ini
                        </label>
                        <div className="col-lg-8 fv-row">
                            <div className="position-relative">
                                <input
                                    type={showCurrent ? 'text' : 'password'}
                                    name="current_password"
                                    className={`form-control form-control-lg form-control-solid pe-12 ${mergedErrors.current_password ? 'is-invalid border-danger' : ''}`}
                                    placeholder="Masukkan password saat ini"
                                    value={data.current_password}
                                    onChange={(e) => {
                                        setData('current_password', e.target.value);
                                        if (mergedErrors.current_password) clearErrors('current_password');
                                    }}
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    className="btn btn-sm btn-icon position-absolute translate-middle-y top-50 end-0 me-3"
                                    onClick={() => setShowCurrent(!showCurrent)}
                                    tabIndex={-1}
                                >
                                    <i className={`ki-outline ${showCurrent ? 'ki-eye-slash' : 'ki-eye'} fs-3 text-gray-500`}></i>
                                </button>
                            </div>
                            {mergedErrors.current_password && (
                                <div className="invalid-feedback d-block fs-7 mt-1 fw-semibold">
                                    {mergedErrors.current_password}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* New Password */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label required fw-semibold fs-6">
                            Password Baru
                        </label>
                        <div className="col-lg-8 fv-row">
                            <div className="position-relative">
                                <input
                                    type={showNew ? 'text' : 'password'}
                                    name="password"
                                    className={`form-control form-control-lg form-control-solid pe-12 ${mergedErrors.password ? 'is-invalid border-danger' : ''}`}
                                    placeholder="Minimal 8 karakter"
                                    value={data.password}
                                    onChange={(e) => {
                                        setData('password', e.target.value);
                                        if (mergedErrors.password) clearErrors('password');
                                    }}
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    className="btn btn-sm btn-icon position-absolute translate-middle-y top-50 end-0 me-3"
                                    onClick={() => setShowNew(!showNew)}
                                    tabIndex={-1}
                                >
                                    <i className={`ki-outline ${showNew ? 'ki-eye-slash' : 'ki-eye'} fs-3 text-gray-500`}></i>
                                </button>
                            </div>
                            {mergedErrors.password && (
                                <div className="invalid-feedback d-block fs-7 mt-1 fw-semibold">
                                    {mergedErrors.password}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Confirm New Password */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label required fw-semibold fs-6">
                            Konfirmasi Password Baru
                        </label>
                        <div className="col-lg-8 fv-row">
                            <div className="position-relative">
                                <input
                                    type={showConfirm ? 'text' : 'password'}
                                    name="password_confirmation"
                                    className={`form-control form-control-lg form-control-solid pe-12 ${isConfirmPasswordInvalid ? 'is-invalid border-danger' : ''}`}
                                    placeholder="Ulangi password baru"
                                    value={data.password_confirmation}
                                    onChange={(e) => {
                                        setData('password_confirmation', e.target.value);
                                        if (mergedErrors.password_confirmation) clearErrors('password_confirmation');
                                    }}
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    className="btn btn-sm btn-icon position-absolute translate-middle-y top-50 end-0 me-3"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    tabIndex={-1}
                                >
                                    <i className={`ki-outline ${showConfirm ? 'ki-eye-slash' : 'ki-eye'} fs-3 text-gray-500`}></i>
                                </button>
                            </div>
                            {mergedErrors.password_confirmation && (
                                <div className="invalid-feedback d-block fs-7 mt-1 fw-semibold">
                                    {mergedErrors.password_confirmation}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Card Footer */}
                <div className="card-footer d-flex justify-content-end py-6 px-9 gap-3">
                    <button
                        type="button"
                        className="btn btn-light btn-active-light-primary"
                        onClick={handleReset}
                        disabled={processing}
                    >
                        Reset Form
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                Memperbarui...
                            </>
                        ) : (
                            <>
                                <i className="ki-outline ki-shield-tick fs-6 me-1"></i>
                                Perbarui Password
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
