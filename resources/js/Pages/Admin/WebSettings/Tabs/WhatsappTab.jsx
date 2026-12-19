import React, { useState, useEffect } from 'react';
import { useForm } from '@inertiajs/react';

export default function WhatsappTab({
    whatsappSettings = {},
    canEdit = false,
    auth = {},
}) {
    const [showModal, setShowModal] = useState(false);
    const [showToken, setShowToken] = useState(false);

    // QR Code states
    const [showQrModal, setShowQrModal] = useState(false);
    const [qrLoading, setQrLoading] = useState(false);
    const [qrImage, setQrImage] = useState(null);
    const [qrStatus, setQrStatus] = useState('idle'); // 'idle' | 'loading' | 'success' | 'connected' | 'error'
    const [qrMessage, setQrMessage] = useState('');

    // Device connection status states
    const [deviceStatus, setDeviceStatus] = useState('idle'); // 'idle' | 'checking' | 'connected' | 'disconnected' | 'error'
    const [deviceInfo, setDeviceInfo] = useState(null);
    const [isDisconnecting, setIsDisconnecting] = useState(false);

    // Test send states
    const [waTestRecipient, setWaTestRecipient] = useState(auth?.user?.phone || whatsappSettings.wa_sender_number || '');
    const [isWaTesting, setIsWaTesting] = useState(false);
    const [waTestResult, setWaTestResult] = useState(null);

    const whatsappForm = useForm({
        wa_active: Boolean(whatsappSettings.wa_active),
        wa_sender_number: whatsappSettings.wa_sender_number || '',
        wa_api_token: '',
    });

    // Auto-check status once if token is already configured
    useEffect(() => {
        if (whatsappSettings.has_saved_token) {
            handleCheckStatus(false);
        }
    }, [whatsappSettings.has_saved_token]);

    const getCsrfToken = () => {
        return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        whatsappForm.put('/dns-admin/web-settings/whatsapp', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                whatsappForm.setData('wa_api_token', '');
                if (window.toastr) {
                    window.toastr.success('Konfigurasi WhatsApp berhasil disimpan.');
                }
            },
        });
    };

    const handleCheckStatus = async (showToast = true) => {
        setDeviceStatus('checking');
        try {
            const res = await fetch('/dns-admin/web-settings/whatsapp/status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
            });
            const result = await res.json();
            if (res.ok && result.status === 'success') {
                if (result.connected) {
                    setDeviceStatus('connected');
                    setDeviceInfo(result);
                    setQrStatus('connected');
                    if (showToast) {
                        window.toastr?.success(`WhatsApp terhubung (${result.device || 'Aktif'})`);
                    }
                } else {
                    setDeviceStatus('disconnected');
                    setDeviceInfo(result);
                    if (qrStatus === 'connected') {
                        setQrStatus('idle');
                    }
                    if (showToast) {
                        window.toastr?.warning('Perangkat WhatsApp belum terhubung. Silakan scan QR code.');
                    }
                }
            } else {
                setDeviceStatus('error');
                if (showToast) {
                    window.toastr?.error(result.message || 'Gagal memeriksa status perangkat.');
                }
            }
        } catch (err) {
            setDeviceStatus('error');
            if (showToast) {
                window.toastr?.error('Koneksi ke server gagal: ' + err.message);
            }
        }
    };

    const openQrModal = () => {
        setShowQrModal(true);
        handleFetchQr();
    };

    const handleFetchQr = async () => {
        setQrLoading(true);
        setQrStatus('loading');
        setQrImage(null);
        setQrMessage('');

        try {
            const res = await fetch('/dns-admin/web-settings/whatsapp/qr', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({
                    whatsapp: whatsappSettings.wa_sender_number || whatsappForm.data.wa_sender_number || '',
                }),
            });
            const result = await res.json();

            if (result.status === 'success' && result.qr_image) {
                setQrStatus('success');
                setQrImage(result.qr_image);
                setQrMessage(result.message || 'QR Code berhasil dimuat.');
            } else if (result.status === 'connected') {
                setQrStatus('connected');
                setDeviceStatus('connected');
                setQrMessage(result.message || 'Perangkat WhatsApp sudah terhubung.');
                window.toastr?.success('Perangkat WhatsApp sudah terhubung!');
            } else {
                setQrStatus('error');
                setDeviceStatus('disconnected');
                setQrMessage(result.message || 'Gagal memuat QR Code.');
                window.toastr?.error(result.message || 'Gagal memuat QR Code.');
            }
        } catch (err) {
            setQrStatus('error');
            setDeviceStatus('disconnected');
            setQrMessage('Gagal menghubungi gateway: ' + err.message);
            window.toastr?.error('Gagal menghubungi gateway.');
        } finally {
            setQrLoading(false);
        }
    };

    const handleDisconnect = () => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Putuskan WhatsApp?',
                text: 'Perangkat WhatsApp akan diputuskan dari gateway. Pengiriman pesan notifikasi akan dinonaktifkan sampai Anda menautkannya kembali.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ya, Putuskan!',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'btn btn-danger font-weight-bold px-6',
                    cancelButton: 'btn btn-light font-weight-bold px-6',
                },
            }).then(async (result) => {
                if (result.isConfirmed) {
                    setIsDisconnecting(true);
                    try {
                        const res = await fetch('/dns-admin/web-settings/whatsapp/disconnect', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json',
                                'X-CSRF-TOKEN': getCsrfToken(),
                            },
                        });
                        const data = await res.json();
                        if (res.ok && data.status === 'success') {
                            setDeviceStatus('disconnected');
                            setDeviceInfo(null);
                            window.toastr?.success(data.message || 'Perangkat berhasil diputuskan.');
                        } else {
                            window.toastr?.error(data.message || 'Gagal memutuskan perangkat.');
                        }
                    } catch (err) {
                        window.toastr?.error('Terjadi kesalahan: ' + err.message);
                    } finally {
                        setIsDisconnecting(false);
                    }
                }
            });
        }
    };

    const handleTestWhatsapp = async (e) => {
        e.preventDefault();
        if (!waTestRecipient) {
            window.toastr?.warning('Masukkan nomor WhatsApp penerima.');
            return;
        }

        setIsWaTesting(true);
        setWaTestResult(null);

        try {
            const res = await fetch('/dns-admin/web-settings/whatsapp/test-send', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ recipient_phone: waTestRecipient }),
            });
            const result = await res.json();
            setWaTestResult(result);
            if (res.ok && result.status === 'success') {
                window.toastr?.success(result.message || 'Pesan WhatsApp uji coba berhasil dikirim!');
            } else {
                window.toastr?.error(result.message || 'Gagal mengirim pesan WhatsApp.');
            }
        } catch (err) {
            setWaTestResult({ status: 'error', message: err.message });
            window.toastr?.error('Gagal mengirim: ' + err.message);
        } finally {
            setIsWaTesting(false);
        }
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-success rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-whatsapp text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                WhatsApp Gateway Configuration
                            </h3>
                            <span className="text-muted fs-8">Integrasi gateway untuk notifikasi otomatis</span>
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                        {canEdit && (
                            <button
                                type="button"
                                onClick={() => setShowModal(true)}
                                className="btn btn-outline btn-outline-success btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                            >
                                <i className="ki-outline ki-notepad-edit fs-5"></i>
                                <span>Edit Settings</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    <div className="row g-6">
                        {/* Column 1: Nomor Pengirim */}
                        <div className="col-12 col-md-4">
                            <div className="p-4 rounded-3 border border-gray-200 bg-light">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-phone fs-6 text-gray-500"></i>
                                    <span>Nomor WhatsApp Pengirim</span>
                                </div>
                                <div className="text-gray-900 fw-bold fs-6">
                                    {whatsappSettings.wa_sender_number || (
                                        <span className="text-muted fw-normal">Belum diatur</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Column 2: Status Fitur */}
                        <div className="col-12 col-md-4">
                            <div className="p-4 rounded-3 border border-gray-200 bg-light">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-switch fs-6 text-gray-500"></i>
                                    <span>Status WhatsApp Sender</span>
                                </div>
                                <div>
                                    {whatsappSettings.wa_active ? (
                                        <span className="badge badge-light-success fw-bold px-3 py-2">
                                            <span className="bullet bullet-dot bg-success h-6px w-6px me-2"></span>
                                            Active
                                        </span>
                                    ) : (
                                        <span className="badge badge-light-secondary text-muted fw-bold px-3 py-2">
                                            Inactive
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Column 3: Status Koneksi Gateway */}
                        <div className="col-12 col-md-4">
                            <div className="p-4 rounded-3 border border-gray-200 bg-light">
                                <div className="text-gray-600 fw-semibold fs-7 mb-1 d-flex align-items-center justify-content-between">
                                    <div className="d-flex align-items-center gap-2">
                                        <i className="ki-outline ki-wifi fs-6 text-gray-500"></i>
                                        <span>Koneksi WhatsApp Device</span>
                                    </div>
                                </div>
                                <div>
                                    {deviceStatus === 'connected' ? (
                                        <div className="d-flex align-items-center justify-content-between">
                                            <span className="badge badge-light-success fw-bold px-3 py-2 d-inline-flex align-items-center gap-1">
                                                <span className="bullet bullet-dot bg-success h-6px w-6px"></span>
                                                Terhubung ({deviceInfo?.device || whatsappSettings.wa_sender_number || 'OK'})
                                            </span>
                                        </div>
                                    ) : deviceStatus === 'disconnected' ? (
                                        <div className="d-flex align-items-center justify-content-between">
                                            <span className="badge badge-light-danger fw-bold px-3 py-2">
                                                <span className="bullet bullet-dot bg-danger h-6px w-6px me-1"></span>
                                                Terputus / Belum Scan
                                            </span>
                                        </div>
                                    ) : deviceStatus === 'checking' ? (
                                        <span className="badge badge-light-info fw-bold px-3 py-2">
                                            Sedang memeriksa...
                                        </span>
                                    ) : (
                                        <div className="d-flex align-items-center justify-content-between">
                                            <span className="badge badge-light-secondary text-muted fw-bold px-3 py-2">
                                                Belum Diperiksa
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCheckStatus(true)}
                                                className="btn btn-link btn-color-primary p-0 fs-8 fw-bold"
                                            >
                                                Periksa
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Interactive QR Connect Banner */}
                    <div className="rounded-3 p-5 border border-success border-dashed bg-light-success mt-6">
                        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-4">
                            <div className="d-flex align-items-center gap-4">
                                <div className="symbol symbol-50px symbol-circle bg-success text-white d-flex align-items-center justify-content-center shadow-xs flex-shrink-0">
                                    <i className="ki-outline ki-whatsapp text-white fs-2x"></i>
                                </div>
                                <div>
                                    <div className="fw-bolder text-gray-900 fs-6">
                                        Hubungkan WhatsApp dengan Scan QR Code
                                    </div>
                                    <div className="text-gray-600 fs-7 mt-1">
                                        Pindai kode QR dari aplikasi WhatsApp di smartphone Anda untuk mengaktifkan pengiriman pesan invoice donasi, konfirmasi transfer, dan broadcast notifikasi.
                                    </div>
                                </div>
                            </div>

                            <div className="d-flex align-items-center gap-2 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => handleCheckStatus(true)}
                                    disabled={deviceStatus === 'checking'}
                                    className="btn btn-sm btn-white btn-color-gray-700 btn-active-primary fw-bold shadow-xs border"
                                >
                                    <i className={`ki-outline ${deviceStatus === 'checking' ? 'spinner-border spinner-border-sm' : 'ki-arrows-circle'} fs-6 me-1`}></i>
                                    {deviceStatus === 'checking' ? 'Memeriksa...' : 'Cek Status'}
                                </button>

                                <button
                                    type="button"
                                    onClick={openQrModal}
                                    className="btn btn-sm btn-success fw-bold d-flex align-items-center gap-2 px-4 shadow-sm"
                                >
                                    <i className="ki-outline ki-barcode fs-5 text-white"></i>
                                    <span>Tautkan via QR</span>
                                </button>

                                {deviceStatus === 'connected' && canEdit && (
                                    <button
                                        type="button"
                                        onClick={handleDisconnect}
                                        disabled={isDisconnecting}
                                        className="btn btn-sm btn-light-danger fw-bold shadow-xs"
                                        title="Putuskan Sambungan WhatsApp"
                                    >
                                        <i className="ki-outline ki-cross-circle fs-6 me-1"></i>
                                        {isDisconnecting ? 'Memutuskan...' : 'Putuskan'}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Test WhatsApp Section */}
                        <div className="border border-dashed p-4 rounded-3 bg-white mt-5">
                            <div className="fw-bolder fs-7 text-gray-900 mb-2 d-flex align-items-center gap-2">
                                <i className="ki-outline ki-send text-success fs-5"></i>
                                Uji Coba Kirim WhatsApp (Live Test):
                            </div>
                            <div className="input-group input-group-solid">
                                <input
                                    type="text"
                                    className="form-control form-control-solid fs-7"
                                    placeholder="Nomor penerima (contoh: 081234567890)"
                                    value={waTestRecipient}
                                    onChange={(e) => setWaTestRecipient(e.target.value)}
                                />
                                <button
                                    type="button"
                                    className="btn btn-sm btn-success fw-bold px-4"
                                    disabled={isWaTesting || !waTestRecipient}
                                    onClick={handleTestWhatsapp}
                                >
                                    {isWaTesting ? 'Mengirim...' : 'Kirim Uji Coba'}
                                </button>
                            </div>
                            {waTestResult && (
                                <div className={`mt-2 fs-8 fw-semibold ${waTestResult.status === 'success' ? 'text-success' : 'text-danger'}`}>
                                    {waTestResult.message}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Token dan konfigurasi provider WhatsApp disimpan terenkripsi dengan aman di database.
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Scanner QR Code WhatsApp */}
            {showQrModal && (
                <div
                    className="modal fade show d-block"
                    tabIndex={-1}
                    style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)' }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom bg-light">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-40px bg-success rounded-3 d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-barcode text-white fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Scan QR Code WhatsApp
                                        </h4>
                                        <span className="text-muted fs-8">
                                            Tautkan nomor WhatsApp organisasi Anda melalui gateway
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-icon btn-light"
                                    onClick={() => setShowQrModal(false)}
                                >
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <div className="modal-body p-6 p-lg-8">
                                <div className="row g-6 align-items-center">
                                    {/* Left: QR Code Display Area */}
                                    <div className="col-12 col-md-6 text-center">
                                        <div
                                            className="d-flex flex-column align-items-center justify-content-center p-5 bg-light rounded-4 border border-gray-200"
                                            style={{ minHeight: '320px' }}
                                        >
                                            {qrLoading ? (
                                                <div className="py-10 text-center">
                                                    <div className="spinner-border text-success mb-3" style={{ width: '3rem', height: '3rem' }} role="status">
                                                        <span className="visually-hidden">Loading...</span>
                                                    </div>
                                                    <div className="fw-bold text-gray-800 fs-7">
                                                        Menghubungi Gateway ...
                                                    </div>
                                                    <div className="text-muted fs-8 mt-1">
                                                        Mengambil kode QR sesi WhatsApp terbaru
                                                    </div>
                                                </div>
                                            ) : qrStatus === 'connected' ? (
                                                <div className="py-6 text-center">
                                                    <div className="symbol symbol-65px symbol-circle bg-light-success text-success d-flex align-items-center justify-content-center mx-auto mb-4">
                                                        <i className="ki-outline ki-check-circle text-success fs-3x"></i>
                                                    </div>
                                                    <h5 className="fw-bolder text-gray-900 mb-1">
                                                        WhatsApp Sudah Terhubung!
                                                    </h5>
                                                    <p className="text-gray-600 fs-7 mb-4">
                                                        Perangkat WhatsApp Anda sudah aktif dan terhubung dengan gateway.
                                                    </p>
                                                    <div className="badge badge-light-success fw-bold px-4 py-2 fs-7 mb-4">
                                                        Status: Connected
                                                    </div>
                                                    <div>
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-primary fw-bold"
                                                            onClick={handleFetchQr}
                                                        >
                                                            <i className="ki-outline ki-arrows-circle fs-6 me-1"></i>
                                                            Refresh Status
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : qrStatus === 'error' ? (
                                                <div className="py-6 px-3 text-center">
                                                    <div className="symbol symbol-60px symbol-circle bg-light-danger text-danger d-flex align-items-center justify-content-center mx-auto mb-3">
                                                        <i className="ki-outline ki-cross-circle text-danger fs-3x"></i>
                                                    </div>
                                                    <h6 className="fw-bolder text-gray-900 mb-2">
                                                        Gagal Memuat QR Code
                                                    </h6>
                                                    <div className="alert alert-light-danger text-start py-3 px-4 fs-7 text-danger rounded-3 mb-4 border border-danger border-dashed">
                                                        <div className="d-flex align-items-start gap-2">
                                                            <i className="ki-outline ki-information-2 fs-4 text-danger mt-1 flex-shrink-0"></i>
                                                            <div className="lh-base">
                                                                {qrMessage || 'Pastikan API Token WhatsApp diatur dengan benar pada menu Edit Settings.'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-success fw-bold px-4"
                                                            onClick={handleFetchQr}
                                                        >
                                                            <i className="ki-outline ki-arrows-circle fs-6 me-1"></i>
                                                            Coba Lagi
                                                        </button>
                                                        <a
                                                            href="https://fonnte.com"
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="btn btn-sm btn-light-primary fw-bold px-3"
                                                        >
                                                            <i className="ki-outline ki-exit-right-top fs-6 me-1"></i>
                                                            Dashboard
                                                        </a>
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-danger fw-bold px-3"
                                                            onClick={handleDisconnect}
                                                        >
                                                            Putuskan Sesi
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : qrImage ? (
                                                <div className="text-center">
                                                    <div className="bg-white p-3 rounded-4 shadow-sm border d-inline-block mb-3 position-relative">
                                                        <img
                                                            src={qrImage}
                                                            alt="WhatsApp QR Code"
                                                            className="img-fluid rounded"
                                                            style={{ width: 230, height: 230, objectFit: 'contain' }}
                                                        />
                                                    </div>
                                                    <div className="text-muted fs-8 mb-3">
                                                        <i className="ki-outline ki-time fs-7 me-1 text-gray-500"></i>
                                                        Kode QR berganti secara berkala. Jika waktu habis, klik tombol segarkan di bawah.
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-light-success fw-bold px-4"
                                                        onClick={handleFetchQr}
                                                    >
                                                        <i className="ki-outline ki-arrows-circle fs-6 me-1"></i>
                                                        Segarkan QR Code
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="text-center py-6">
                                                    <button
                                                        type="button"
                                                        className="btn btn-success fw-bold px-5"
                                                        onClick={handleFetchQr}
                                                    >
                                                        <i className="ki-outline ki-barcode fs-5 me-1 text-white"></i>
                                                        Muat QR Code
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Right: Step-by-Step Instructions */}
                                    <div className="col-12 col-md-6">
                                        <h5 className="fw-bolder text-gray-900 mb-4 d-flex align-items-center gap-2">
                                            <i className="ki-outline ki-phone fs-4 text-success"></i>
                                            Cara Menautkan Perangkat:
                                        </h5>

                                        <div className="d-flex flex-column gap-3">
                                            <div className="d-flex align-items-start gap-3 p-3 bg-light rounded-3 border border-gray-200">
                                                <span className="badge badge-circle badge-success fw-bold flex-shrink-0 mt-1">1</span>
                                                <div className="fs-7 text-gray-800">
                                                    Buka aplikasi <strong>WhatsApp</strong> di smartphone Anda.
                                                </div>
                                            </div>

                                            <div className="d-flex align-items-start gap-3 p-3 bg-light rounded-3 border border-gray-200">
                                                <span className="badge badge-circle badge-success fw-bold flex-shrink-0 mt-1">2</span>
                                                <div className="fs-7 text-gray-800">
                                                    Ketuk menu <strong>Titik Tiga ⋮</strong> di pojok kanan atas (Android) atau masuk ke <strong>Pengaturan ⚙️</strong> (iPhone).
                                                </div>
                                            </div>

                                            <div className="d-flex align-items-start gap-3 p-3 bg-light rounded-3 border border-gray-200">
                                                <span className="badge badge-circle badge-success fw-bold flex-shrink-0 mt-1">3</span>
                                                <div className="fs-7 text-gray-800">
                                                    Pilih menu <strong>Perangkat Tertaut (Linked Devices)</strong>, lalu ketuk tombol <strong>Tautkan Perangkat</strong>.
                                                </div>
                                            </div>

                                            <div className="d-flex align-items-start gap-3 p-3 bg-light rounded-3 border border-gray-200">
                                                <span className="badge badge-circle badge-success fw-bold flex-shrink-0 mt-1">4</span>
                                                <div className="fs-7 text-gray-800">
                                                    Arahkan kamera smartphone ke <strong>Kode QR</strong> yang tampil di samping kiri.
                                                </div>
                                            </div>
                                        </div>

                                        <div className="alert alert-light-warning d-flex align-items-center p-3 rounded-3 mt-4 mb-0 border border-warning border-dashed">
                                            <i className="ki-outline ki-information-2 fs-3 text-warning me-3"></i>
                                            <div className="fs-8 text-gray-800">
                                                Setelah berhasil memindai QR, klik tombol <strong>Periksa Status Sambungan</strong> di bawah untuk memverifikasi koneksi.
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="modal-footer px-6 py-4 border-top bg-light d-flex align-items-center justify-content-between">
                                <button
                                    type="button"
                                    className="btn btn-sm btn-light fw-bold"
                                    onClick={handleFetchQr}
                                    disabled={qrLoading}
                                >
                                    <i className="ki-outline ki-arrows-circle fs-6 me-1"></i>
                                    Reload QR
                                </button>

                                <div className="d-flex align-items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-light btn-sm"
                                        onClick={() => setShowQrModal(false)}
                                    >
                                        Tutup
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-success btn-sm fw-bold px-5"
                                        onClick={async () => {
                                            await handleCheckStatus(true);
                                            setShowQrModal(false);
                                        }}
                                    >
                                        <i className="ki-outline ki-check fs-6 text-white me-1"></i>
                                        Periksa Status Sambungan
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Edit WhatsApp Configuration Settings */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-success rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-messages text-success fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Whatsapp Configuration
                                        </h4>
                                        <span className="text-muted fs-8">Atur nomor pengirim dan API Key gateway WhatsApp</span>
                                    </div>
                                </div>
                                <button type="button" className="btn btn-sm btn-icon btn-light" onClick={() => setShowModal(false)}>
                                    <i className="ki-outline ki-cross fs-2"></i>
                                </button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* Active Toggle */}
                                    <div className="d-flex align-items-center justify-content-between p-4 bg-light rounded-3 mb-5 border border-gray-200 border-dashed">
                                        <div>
                                            <div className="fw-bolder text-gray-900 fs-7">Status WhatsApp Sender</div>
                                            <div className="text-muted fs-8">Aktifkan pengiriman pesan WhatsApp dari sistem</div>
                                        </div>
                                        <div className="form-check form-switch form-check-custom form-check-solid">
                                            <input
                                                className="form-check-input h-20px w-35px cursor-pointer"
                                                type="checkbox"
                                                checked={whatsappForm.data.wa_active}
                                                onChange={(e) => whatsappForm.setData('wa_active', e.target.checked)}
                                            />
                                        </div>
                                    </div>

                                    {/* Sender Phone Number */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7 required">Nomor WhatsApp Pengirim</label>
                                        <div className="input-group input-group-solid">
                                            <span className="input-group-text">
                                                <i className="ki-outline ki-phone fs-5 text-gray-500"></i>
                                            </span>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="Contoh: 081234567890"
                                                value={whatsappForm.data.wa_sender_number}
                                                onChange={(e) => whatsappForm.setData('wa_sender_number', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    {/* API Key / Token */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7 required">API Key / Token WhatsApp</label>
                                        <div className="input-group input-group-solid">
                                            <span className="input-group-text">
                                                <i className="ki-outline ki-key fs-5 text-gray-500"></i>
                                            </span>
                                            <input
                                                type={showToken ? 'text' : 'password'}
                                                className="form-control form-control-solid fs-7"
                                                placeholder={whatsappSettings.has_saved_token ? '•••••••••••••••• (Tersimpan)' : 'Masukkan API Key WhatsApp'}
                                                value={whatsappForm.data.wa_api_token}
                                                onChange={(e) => whatsappForm.setData('wa_api_token', e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                className="btn btn-icon btn-light"
                                                onClick={() => setShowToken(!showToken)}
                                            >
                                                <i className={`ki-outline ${showToken ? 'ki-eye-slash' : 'ki-eye'} fs-5`}></i>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-success btn-sm fw-bold px-5" disabled={whatsappForm.processing}>
                                        {whatsappForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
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
