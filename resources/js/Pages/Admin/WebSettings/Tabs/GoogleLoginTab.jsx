import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function GoogleLoginTab({
    googleSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);
    const [showSecret, setShowSecret] = useState(false);

    const defaultRedirectUrl = typeof window !== 'undefined'
        ? `${window.location.origin}/auth/google/callback`
        : 'https://opendonasi.id/auth/google/callback';

    const googleForm = useForm({
        google_active: Boolean(googleSettings.google_active),
        google_client_id: googleSettings.google_client_id || '',
        google_client_secret: '',
        google_redirect_url: googleSettings.google_redirect_url || defaultRedirectUrl,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        googleForm.put('/dns-admin/web-settings/google', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                googleForm.setData('google_client_secret', '');
                window.toastr?.success('Pengaturan Google OAuth berhasil disimpan.');
            },
        });
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-30px bg-danger rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-google text-white fs-4"></i>
                        </div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                            Login Google OAuth Settings
                        </h3>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-danger btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Google Login</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-8">
                        {/* Left Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Status Login Google</div>
                                <div className="fw-medium fs-6">
                                    {googleSettings.google_active ? (
                                        <span className="badge badge-light-success fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-success h-6px w-6px"></span>
                                            Aktif
                                        </span>
                                    ) : (
                                        <span className="badge badge-light-danger fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                            <span className="bullet bullet-dot bg-danger h-6px w-6px"></span>
                                            Tidak Aktif
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Google Client ID</div>
                                <div className="text-gray-900 fw-medium fs-6 font-monospace text-break">
                                    {googleSettings.google_client_id || '-'}
                                </div>
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Google Client Secret</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {googleSettings.has_saved_secret ? (
                                        <span className="badge badge-light-success fw-semibold">
                                            <i className="ki-outline ki-shield-tick text-success fs-7 me-1"></i>
                                            Tersimpan Terenkripsi
                                        </span>
                                    ) : (
                                        <span className="text-muted fs-7">Belum Dikonfigurasi</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Authorized Redirect URI</div>
                                <div className="text-primary fw-medium fs-6 text-break font-monospace">
                                    {googleSettings.google_redirect_url || defaultRedirectUrl}
                                </div>
                                <span className="text-muted fs-8 mt-1 d-block">
                                    Salin URI ini ke menu <em>Authorized redirect URIs</em> di Google Cloud Console Credentials.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>Kredensial OAuth Google disimpan dengan enkripsi aman di database sistem.</span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Google Login */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <h4 className="modal-title fw-bold text-gray-900 fs-5 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-google text-danger fs-3"></i>
                                    Edit Google Login OAuth
                                </h4>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* Status Switch */}
                                    <div className="d-flex align-items-center justify-content-between p-4 rounded bg-light mb-5 border border-dashed">
                                        <div className="d-flex flex-column">
                                            <span className="fw-bolder fs-6 text-gray-900">Aktifkan Login dengan Google</span>
                                            <span className="text-muted fs-7">
                                                Izinkan pengguna masuk ke aplikasi menggunakan akun Google
                                            </span>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px"
                                                type="checkbox"
                                                id="google_active_toggle"
                                                checked={Boolean(googleForm.data.google_active)}
                                                onChange={(e) => googleForm.setData('google_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* Client ID */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Google Client ID</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            placeholder="Contoh: 1234567890-abcdef.apps.googleusercontent.com"
                                            value={googleForm.data.google_client_id}
                                            onChange={(e) => googleForm.setData('google_client_id', e.target.value)}
                                        />
                                    </div>

                                    {/* Client Secret */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">
                                            Google Client Secret {googleSettings.has_saved_secret && '(Biarkan kosong jika tidak diubah)'}
                                        </label>
                                        <div className="input-group input-group-solid">
                                            <input
                                                type={showSecret ? 'text' : 'password'}
                                                className="form-control form-control-solid fs-7"
                                                placeholder={googleSettings.has_saved_secret ? '••••••••••••••••••••' : 'Masukkan Client Secret dari Google Console'}
                                                value={googleForm.data.google_client_secret}
                                                onChange={(e) => googleForm.setData('google_client_secret', e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-secondary px-3"
                                                onClick={() => setShowSecret(!showSecret)}
                                            >
                                                <i className={`ki-outline ${showSecret ? 'ki-eye-slash' : 'ki-eye'} fs-5`}></i>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Redirect URI */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Authorized Redirect URI</label>
                                        <input
                                            type="url"
                                            className="form-control form-control-solid fs-7 font-monospace"
                                            value={googleForm.data.google_redirect_url}
                                            onChange={(e) => googleForm.setData('google_redirect_url', e.target.value)}
                                            required
                                        />
                                        <span className="text-muted fs-8 mt-1 d-block">
                                            Pastikan URL ini sama persis dengan yang Anda daftarkan di Google Cloud Console.
                                        </span>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={googleForm.processing}>
                                        {googleForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
