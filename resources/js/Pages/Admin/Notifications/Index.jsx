import React, { useState, useEffect, useRef } from 'react';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function NotificationsIndex({
    templates = {},
    stats = {},
    filters = {},
    appName: propAppName,
}) {
    const { auth, flash, appName: sharedAppName } = usePage().props;
    const currentAppName = propAppName || sharedAppName || 'Aplikasi';
    const appInitials = currentAppName
        ? currentAppName
              .split(' ')
              .filter(Boolean)
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()
        : 'AP';
    const appSlug = (currentAppName || 'app').toLowerCase().replace(/[^a-z0-9]/g, '') || 'app';
    const sampleDomain = typeof window !== 'undefined' && window.location.host ? window.location.host : `${appSlug}.org`;
    const sampleOrigin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : `https://${appSlug}.org`;
    const sampleEmail = `info@${sampleDomain.replace(/:\d+$/, '')}`;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    // RBAC Permissions Check exactly matching application convention
    const canView = isSuperAdmin || userPermissions.includes('notifications.view') || userPermissions.includes('notifications.read');
    const canEdit = isSuperAdmin || userPermissions.includes('notifications.edit') || userPermissions.includes('notifications.update');

    // Filter & Search States
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [channelFilter, setChannelFilter] = useState(filters.channel || 'All');
    const [perPage, setPerPage] = useState(filters.per_page || templates.per_page || 10);
    const [isLoading, setIsLoading] = useState(false);

    // Modal State
    const [activeTemplate, setActiveTemplate] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [activeTab, setActiveTab] = useState('whatsapp'); // 'whatsapp' | 'email' | 'test'

    // Testing State
    const [testRecipient, setTestRecipient] = useState('');
    const [testChannel, setTestChannel] = useState('whatsapp');
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState(null);

    // Form for editing template
    const { data, setData, put, processing, errors, reset, clearErrors } = useForm({
        is_whatsapp_enabled: true,
        is_email_enabled: true,
        whatsapp_body: '',
        email_subject: '',
        email_body: '',
    });

    const waTextareaRef = useRef(null);
    const emailTextareaRef = useRef(null);

    // Toastr Notification Handler
    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) {
                window.toastr.success(flash.success);
            }
            if (flash?.error) {
                window.toastr.error(flash.error);
            }
        }
    }, [flash]);

    // Auto Search & Filter with 350ms Debounce (Identical to Campaigns.jsx)
    useEffect(() => {
        const hasSearchChanged = searchTerm !== (filters.search || '');
        const hasChannelChanged = channelFilter !== (filters.channel || 'All');

        if (hasSearchChanged || hasChannelChanged) {
            setIsLoading(true);
        }

        const timer = setTimeout(() => {
            if (hasSearchChanged || hasChannelChanged) {
                router.post(
                    '/dns-admin/notifications/search',
                    {
                        search: searchTerm,
                        channel: channelFilter,
                        per_page: perPage,
                        page: 1,
                    },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        onFinish: () => setIsLoading(false),
                    }
                );
            } else {
                setIsLoading(false);
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [searchTerm, channelFilter]);

    // Per Page Change Handler
    const handlePerPageChange = (e) => {
        const val = parseInt(e.target.value, 10);
        setPerPage(val);
        setIsLoading(true);
        router.post(
            '/dns-admin/notifications/search',
            {
                search: searchTerm,
                channel: channelFilter,
                per_page: val,
                page: 1,
            },
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsLoading(false),
            }
        );
    };

    // Pagination Link Click Handler
    const handlePageClick = (e, url) => {
        e.preventDefault();
        if (!url) return;
        setIsLoading(true);
        router.post(
            url,
            {
                search: searchTerm,
                channel: channelFilter,
                per_page: perPage,
            },
            {
                preserveState: true,
                preserveScroll: true,
                onFinish: () => setIsLoading(false),
            }
        );
    };

    // Open Edit Modal
    const handleOpenEdit = (template) => {
        setActiveTemplate(template);
        setData({
            is_whatsapp_enabled: Boolean(template.is_whatsapp_enabled),
            is_email_enabled: Boolean(template.is_email_enabled),
            whatsapp_body: template.whatsapp_body || '',
            email_subject: template.email_subject || '',
            email_body: template.email_body || '',
        });
        clearErrors();
        setActiveTab('whatsapp');
        setTestResult(null);
        setTestRecipient('');
        setShowEditModal(true);
    };

    // Save Template Changes
    const handleSaveTemplate = (e) => {
        e.preventDefault();
        if (!canEdit || !activeTemplate) return;

        put(`/dns-admin/notifications/${activeTemplate.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setShowEditModal(false);
            },
        });
    };

    // Inline Toggle Channel (WhatsApp or Email)
    const handleToggleChannel = (template, channel, currentState) => {
        if (!canEdit) {
            if (window.toastr) window.toastr.error('Anda tidak memiliki izin (notifications.edit) untuk mengubah status saluran.');
            return;
        }

        router.post(
            `/dns-admin/notifications/${template.id}/toggle`,
            {
                channel,
                enabled: !currentState,
            },
            {
                preserveScroll: true,
            }
        );
    };

    // Insert variable placeholder into editor
    const insertVariable = (variableKey) => {
        if (activeTab === 'whatsapp') {
            const textarea = waTextareaRef.current;
            if (!textarea) {
                setData('whatsapp_body', (data.whatsapp_body || '') + ' ' + variableKey);
                return;
            }
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const text = data.whatsapp_body || '';
            const newText = text.substring(0, start) + variableKey + text.substring(end);
            setData('whatsapp_body', newText);

            setTimeout(() => {
                textarea.focus();
                textarea.setSelectionRange(start + variableKey.length, start + variableKey.length);
            }, 50);
        } else if (activeTab === 'email') {
            const textarea = emailTextareaRef.current;
            if (!textarea) {
                setData('email_body', (data.email_body || '') + ' ' + variableKey);
                return;
            }
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const text = data.email_body || '';
            const newText = text.substring(0, start) + variableKey + text.substring(end);
            setData('email_body', newText);

            setTimeout(() => {
                textarea.focus();
                textarea.setSelectionRange(start + variableKey.length, start + variableKey.length);
            }, 50);
        }
    };

    // Execute Test Send
    const handleTestSend = async () => {
        if (!activeTemplate || !testRecipient.trim()) {
            if (window.toastr) window.toastr.warning('Masukkan nomor WhatsApp atau alamat email tujuan!');
            return;
        }

        setIsTesting(true);
        setTestResult(null);

        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
            const res = await fetch(`/dns-admin/notifications/${activeTemplate.id}/test-send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken || '',
                },
                body: JSON.stringify({
                    channel: testChannel,
                    recipient: testRecipient,
                }),
            });

            const result = await res.json();
            setTestResult(result);

            if (res.ok && result.status === 'success') {
                if (window.toastr) window.toastr.success(result.message);
            } else {
                if (window.toastr) window.toastr.error(result.message || 'Gagal mengirim simulasi.');
            }
        } catch (err) {
            if (window.toastr) window.toastr.error('Terjadi kesalahan saat memproses pengujian.');
        } finally {
            setIsTesting(false);
        }
    };

    // Items list from paginator
    const itemsList = templates.data || [];

    // Stats values (from backend stats or computed fallback)
    const totalCount = stats.total ?? templates.total ?? itemsList.length;
    const waActiveCount = stats.wa_active ?? itemsList.filter((t) => t.is_whatsapp_enabled).length;
    const emailActiveCount = stats.email_active ?? itemsList.filter((t) => t.is_email_enabled).length;
    const disabledCount = stats.disabled ?? itemsList.filter((t) => !t.is_whatsapp_enabled && !t.is_email_enabled).length;

    // Render Preview Helpers
    const renderPreviewWhatsApp = (text) => {
        if (!text) return 'Pesan belum diatur.';
        let parsed = text;
        const sampleValues = {
            '{name}': 'Ahmad Fauzi',
            '{donor_name}': 'Ahmad Fauzi',
            '{email}': 'ahmad.fauzi@example.com',
            '{role}': 'Pengurus',
            '{invitation_url}': `${sampleOrigin}/invite/xyz123`,
            '{reset_url}': `${sampleOrigin}/reset-password/xyz123`,
            '{app_name}': currentAppName,
            '{expired_at}': '14 Oktober 2026, 23:59 WIB',
            '{invoice_number}': 'INV-20261013-0089',
            '{campaign_title}': 'Sedekah Air Bersih',
            '{amount}': '250.000',
            '{unique_code}': '342',
            '{total_amount}': '250.342',
            '{payment_method}': 'Transfer BCA',
            '{payment_channel}': 'Manual Transfer',
            '{account_number}': '123-456-7890',
            '{account_name}': `Yayasan ${currentAppName}`,
            '{payment_url}': `${sampleOrigin}/pay/0089`,
            '{paid_at}': '13 Oktober 2026, 11:30 WIB',
            '{receipt_url}': `${sampleOrigin}/receipt/0089.pdf`,
            '{reason}': 'Batas waktu pembayaran telah berakhir',
            '{reorder_url}': `${sampleOrigin}/donasi/air-bersih`,
        };

        Object.keys(sampleValues).forEach((key) => {
            parsed = parsed.replaceAll(key, sampleValues[key]);
        });

        return parsed;
    };

    if (!canView) {
        return (
            <AdminLayout title="Pengaturan Pesan & Notifikasi">
                <Head title="Akses Ditolak - Pengaturan Pesan" />
                <div className="alert alert-danger d-flex align-items-center p-5 rounded-4 shadow-sm">
                    <i className="ki-outline ki-shield-cross fs-2hx text-danger me-4"></i>
                    <div className="d-flex flex-column">
                        <h4 className="mb-1 text-danger fw-bold">Akses Ditolak</h4>
                        <span>Anda tidak memiliki izin (notifications.view) untuk mengakses modul pengaturan pesan.</span>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout
            title="Pengaturan Pesan & Notifikasi"
            breadcrumbs={[
                { label: 'Komunikasi & Notifikasi', link: '#' },
                { label: 'Pengaturan Pesan (WA & Email)' },
            ]}
        >
            <Head title="Pengaturan Pesan & Notifikasi (WhatsApp & Email)" />

            {/* Top Stat Overview Cards (Modeled after Campaigns.jsx) */}
            <div className="row g-4 mb-6">
                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-primary text-primary me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-sms fs-1 text-primary"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Total Pemicu Event</span>
                                <span className="fw-bolder fs-3 text-gray-900">{totalCount} Event</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-success text-success me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-whatsapp fs-1 text-success"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Saluran WhatsApp Aktif</span>
                                <span className="fw-bolder fs-3 text-success">{waActiveCount} Event</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-info text-info me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-sms fs-1 text-info"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Saluran Email Aktif</span>
                                <span className="fw-bolder fs-3 text-info">{emailActiveCount} Event</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-xl-3">
                    <div className="card shadow-sm border-0 rounded-4 bg-body p-4">
                        <div className="d-flex align-items-center">
                            <div className="symbol symbol-45px rounded-3 bg-light-danger text-danger me-3 d-flex align-items-center justify-content-center">
                                <i className="ki-outline ki-cross-circle fs-1 text-danger"></i>
                            </div>
                            <div>
                                <span className="text-muted fw-semibold fs-7 d-block">Nonaktif Penuh</span>
                                <span className="fw-bolder fs-3 text-muted">{disabledCount} Event</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Table Card with Search & Filters Toolbar */}
            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Search & Filter Header (Same layout & classes as Campaigns.jsx) */}
                <div className="card-header border-0 pt-6 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="d-flex align-items-center gap-3">
                        <span className="badge badge-light-primary fw-bold fs-7 px-3 py-2">
                            Total: {templates.total || itemsList.length} Records
                        </span>

                        {/* Filter Saluran */}
                        <select
                            className="form-select form-select-solid form-select-sm rounded-pill border-0 bg-light text-gray-700 fw-bold w-175px"
                            value={channelFilter}
                            onChange={(e) => setChannelFilter(e.target.value)}
                        >
                            <option value="All">Semua Saluran</option>
                            <option value="dual">Dual-Channel (WA + Email)</option>
                            <option value="whatsapp">Hanya WhatsApp</option>
                            <option value="email">Hanya Email</option>
                            <option value="disabled">Nonaktif Penuh</option>
                        </select>
                    </div>

                    {/* Search Input with Loading Indicator */}
                    <div className="position-relative">
                        {isLoading ? (
                            <span className="spinner-border spinner-border-sm text-primary position-absolute top-50 translate-middle-y ms-4" role="status"></span>
                        ) : (
                            <i className="ki-outline ki-magnifier fs-4 text-gray-500 position-absolute top-50 translate-middle-y ms-4"></i>
                        )}
                        <input
                            type="text"
                            className="form-control form-control-solid form-control-sm ps-11 pe-4 w-250px rounded-pill bg-light border-0 text-gray-700 fw-semibold"
                            placeholder="Cari event notifikasi..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* Table Body with Loading Overlay */}
                <div className="card-body p-0 position-relative">
                    {isLoading && (
                        <div
                            className="position-absolute top-0 bottom-0 start-0 end-0 bg-white bg-opacity-75 d-flex align-items-center justify-content-center"
                            style={{ zIndex: 10, minHeight: '150px' }}
                        >
                            <div className="d-flex align-items-center gap-3 bg-body shadow-sm px-5 py-3 rounded-pill border border-gray-200">
                                <span className="spinner-border spinner-border-sm text-primary" role="status"></span>
                                <span className="text-gray-800 fw-bold fs-7">Memuat data pesan...</span>
                            </div>
                        </div>
                    )}

                    <div className="table-responsive">
                        <table className="table table-row-dashed table-row-gray-300 align-middle gs-6 gy-4 mb-0">
                            <thead>
                                <tr className="fw-bold fs-7 text-gray-500 text-uppercase border-bottom border-gray-200 bg-light">
                                    <th className="min-w-50px text-center ps-4">No</th>
                                    <th className="min-w-260px">Event</th>
                                    <th className="min-w-150px text-center">WhatsApp</th>
                                    <th className="min-w-150px text-center">Email</th>
                                    <th className="min-w-140px text-center">Status Saluran</th>
                                    <th className="min-w-140px text-end pe-6">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="fs-6">
                                {itemsList.length > 0 ? (
                                    itemsList.map((tmpl, idx) => {
                                        const isWA = Boolean(tmpl.is_whatsapp_enabled);
                                        const isEmail = Boolean(tmpl.is_email_enabled);
                                        const itemNumber = (templates.from || 1) + idx;

                                        // Computed status badge
                                        let statusBadge = (
                                            <span className="badge badge-light-secondary text-muted fs-8 fw-semibold">
                                                <i className="ki-outline ki-cross-circle me-1 text-muted"></i>
                                                Nonaktif
                                            </span>
                                        );

                                        if (isWA && isEmail) {
                                            statusBadge = (
                                                <span className="badge badge-light-success text-success fs-8 fw-semibold">
                                                    <i className="ki-outline ki-check-circle me-1 text-success"></i>
                                                    Dual-Channel
                                                </span>
                                            );
                                        } else if (isWA && !isEmail) {
                                            statusBadge = (
                                                <span className="badge badge-light-success text-success fs-8 fw-semibold">
                                                    <i className="ki-outline ki-whatsapp me-1 text-success"></i>
                                                    Hanya WhatsApp
                                                </span>
                                            );
                                        } else if (!isWA && isEmail) {
                                            statusBadge = (
                                                <span className="badge badge-light-primary text-primary fs-8 fw-semibold">
                                                    <i className="ki-outline ki-sms me-1 text-primary"></i>
                                                    Hanya Email
                                                </span>
                                            );
                                        }

                                        return (
                                            <tr key={tmpl.id} className="hover-elevate-up">
                                                <td className="text-center fw-bold text-gray-600 ps-4">{itemNumber}</td>
                                                <td>
                                                    <div className="d-flex align-items-center">
                                                        <div className="symbol symbol-45px me-3">
                                                            <span className="symbol-label bg-light-primary text-primary fw-bold">
                                                                {tmpl.event_key === 'user_invitation' && <i className="ki-outline ki-user fs-2 text-primary"></i>}
                                                                {tmpl.event_key === 'forgot_password' && <i className="ki-outline ki-key fs-2 text-warning"></i>}
                                                                {tmpl.event_key === 'donation_commitment' && <i className="ki-outline ki-wallet fs-2 text-info"></i>}
                                                                {tmpl.event_key === 'donation_reminder' && <i className="ki-outline ki-time fs-2 text-danger"></i>}
                                                                {tmpl.event_key === 'donation_success' && <i className="ki-outline ki-check-circle fs-2 text-success"></i>}
                                                                {tmpl.event_key === 'donation_canceled' && <i className="ki-outline ki-cross-circle fs-2 text-dark"></i>}
                                                                {!['user_invitation', 'forgot_password', 'donation_commitment', 'donation_reminder', 'donation_success', 'donation_canceled'].includes(tmpl.event_key) && (
                                                                    <i className="ki-outline ki-sms fs-2 text-primary"></i>
                                                                )}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-900 fw-bold fs-6 text-hover-primary d-block">
                                                                {tmpl.name}
                                                            </span>
                                                            <span className="text-muted fs-8 d-block mt-1">
                                                                {tmpl.description}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* WhatsApp Toggle with RBAC */}
                                                <td className="text-center">
                                                    <div className="d-flex flex-column align-items-center justify-content-center">
                                                        <div className="form-check form-switch form-check-custom form-check-success form-check-solid mb-1">
                                                            <input
                                                                className="form-check-input h-20px w-35px cursor-pointer"
                                                                type="checkbox"
                                                                checked={isWA}
                                                                disabled={!canEdit}
                                                                onChange={() => handleToggleChannel(tmpl, 'whatsapp', isWA)}
                                                                id={`wa_switch_${tmpl.id}`}
                                                            />
                                                        </div>
                                                        <span className={`badge ${isWA ? 'badge-light-success text-success' : 'badge-light-secondary text-muted'} fs-8 fw-semibold`}>
                                                            <i className={`ki-outline ki-whatsapp me-1 ${isWA ? 'text-success' : 'text-muted'}`}></i>
                                                            {isWA ? 'Aktif' : 'Mati'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Email Toggle with RBAC */}
                                                <td className="text-center">
                                                    <div className="d-flex flex-column align-items-center justify-content-center">
                                                        <div className="form-check form-switch form-check-custom form-check-primary form-check-solid mb-1">
                                                            <input
                                                                className="form-check-input h-20px w-35px cursor-pointer"
                                                                type="checkbox"
                                                                checked={isEmail}
                                                                disabled={!canEdit}
                                                                onChange={() => handleToggleChannel(tmpl, 'email', isEmail)}
                                                                id={`email_switch_${tmpl.id}`}
                                                            />
                                                        </div>
                                                        <span className={`badge ${isEmail ? 'badge-light-primary text-primary' : 'badge-light-secondary text-muted'} fs-8 fw-semibold`}>
                                                            <i className={`ki-outline ki-sms me-1 ${isEmail ? 'text-primary' : 'text-muted'}`}></i>
                                                            {isEmail ? 'Aktif' : 'Mati'}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Status Badge */}
                                                <td className="text-center">
                                                    {statusBadge}
                                                </td>

                                                {/* Action Button with RBAC */}
                                                <td className="text-end pe-6">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-light-primary px-3 py-2 fw-semibold"
                                                        onClick={() => handleOpenEdit(tmpl)}
                                                        title={canEdit ? 'Atur Format Template & Uji Coba' : 'Lihat Template'}
                                                    >
                                                        <i className={`ki-outline ${canEdit ? 'ki-setting-2' : 'ki-eye'} fs-5 me-1`}></i>
                                                        {canEdit ? 'Atur Pesan' : 'Lihat Detail'}
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center py-10">
                                            <div className="d-flex flex-column align-items-center">
                                                <i className="ki-outline ki-information-4 fs-3tx text-muted mb-3"></i>
                                                <span className="text-gray-700 fw-bold fs-6">Tidak ada data pemicu pesan ditemukan</span>
                                                <span className="text-muted fs-8 mt-1">Coba sesuaikan kata kunci pencarian atau filter saluran Anda.</span>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Card Footer with Metronic Pagination Controls (Exact replica of Campaigns.jsx) */}
                <div className="card-footer py-4 d-flex align-items-center justify-content-between flex-wrap gap-3 border-top">
                    <div className="d-flex align-items-center gap-3">
                        <select
                            className="form-select form-select-sm form-select-solid rounded-pill w-75px border-0 bg-light text-gray-700 fw-bold"
                            value={perPage}
                            onChange={handlePerPageChange}
                        >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span className="text-gray-600 fs-7 fw-semibold">
                            Showing {templates.from || 0} to {templates.to || 0} of {templates.total || 0} records
                        </span>
                    </div>

                    {templates.links && templates.links.length > 3 && (
                        <ul className="pagination pagination-outline mb-0">
                            {templates.links.map((link, key) => {
                                const isPrevious = link.label.includes('Previous') || link.label.includes('&laquo;') || key === 0;
                                const isNext = link.label.includes('Next') || link.label.includes('&raquo;') || key === templates.links.length - 1;

                                return (
                                    <li key={key} className={`page-item ${link.active ? 'active' : ''} ${!link.url ? 'disabled' : ''}`}>
                                        <button
                                            type="button"
                                            onClick={(e) => handlePageClick(e, link.url)}
                                            disabled={!link.url}
                                            className={`page-link rounded-circle border-0 fs-7 d-flex align-items-center justify-content-center ${link.active ? 'bg-primary text-white fw-bold' : 'text-gray-700 hover-bg-light'}`}
                                        >
                                            {isPrevious ? (
                                                <i className="ki-outline ki-left fs-6"></i>
                                            ) : isNext ? (
                                                <i className="ki-outline ki-right fs-6"></i>
                                            ) : (
                                                <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            {/* Modal Edit Template & Test Send */}
            {showEditModal && activeTemplate && (
                <div
                    className="modal fade show d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)', zIndex: 1050 }}
                >
                    <div className="modal-dialog modal-dialog-centered modal-xl">
                        <div className="modal-content rounded-4 shadow-lg border-0">
                            {/* Modal Header */}
                            <div className="modal-header py-5 px-6 d-flex justify-content-between border-bottom">
                                <div className="d-flex flex-column">
                                    <h3 className="modal-title fw-bold text-gray-900 fs-3 d-flex align-items-center">
                                        <i className="ki-outline ki-message-text-2 fs-1 text-primary me-2"></i>
                                        {canEdit ? 'Atur Template' : 'Lihat Template'}: {activeTemplate.name}
                                    </h3>
                                    <span className="text-muted fs-8 mt-1">
                                        {activeTemplate.description}
                                    </span>
                                </div>
                                <div
                                    className="btn btn-sm btn-icon btn-active-color-primary rounded-circle cursor-pointer"
                                    onClick={() => setShowEditModal(false)}
                                >
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            {/* Modal Tabs */}
                            <div className="modal-body px-6 py-5">
                                <div className="d-flex border-bottom border-gray-200 mb-6 flex-wrap">
                                    <button
                                        type="button"
                                        className={`btn btn-active-light fw-bold fs-6 py-3 px-6 rounded-0 border-bottom border-3 ${activeTab === 'whatsapp' ? 'border-success text-success bg-light-success' : 'border-transparent text-gray-600'}`}
                                        onClick={() => setActiveTab('whatsapp')}
                                    >
                                        <i className="ki-outline ki-whatsapp fs-3 me-2"></i>
                                        Pesan WhatsApp {data.is_whatsapp_enabled ? <span className="badge badge-success badge-sm ms-2">Aktif</span> : <span className="badge badge-light-secondary badge-sm ms-2">Mati</span>}
                                    </button>
                                    <button
                                        type="button"
                                        className={`btn btn-active-light fw-bold fs-6 py-3 px-6 rounded-0 border-bottom border-3 ${activeTab === 'email' ? 'border-primary text-primary bg-light-primary' : 'border-transparent text-gray-600'}`}
                                        onClick={() => setActiveTab('email')}
                                    >
                                        <i className="ki-outline ki-sms fs-3 me-2"></i>
                                        Pesan Email {data.is_email_enabled ? <span className="badge badge-primary badge-sm ms-2">Aktif</span> : <span className="badge badge-light-secondary badge-sm ms-2">Mati</span>}
                                    </button>
                                    <button
                                        type="button"
                                        className={`btn btn-active-light fw-bold fs-6 py-3 px-6 rounded-0 border-bottom border-3 ${activeTab === 'test' ? 'border-warning text-warning bg-light-warning' : 'border-transparent text-gray-600'}`}
                                        onClick={() => setActiveTab('test')}
                                    >
                                        <i className="ki-outline ki-send fs-3 me-2"></i>
                                        Uji Coba Kirim
                                    </button>
                                </div>

                                {/* TAB 1: WHATSAPP */}
                                {activeTab === 'whatsapp' && (
                                    <div className="row g-5">
                                        <div className="col-12 mb-2">
                                            <div className="d-flex align-items-center justify-content-between p-3 rounded bg-light-success border border-success">
                                                <div className="d-flex align-items-center">
                                                    <i className="ki-outline ki-whatsapp fs-2x text-success me-3"></i>
                                                    <div>
                                                        <div className="fw-bold text-gray-900 fs-6">Kirim Notifikasi via WhatsApp</div>
                                                        <div className="text-muted fs-8">Donatur/pengguna akan menerima pesan otomatis ini melalui WhatsApp.</div>
                                                    </div>
                                                </div>
                                                <div className="form-check form-switch form-check-custom form-check-success form-check-solid">
                                                    <input
                                                        className="form-check-input h-25px w-45px cursor-pointer"
                                                        type="checkbox"
                                                        disabled={!canEdit}
                                                        checked={data.is_whatsapp_enabled}
                                                        onChange={(e) => setData('is_whatsapp_enabled', e.target.checked)}
                                                        id="modal_wa_switch"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Editor Section */}
                                        <div className="col-lg-7">
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800 fs-6 d-flex justify-content-between align-items-center">
                                                    <span>Template Teks WhatsApp</span>
                                                    <span className="text-muted fs-8">Gunakan *teks* untuk tebal, _teks_ untuk miring</span>
                                                </label>
                                                <textarea
                                                    ref={waTextareaRef}
                                                    className="form-control form-control-solid font-monospace fs-7"
                                                    rows="14"
                                                    disabled={!canEdit}
                                                    value={data.whatsapp_body}
                                                    onChange={(e) => setData('whatsapp_body', e.target.value)}
                                                    placeholder="Tulis pesan WhatsApp di sini..."
                                                ></textarea>
                                                {errors.whatsapp_body && <div className="text-danger fs-7 mt-1">{errors.whatsapp_body}</div>}
                                            </div>

                                            {/* Variable Chips */}
                                            <div className="border rounded p-3 bg-light">
                                                <div className="text-gray-700 fw-bold fs-7 mb-2 d-flex align-items-center">
                                                    <i className="ki-outline ki-code fs-5 text-primary me-2"></i>
                                                    Variabel Tersedia {canEdit ? '(Klik untuk Menempelkan)' : ''}:
                                                </div>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {activeTemplate.available_variables &&
                                                        Object.entries(activeTemplate.available_variables).map(([varKey, varDesc]) => (
                                                            <button
                                                                key={varKey}
                                                                type="button"
                                                                disabled={!canEdit}
                                                                className="btn btn-xs btn-light-primary py-1 px-2 fw-semibold text-start"
                                                                onClick={() => insertVariable(varKey)}
                                                                title={`Klik untuk menyisipkan ${varKey}`}
                                                            >
                                                                <code>{varKey}</code>
                                                                <span className="text-muted ms-1 fs-9">({varDesc})</span>
                                                            </button>
                                                        ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Phone Chat Preview */}
                                        <div className="col-lg-5">
                                            <div className="card border border-2 border-gray-300 shadow-sm rounded-4 overflow-hidden h-100 bg-light">
                                                <div className="p-3 bg-success text-white d-flex align-items-center">
                                                    <div className="symbol symbol-35px me-3">
                                                        <div className="symbol-label bg-white text-success fw-bold">{appInitials}</div>
                                                    </div>
                                                    <div>
                                                        <div className="fw-bold fs-7">{currentAppName} Notifier</div>
                                                        <div className="fs-9 text-white-50">Online • Saluran Resmi</div>
                                                    </div>
                                                </div>

                                                <div
                                                    className="p-3 flex-grow-1 overflow-auto"
                                                    style={{
                                                        backgroundColor: '#e5ddd5',
                                                        backgroundImage: 'radial-gradient(#d4cbbe 1px, transparent 1px)',
                                                        backgroundSize: '16px 16px',
                                                        minHeight: '320px',
                                                    }}
                                                >
                                                    <div className="d-flex justify-content-center mb-3">
                                                        <span className="badge bg-white text-dark shadow-sm fs-9 fw-semibold px-2 py-1">
                                                            HARI INI
                                                        </span>
                                                    </div>

                                                    <div className="d-flex justify-content-start mb-2">
                                                        <div
                                                            className="bg-white rounded-3 p-3 shadow-sm"
                                                            style={{
                                                                maxWidth: '92%',
                                                                whiteSpace: 'pre-wrap',
                                                                fontSize: '12.5px',
                                                                lineHeight: '1.45',
                                                                color: '#111b21',
                                                            }}
                                                        >
                                                            {renderPreviewWhatsApp(data.whatsapp_body)}
                                                            <div className="text-end text-muted mt-1 fs-9">
                                                                11:38 <span className="text-primary ms-1">✓✓</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 2: EMAIL */}
                                {activeTab === 'email' && (
                                    <div className="row g-5">
                                        <div className="col-12 mb-2">
                                            <div className="d-flex align-items-center justify-content-between p-3 rounded bg-light-primary border border-primary">
                                                <div className="d-flex align-items-center">
                                                    <i className="ki-outline ki-sms fs-2x text-primary me-3"></i>
                                                    <div>
                                                        <div className="fw-bold text-gray-900 fs-6">Kirim Notifikasi via Email</div>
                                                        <div className="text-muted fs-8">Donatur/pengguna akan menerima surat resmi ini melalui alamat email.</div>
                                                    </div>
                                                </div>
                                                <div className="form-check form-switch form-check-custom form-check-primary form-check-solid">
                                                    <input
                                                        className="form-check-input h-25px w-45px cursor-pointer"
                                                        type="checkbox"
                                                        disabled={!canEdit}
                                                        checked={data.is_email_enabled}
                                                        onChange={(e) => setData('is_email_enabled', e.target.checked)}
                                                        id="modal_email_switch"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="col-lg-7">
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800 fs-6">
                                                    Subjek Email
                                                </label>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-solid"
                                                    disabled={!canEdit}
                                                    value={data.email_subject}
                                                    onChange={(e) => setData('email_subject', e.target.value)}
                                                    placeholder="Contoh: [Invoice] Pembayaran Donasi..."
                                                />
                                                {errors.email_subject && <div className="text-danger fs-7 mt-1">{errors.email_subject}</div>}
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800 fs-6 d-flex justify-content-between align-items-center">
                                                    <span>Konten Email (Template)</span>
                                                    <span className="text-muted fs-8">Mendukung tag HTML & variabel</span>
                                                </label>
                                                <textarea
                                                    ref={emailTextareaRef}
                                                    className="form-control form-control-solid font-monospace fs-7"
                                                    rows="14"
                                                    disabled={!canEdit}
                                                    value={data.email_body}
                                                    onChange={(e) => setData('email_body', e.target.value)}
                                                    placeholder="Tulis struktur template email..."
                                                ></textarea>
                                                {errors.email_body && <div className="text-danger fs-7 mt-1">{errors.email_body}</div>}
                                            </div>

                                            {/* Variable Chips */}
                                            <div className="border rounded p-3 bg-light">
                                                <div className="text-gray-700 fw-bold fs-7 mb-2 d-flex align-items-center">
                                                    <i className="ki-outline ki-code fs-5 text-primary me-2"></i>
                                                    Variabel Tersedia:
                                                </div>
                                                <div className="d-flex flex-wrap gap-2">
                                                    {activeTemplate.available_variables &&
                                                        Object.entries(activeTemplate.available_variables).map(([varKey, varDesc]) => (
                                                            <button
                                                                key={varKey}
                                                                type="button"
                                                                disabled={!canEdit}
                                                                className="btn btn-xs btn-light-info py-1 px-2 fw-semibold text-start"
                                                                onClick={() => insertVariable(varKey)}
                                                                title={`Klik untuk menyisipkan ${varKey}`}
                                                            >
                                                                <code>{varKey}</code>
                                                                <span className="text-muted ms-1 fs-9">({varDesc})</span>
                                                            </button>
                                                        ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Email Client Preview (emails.layout structure) */}
                                        <div className="col-lg-5">
                                            <div className="card border border-2 border-gray-300 shadow-sm rounded-3 overflow-hidden h-100 bg-light">
                                                <div className="p-3 bg-white border-bottom">
                                                    <div className="fs-8 text-muted">Dari: <strong>{sampleEmail}</strong></div>
                                                    <div className="fs-8 text-muted">Kepada: <strong>ahmad.fauzi@example.com</strong></div>
                                                    <div className="fs-7 fw-bold text-gray-900 mt-1">
                                                        Subjek: {renderPreviewWhatsApp(data.email_subject || '(Tanpa Subjek)')}
                                                    </div>
                                                </div>
                                                <div className="p-3 flex-grow-1 overflow-auto" style={{ maxHeight: '520px', backgroundColor: '#f1f5f9' }}>
                                                    <div className="shadow-sm rounded-3 overflow-hidden bg-white mx-auto" style={{ maxWidth: '480px' }}>
                                                        {/* Header */}
                                                        <div className="px-4 py-3 bg-white border-bottom d-flex justify-content-between align-items-center">
                                                            <div className="d-flex align-items-center">
                                                                <span className="badge badge-light-primary fw-bolder fs-8 px-2 py-1 me-2">{appInitials}</span>
                                                                <span className="fw-bolder fs-7 text-gray-800">{currentAppName}</span>
                                                            </div>
                                                            <span className="badge badge-light-secondary fs-9 px-2 py-1 text-truncate" style={{ maxWidth: '160px' }}>
                                                                {activeTemplate.name}
                                                            </span>
                                                        </div>
                                                        {/* Content Body */}
                                                        <div
                                                            className="p-4"
                                                            style={{ backgroundColor: '#f8fafc', fontSize: '13px', lineHeight: '1.6' }}
                                                            dangerouslySetInnerHTML={{
                                                                __html: renderPreviewWhatsApp(data.email_body || '<p class="text-muted">Konten email kosong.</p>'),
                                                            }}
                                                        />
                                                        {/* Footer Metronic Style */}
                                                        <div className="p-3 text-center" style={{ backgroundColor: '#181c32', color: '#7e8299' }}>
                                                            <div className="d-flex justify-content-center gap-2 mb-2">
                                                                <span className="badge bg-white bg-opacity-10 p-1 rounded-2" style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                    <i className="ki-outline ki-facebook fs-6 text-white"></i>
                                                                </span>
                                                                <span className="badge bg-white bg-opacity-10 p-1 rounded-2" style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                    <i className="ki-outline ki-instagram fs-6 text-white"></i>
                                                                </span>
                                                                <span className="badge bg-white bg-opacity-10 p-1 rounded-2" style={{ width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                                                    <i className="ki-outline ki-whatsapp fs-6 text-white"></i>
                                                                </span>
                                                            </div>
                                                            <div className="fs-9 text-muted">&copy; {new Date().getFullYear()} {currentAppName}. Semua hak dilindungi.</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* TAB 3: TEST SEND */}
                                {activeTab === 'test' && (
                                    <div className="row justify-content-center py-4">
                                        <div className="col-lg-8">
                                            <div className="card border border-warning bg-light-warning p-5 mb-5 rounded-3">
                                                <div className="d-flex align-items-center">
                                                    <i className="ki-outline ki-information-4 fs-2tx text-warning me-4"></i>
                                                    <div>
                                                        <h4 className="fw-bold text-gray-900 mb-1">Simulasi Pengujian Pesan</h4>
                                                        <div className="text-gray-700 fs-7">
                                                            Sistem akan membuat variabel tiruan (dummy data) dan memproses template pesan ini ke saluran pilihan Anda.
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800 fs-6">Pilih Saluran Uji Coba</label>
                                                <div className="d-flex gap-4">
                                                    <label className="d-flex align-items-center cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="test_channel"
                                                            className="form-check-input me-2"
                                                            checked={testChannel === 'whatsapp'}
                                                            onChange={() => setTestChannel('whatsapp')}
                                                        />
                                                        <span className="fw-semibold text-gray-800">
                                                            <i className="ki-outline ki-whatsapp text-success me-1"></i> WhatsApp
                                                        </span>
                                                    </label>
                                                    <label className="d-flex align-items-center cursor-pointer">
                                                        <input
                                                            type="radio"
                                                            name="test_channel"
                                                            className="form-check-input me-2"
                                                            checked={testChannel === 'email'}
                                                            onChange={() => setTestChannel('email')}
                                                        />
                                                        <span className="fw-semibold text-gray-800">
                                                            <i className="ki-outline ki-sms text-primary me-1"></i> Email
                                                        </span>
                                                    </label>
                                                </div>
                                            </div>

                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800 fs-6">
                                                    {testChannel === 'whatsapp' ? 'Nomor WhatsApp Penerima' : 'Alamat Email Penerima'}
                                                </label>
                                                <div className="input-group">
                                                    <input
                                                        type={testChannel === 'email' ? 'email' : 'text'}
                                                        className="form-control form-control-solid"
                                                        placeholder={testChannel === 'whatsapp' ? 'Contoh: 08123456789 atau 628123456789' : `Contoh: admin@${sampleDomain.replace(/:\d+$/, '')}`}
                                                        value={testRecipient}
                                                        onChange={(e) => setTestRecipient(e.target.value)}
                                                    />
                                                    <button
                                                        type="button"
                                                        className="btn btn-warning fw-bold px-5"
                                                        disabled={isTesting}
                                                        onClick={handleTestSend}
                                                    >
                                                        {isTesting ? (
                                                            <>
                                                                <span className="spinner-border spinner-border-sm me-2"></span> Mengirim...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <i className="ki-outline ki-send fs-4 me-1"></i> Kirim Uji Coba
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Test Result Box */}
                                            {testResult && (
                                                <div className={`card border ${testResult.status === 'success' ? 'border-success bg-light-success' : 'border-danger bg-light-danger'} p-4 rounded-3 mt-4`}>
                                                    <div className="d-flex align-items-center mb-2">
                                                        <i className={`ki-outline ${testResult.status === 'success' ? 'ki-check-circle text-success' : 'ki-cross-circle text-danger'} fs-2 me-2`}></i>
                                                        <span className="fw-bold fs-6">{testResult.message}</span>
                                                    </div>

                                                    {testResult.channel === 'email' && testResult.html_preview ? (
                                                        <div className="mt-3">
                                                            <div className="d-flex justify-content-between align-items-center mb-2">
                                                                <span className="fw-bold fs-7 text-gray-800">
                                                                    <i className="ki-outline ki-eye fs-5 text-primary me-1"></i> Pratinjau Tampilan Email (Layout):
                                                                </span>
                                                                {testResult.subject && (
                                                                    <span className="badge badge-light-primary fs-8">
                                                                        Subjek: {testResult.subject}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="border rounded-3 overflow-hidden bg-white shadow-sm" style={{ height: '480px' }}>
                                                                <iframe
                                                                    title="Email Preview"
                                                                    srcDoc={testResult.html_preview}
                                                                    className="w-100 h-100 border-0"
                                                                />
                                                            </div>
                                                        </div>
                                                    ) : testResult.preview ? (
                                                        <div className="bg-white p-3 rounded border font-monospace fs-8 text-dark mt-2" style={{ whiteSpace: 'pre-wrap' }}>
                                                            {testResult.subject && <div className="fw-bold mb-2">Subject: {testResult.subject}</div>}
                                                            {testResult.preview}
                                                        </div>
                                                    ) : null}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            <div className="modal-footer justify-content-between border-top py-4 px-6">
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={() => setShowEditModal(false)}
                                >
                                    Tutup
                                </button>
                                {canEdit && (
                                    <button
                                        type="button"
                                        className="btn btn-primary fw-bold px-6"
                                        disabled={processing}
                                        onClick={handleSaveTemplate}
                                    >
                                        {processing ? (
                                            <>
                                                <span className="spinner-border spinner-border-sm me-2"></span> Menyimpan...
                                            </>
                                        ) : (
                                            <>
                                                <i className="ki-outline ki-check fs-4 me-1"></i> Simpan Pengaturan
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
