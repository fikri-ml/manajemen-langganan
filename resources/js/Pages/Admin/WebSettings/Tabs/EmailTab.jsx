import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function EmailTab({
    emailSettings = {},
    emailPresets = [],
    canEdit = false,
    currentAppName = 'SUBSENGINE // BILLING',
    auth = {},
}) {
    const [showModal, setShowModal] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [selectedPreset, setSelectedPreset] = useState(null);

    // Test email states
    const defaultTestRecipient =
        auth?.user?.email && !auth.user.email.includes('opendonasi.id')
            ? auth.user.email
            : 'admin@subsengine.id';
    const [emailTestRecipient, setEmailTestRecipient] = useState(defaultTestRecipient);
    const [isEmailTesting, setIsEmailTesting] = useState(false);
    const [emailTestResult, setEmailTestResult] = useState(null);

    const emailForm = useForm({
        mail_active: Boolean(emailSettings.mail_active),
        mail_mailer: emailSettings.mail_mailer || 'smtp',
        mail_host: emailSettings.mail_host || '',
        mail_port: emailSettings.mail_port || 587,
        mail_username: emailSettings.mail_username || '',
        mail_password: '',
        mail_encryption: emailSettings.mail_encryption || 'tls',
        mail_from_address: emailSettings.mail_from_address || '',
        mail_from_name: emailSettings.mail_from_name || currentAppName,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        emailForm.put('/dns-admin/web-settings/email', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                emailForm.setData('mail_password', '');
            },
        });
    };

    const applyPreset = (preset) => {
        setSelectedPreset(preset.id);
        emailForm.setData((prev) => ({
            ...prev,
            mail_mailer: preset.mailer,
            mail_host: preset.host,
            mail_port: preset.port,
            mail_encryption: preset.encryption,
            mail_active: true,
        }));
        window.toastr?.info(`Preset ${preset.name} dipilih. Port ${preset.port} & Host ${preset.host} diaplikasikan.`);
    };

    const handleTestEmail = async (e) => {
        e.preventDefault();
        if (!emailTestRecipient) {
            alert('Masukkan alamat email penerima.');
            return;
        }

        setIsEmailTesting(true);
        setEmailTestResult(null);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const res = await fetch('/dns-admin/web-settings/email/test-send', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken || '',
                },
                body: JSON.stringify({ recipient_email: emailTestRecipient }),
            });
            const result = await res.json();
            setEmailTestResult(result);
            if (res.ok && result.status === 'success') {
                window.toastr?.success(result.message || 'Email uji coba berhasil dikirim!');
            } else {
                window.toastr?.error(result.message || 'Gagal mengirim email.');
            }
        } catch (err) {
            setEmailTestResult({ status: 'error', message: err.message });
        } finally {
            setIsEmailTesting(false);
        }
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Card Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-30px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-sms text-white fs-4"></i>
                        </div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                            Email Configuration Settings
                        </h3>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Email Settings</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                {/* 2-Column Key Value View */}
                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-8">
                        {/* Left Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Mailer</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_mailer || 'smtp'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Host</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_host || '-'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Port</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_port || 587}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail From Address</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_from_address || '-'}
                                </div>
                            </div>

                            <div>
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Email Active</div>
                                <div className="fw-medium fs-6">
                                    {emailSettings.mail_active ? (
                                        <span className="text-success fw-bold">Active</span>
                                    ) : (
                                        <span className="text-muted">Inactive (Fallback .env)</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div className="col-12 col-md-6">
                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Username</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_username || '-'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Password</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.has_saved_password ? '••••••••••••' : '-'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail Encryption</div>
                                <div className="text-gray-900 fw-medium fs-6 text-uppercase">
                                    {emailSettings.mail_encryption || 'tls'}
                                </div>
                            </div>

                            <div className="mb-6">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1">Mail From Name</div>
                                <div className="text-gray-900 fw-medium fs-6">
                                    {emailSettings.mail_from_name || currentAppName}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Test Email Section */}
                    <div className="border border-dashed p-4 rounded-3 bg-light mt-6">
                        <div className="fw-bolder fs-7 text-gray-900 mb-2 d-flex align-items-center gap-2">
                            <i className="ki-outline ki-send text-primary fs-5"></i>
                            Uji Coba Kirim Email (Live Test):
                        </div>
                        <div className="input-group input-group-solid">
                            <input
                                type="email"
                                className="form-control form-control-solid fs-7 bg-white"
                                placeholder="Masukkan email penerima tes"
                                value={emailTestRecipient}
                                onChange={(e) => setEmailTestRecipient(e.target.value)}
                            />
                            <button
                                type="button"
                                className="btn btn-sm btn-primary fw-bold px-4"
                                disabled={isEmailTesting || !emailTestRecipient}
                                onClick={handleTestEmail}
                            >
                                {isEmailTesting ? 'Mengirim...' : 'Kirim Uji Coba'}
                            </button>
                        </div>
                        {emailTestResult && (
                            <div className={`mt-2 fs-8 fw-semibold ${emailTestResult.status === 'success' ? 'text-success' : 'text-danger'}`}>
                                {emailTestResult.message}
                            </div>
                        )}
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>Configure your email settings for sending system emails</span>
                    </div>
                </div>
            </div>

            {/* Modal Edit Email Settings */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-sms text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Email Configuration Settings
                                        </h4>
                                        <span className="text-muted fs-8">Atur server SMTP dan parameter pengiriman email</span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5 max-h-550px overflow-auto">
                                    {/* Presets */}
                                    <div className="mb-6">
                                        <div className="d-flex align-items-center justify-content-between mb-3">
                                            <label className="fw-bolder text-gray-900 fs-7 d-flex align-items-center gap-2 mb-0">
                                                <i className="ki-outline ki-flash text-warning fs-5"></i>
                                                Pilih Preset Cepat SMTP
                                            </label>
                                            <span className="badge badge-light-primary fs-9 px-2 py-1">1-Klik Otomatis</span>
                                        </div>

                                        <div className="row g-3">
                                            {emailPresets.map((preset) => {
                                                const isSelected = selectedPreset === preset.id || (
                                                    emailForm.data.mail_host === preset.host &&
                                                    Number(emailForm.data.mail_port) === Number(preset.port) &&
                                                    emailForm.data.mail_encryption === preset.encryption
                                                );

                                                return (
                                                    <div key={preset.id} className="col-12 col-sm-6 col-md-4">
                                                        <div
                                                            onClick={() => applyPreset(preset)}
                                                            className={`card border cursor-pointer h-100 p-3 transition-all position-relative ${
                                                                isSelected
                                                                    ? 'border-primary bg-light-primary shadow-sm ring-2 ring-primary'
                                                                    : 'border-gray-200 hover-elevate-up bg-white'
                                                            }`}
                                                            style={{
                                                                borderRadius: '10px',
                                                                transition: 'all 0.2s ease',
                                                            }}
                                                        >
                                                            {isSelected && (
                                                                <span className="position-absolute top-0 end-0 translate-middle-y me-2 badge badge-circle badge-primary w-20px h-20px shadow-sm">
                                                                    <i className="ki-outline ki-check text-white fs-8"></i>
                                                                </span>
                                                            )}

                                                            <div className="d-flex align-items-center gap-2 mb-2">
                                                                <div
                                                                    className="symbol symbol-30px rounded d-flex align-items-center justify-content-center shadow-xs"
                                                                    style={{ backgroundColor: `${preset.color}15`, color: preset.color }}
                                                                >
                                                                    <i className={`${preset.icon} fs-4`}></i>
                                                                </div>
                                                                <div className="flex-grow-1 overflow-hidden">
                                                                    <div className="fw-bolder text-gray-900 fs-7 text-truncate">
                                                                        {preset.name}
                                                                    </div>
                                                                    <span className="badge badge-light fs-9 py-0 px-2 fw-bold text-gray-700">
                                                                        {preset.badge}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="text-muted fs-8 text-truncate">
                                                                <code>{preset.host}</code>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Active Toggle Switch */}
                                    <div className="d-flex align-items-center justify-content-between p-4 bg-light rounded-3 mb-5 border border-gray-200 border-dashed">
                                        <div>
                                            <div className="fw-bolder text-gray-900 fs-7">Aktifkan Konfigurasi Database</div>
                                            <div className="text-muted fs-8">Gunakan kredensial formulir ini dan abaikan konfigurasi file .env</div>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px cursor-pointer"
                                                type="checkbox"
                                                checked={emailForm.data.mail_active}
                                                onChange={(e) => emailForm.setData('mail_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* Mailer, Host & Port */}
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7 required">Mail Mailer</label>
                                            <select
                                                className="form-select form-select-solid fs-7"
                                                value={emailForm.data.mail_mailer}
                                                onChange={(e) => emailForm.setData('mail_mailer', e.target.value)}
                                            >
                                                <option value="smtp">smtp</option>
                                                <option value="sendmail">sendmail</option>
                                                <option value="log">log</option>
                                            </select>
                                        </div>
                                        <div className="col-md-5">
                                            <label className="form-label fw-bold fs-7 required">Mail Host</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="smtp.gmail.com"
                                                value={emailForm.data.mail_host}
                                                onChange={(e) => emailForm.setData('mail_host', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label fw-bold fs-7 required">Mail Port</label>
                                            <input
                                                type="number"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="587"
                                                value={emailForm.data.mail_port}
                                                onChange={(e) => emailForm.setData('mail_port', e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    {/* Username & Password */}
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Mail Username</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="user@domain.com"
                                                value={emailForm.data.mail_username}
                                                onChange={(e) => emailForm.setData('mail_username', e.target.value)}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Mail Password</label>
                                            <div className="input-group input-group-solid">
                                                <input
                                                    type={showPassword ? 'text' : 'password'}
                                                    className="form-control form-control-solid fs-7"
                                                    placeholder={emailSettings.has_saved_password ? '•••••••••••• (Tersimpan)' : 'Sandi Aplikasi / Password'}
                                                    value={emailForm.data.mail_password}
                                                    onChange={(e) => emailForm.setData('mail_password', e.target.value)}
                                                />
                                                <button
                                                    type="button"
                                                    className="btn btn-icon btn-light"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                >
                                                    <i className={`ki-outline ${showPassword ? 'ki-eye-slash' : 'ki-eye'} fs-5`}></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Encryption, From Address, From Name */}
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7 required">Mail Encryption</label>
                                            <select
                                                className="form-select form-select-solid fs-7"
                                                value={emailForm.data.mail_encryption}
                                                onChange={(e) => emailForm.setData('mail_encryption', e.target.value)}
                                            >
                                                <option value="tls">tls</option>
                                                <option value="ssl">ssl</option>
                                                <option value="none">none</option>
                                            </select>
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7 required">From Address</label>
                                            <input
                                                type="email"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="salam@kebaikanbersama.com"
                                                value={emailForm.data.mail_from_address}
                                                onChange={(e) => emailForm.setData('mail_from_address', e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7 required">From Name</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Kebaikanbersama.com"
                                                value={emailForm.data.mail_from_name}
                                                onChange={(e) => emailForm.setData('mail_from_name', e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={emailForm.processing}>
                                        {emailForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
