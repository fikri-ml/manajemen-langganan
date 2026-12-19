import React, { useState, useMemo } from 'react';
import { useForm } from '@inertiajs/react';

const DEFAULT_SCHEDULES = [
    {
        id: 'sch_1',
        day_range: 'Senin - Kamis',
        start_time: '08:00',
        end_time: '16:30',
        timezone: 'WIB',
        status: 'open',
        note: '',
    },
    {
        id: 'sch_2',
        day_range: 'Jumat',
        start_time: '08:00',
        end_time: '16:00',
        timezone: 'WIB',
        status: 'open',
        note: 'Istirahat Shalat Jumat 11.30 - 13.00 WIB',
    },
    {
        id: 'sch_3',
        day_range: 'Sabtu',
        start_time: '08:00',
        end_time: '13:00',
        timezone: 'WIB',
        status: 'limited',
        note: 'Layanan Support Teknis & Billing Terbatas',
    },
    {
        id: 'sch_4',
        day_range: 'Ahad & Libur Nasional',
        start_time: '',
        end_time: '',
        timezone: 'WIB',
        status: 'closed',
        note: 'Tutup (Layanan Online via WhatsApp Tetap Aktif)',
    },
];

// Helper to generate a concise summary string from schedules
const generateOfficeHoursSummary = (schedules) => {
    if (!Array.isArray(schedules) || schedules.length === 0) {
        return 'Senin - Jumat, 08.00 - 17.00 WIB';
    }

    const parts = [];
    schedules.forEach((sch) => {
        const day = (sch.day_range || '').trim();
        if (!day) return;

        if (sch.status === 'closed') {
            parts.push(`${day}: Tutup`);
        } else if (sch.start_time && sch.end_time) {
            const tz = sch.timezone ? ` ${sch.timezone}` : ' WIB';
            parts.push(`${day}: ${sch.start_time} - ${sch.end_time}${tz}`);
        }
    });

    return parts.length > 0 ? parts.join(' | ') : 'Senin - Jumat, 08.00 - 17.00 WIB';
};

const DAY_PRESET_SUGGESTIONS = [
    'Senin - Kamis',
    'Senin - Jumat',
    'Jumat',
    'Sabtu',
    'Ahad',
    'Weekend (Sabtu - Ahad)',
    'Ahad & Libur Nasional',
];

export default function ContactTab({
    organizationSettings = {},
    canEdit = false,
}) {
    const [showModal, setShowModal] = useState(false);

    // Initial schedules from settings or fallback
    const initialSchedules = useMemo(() => {
        const fromSettings = organizationSettings.org_office_schedules;
        if (Array.isArray(fromSettings) && fromSettings.length > 0) {
            return fromSettings;
        }
        return DEFAULT_SCHEDULES;
    }, [organizationSettings.org_office_schedules]);

    const form = useForm({
        org_email: organizationSettings.org_email || 'billing@subsengine.id',
        org_phone: organizationSettings.org_phone || '(024) 87654321',
        org_whatsapp_cs: organizationSettings.org_whatsapp_cs || '081234567890',
        org_address: organizationSettings.org_address || 'Jl. Pemuda No. 108, Sekayu, Kec. Semarang Tengah',
        org_city: organizationSettings.org_city || 'Kota Semarang',
        org_province: organizationSettings.org_province || 'Jawa Tengah',
        org_postal_code: organizationSettings.org_postal_code || '50132',
        org_maps_url: organizationSettings.org_maps_url || 'https://maps.google.com',
        org_office_hours: organizationSettings.org_office_hours || generateOfficeHoursSummary(initialSchedules),
        org_office_schedules: initialSchedules,
    });

    const handleOpenModal = () => {
        const currentSchedules = Array.isArray(organizationSettings.org_office_schedules) && organizationSettings.org_office_schedules.length > 0
            ? organizationSettings.org_office_schedules
            : DEFAULT_SCHEDULES;

        form.setData({
            org_email: organizationSettings.org_email || '',
            org_phone: organizationSettings.org_phone || '',
            org_whatsapp_cs: organizationSettings.org_whatsapp_cs || '',
            org_address: organizationSettings.org_address || '',
            org_city: organizationSettings.org_city || '',
            org_province: organizationSettings.org_province || '',
            org_postal_code: organizationSettings.org_postal_code || '',
            org_maps_url: organizationSettings.org_maps_url || '',
            org_office_hours: organizationSettings.org_office_hours || generateOfficeHoursSummary(currentSchedules),
            org_office_schedules: currentSchedules,
        });
        setShowModal(true);
    };

    // ----------------------------------------------------
    // DYNAMIC SCHEDULE HANDLERS (IN MODAL)
    // ----------------------------------------------------
    const handleAddSchedule = () => {
        const newSchedule = {
            id: 'sch_' + Date.now(),
            day_range: '',
            start_time: '08:00',
            end_time: '16:00',
            timezone: 'WIB',
            status: 'open',
            note: '',
        };
        const updated = [...form.data.org_office_schedules, newSchedule];
        form.setData((prev) => ({
            ...prev,
            org_office_schedules: updated,
            org_office_hours: generateOfficeHoursSummary(updated),
        }));
    };

    const handleRemoveSchedule = (index) => {
        const updated = form.data.org_office_schedules.filter((_, idx) => idx !== index);
        form.setData((prev) => ({
            ...prev,
            org_office_schedules: updated,
            org_office_hours: generateOfficeHoursSummary(updated),
        }));
    };

    const handleScheduleChange = (index, field, value) => {
        const updated = form.data.org_office_schedules.map((item, idx) => {
            if (idx === index) {
                const copy = { ...item, [field]: value };
                if (field === 'status' && value === 'closed') {
                    copy.start_time = '';
                    copy.end_time = '';
                } else if (field === 'status' && (value === 'open' || value === 'limited') && !copy.start_time) {
                    copy.start_time = '08:00';
                    copy.end_time = '16:00';
                }
                return copy;
            }
            return item;
        });

        form.setData((prev) => ({
            ...prev,
            org_office_schedules: updated,
            org_office_hours: generateOfficeHoursSummary(updated),
        }));
    };

    const handleApplyPreset = (presetType) => {
        let presetSchedules = [];
        if (presetType === '5_DAYS') {
            presetSchedules = [
                { id: 'sch_1', day_range: 'Senin - Kamis', start_time: '08:00', end_time: '16:30', timezone: 'WIB', status: 'open', note: '' },
                { id: 'sch_2', day_range: 'Jumat', start_time: '08:00', end_time: '16:00', timezone: 'WIB', status: 'open', note: 'Istirahat Jumat 11.30 - 13.00 WIB' },
                { id: 'sch_3', day_range: 'Sabtu - Ahad', start_time: '', end_time: '', timezone: 'WIB', status: 'closed', note: 'Libur Akhir Pekan (CS Online Aktif)' },
            ];
        } else if (presetType === '6_DAYS') {
            presetSchedules = [
                { id: 'sch_1', day_range: 'Senin - Kamis', start_time: '08:00', end_time: '16:30', timezone: 'WIB', status: 'open', note: '' },
                { id: 'sch_2', day_range: 'Jumat', start_time: '08:00', end_time: '16:00', timezone: 'WIB', status: 'open', note: 'Istirahat Jumat 11.30 - 13.00 WIB' },
                { id: 'sch_3', day_range: 'Sabtu', start_time: '08:00', end_time: '13:00', timezone: 'WIB', status: 'limited', note: 'Layanan Terbatas' },
                { id: 'sch_4', day_range: 'Ahad & Libur Nasional', start_time: '', end_time: '', timezone: 'WIB', status: 'closed', note: 'Tutup' },
            ];
        } else if (presetType === 'EVERYDAY') {
            presetSchedules = [
                { id: 'sch_1', day_range: 'Senin - Ahad', start_time: '08:00', end_time: '20:00', timezone: 'WIB', status: 'open', note: 'Buka Setiap Hari' },
            ];
        }

        form.setData((prev) => ({
            ...prev,
            org_office_schedules: presetSchedules,
            org_office_hours: generateOfficeHoursSummary(presetSchedules),
        }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        form.put('/dns-admin/settings/contact', {
            preserveScroll: true,
            onSuccess: () => {
                setShowModal(false);
                window.toastr?.success('Kontak & Jam Layanan Operasional berhasil disimpan.');
            },
            onError: (errs) => {
                const first = Object.values(errs || {})[0];
                if (first && window.toastr) {
                    window.toastr.error(first);
                }
            },
        });
    };

    const displaySchedules = useMemo(() => {
        if (Array.isArray(organizationSettings.org_office_schedules) && organizationSettings.org_office_schedules.length > 0) {
            return organizationSettings.org_office_schedules;
        }
        return DEFAULT_SCHEDULES;
    }, [organizationSettings.org_office_schedules]);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'open':
                return <span className="badge badge-light-success fw-bold fs-9">Buka</span>;
            case 'limited':
                return <span className="badge badge-light-warning fw-bold fs-9">Layanan Terbatas</span>;
            case 'closed':
                return <span className="badge badge-light-danger fw-bold fs-9">Tutup</span>;
            default:
                return <span className="badge badge-light-secondary fw-bold fs-9">Buka</span>;
        }
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-geolocation text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Kontak Resmi & Alamat Markaz
                            </h3>
                            <span className="text-muted fs-8">
                                Informasi narahubung klien & billing, WhatsApp CS, telepon, alamat fisik kantor pusat, dan jam layanan operasional
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <button
                            type="button"
                            onClick={handleOpenModal}
                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                        >
                            <span>Edit Kontak & Jam Layanan</span>
                            <i className="ki-outline ki-notepad-edit fs-5"></i>
                        </button>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* Quick Contacts Bar */}
                    <div className="row g-4 mb-6">
                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light d-flex align-items-center gap-3">
                                <div className="symbol symbol-40px bg-light-success rounded d-flex align-items-center justify-content-center flex-shrink-0">
                                    <i className="ki-outline ki-whatsapp text-success fs-2"></i>
                                </div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">WhatsApp Layanan Klien</span>
                                    <a
                                        href={`https://wa.me/${(organizationSettings.org_whatsapp_cs || '').replace(/\D/g, '')}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-gray-900 fw-bold fs-7 font-monospace text-hover-primary text-truncate d-block"
                                    >
                                        {organizationSettings.org_whatsapp_cs || '-'}
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light d-flex align-items-center gap-3">
                                <div className="symbol symbol-40px bg-light-primary rounded d-flex align-items-center justify-content-center flex-shrink-0">
                                    <i className="ki-outline ki-sms text-primary fs-2"></i>
                                </div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Email Korespondensi</span>
                                    <a
                                        href={`mailto:${organizationSettings.org_email || ''}`}
                                        className="text-gray-900 fw-bold fs-7 text-hover-primary text-truncate d-block"
                                    >
                                        {organizationSettings.org_email || '-'}
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="p-4 border rounded-3 bg-light d-flex align-items-center gap-3">
                                <div className="symbol symbol-40px bg-light-info rounded d-flex align-items-center justify-content-center flex-shrink-0">
                                    <i className="ki-outline ki-phone text-info fs-2"></i>
                                </div>
                                <div className="overflow-hidden">
                                    <span className="text-muted fs-9 d-block fw-semibold">Telepon Kantor</span>
                                    <span className="text-gray-900 fw-bold fs-7 font-monospace text-truncate d-block">
                                        {organizationSettings.org_phone || '-'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Address & Dynamic Office Hours Overview */}
                    <div className="row g-6 mb-4">
                        {/* Kolom Kiri: Alamat & Peta */}
                        <div className="col-12 col-md-6">
                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Alamat Lengkap Kantor Pusat / Markaz</div>
                            <div className="text-gray-900 fw-medium fs-6 bg-light p-4 rounded-3 border mb-4">
                                {organizationSettings.org_address || '-'}
                            </div>

                            <div className="row g-4 mb-4">
                                <div className="col-4">
                                    <div className="text-gray-600 fw-semibold fs-8 mb-1">Kota / Kabupaten</div>
                                    <div className="text-gray-900 fw-bold fs-7">{organizationSettings.org_city || '-'}</div>
                                </div>
                                <div className="col-4">
                                    <div className="text-gray-600 fw-semibold fs-8 mb-1">Provinsi</div>
                                    <div className="text-gray-900 fw-bold fs-7">{organizationSettings.org_province || '-'}</div>
                                </div>
                                <div className="col-4">
                                    <div className="text-gray-600 fw-semibold fs-8 mb-1">Kode Pos</div>
                                    <div className="text-gray-900 fw-bold fs-7 font-monospace">{organizationSettings.org_postal_code || '-'}</div>
                                </div>
                            </div>

                            <div className="text-gray-600 fw-semibold fs-7 mb-1">Peta Lokasi Google Maps</div>
                            <div className="p-3 border rounded-3 bg-light">
                                {organizationSettings.org_maps_url ? (
                                    <a
                                        href={organizationSettings.org_maps_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-sm btn-light-primary fw-bold w-100 d-flex align-items-center justify-content-center gap-2"
                                    >
                                        <i className="ki-outline ki-map fs-5"></i>
                                        <span>Buka di Google Maps</span>
                                    </a>
                                ) : (
                                    <span className="text-muted fs-8">Tautan Google Maps belum disetel</span>
                                )}
                            </div>
                        </div>

                        {/* Kolom Kanan: Jam Layanan Operasional Dinamis */}
                        <div className="col-12 col-md-6">
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <div className="text-gray-800 fw-bolder fs-6 d-flex align-items-center gap-2">
                                    <i className="ki-outline ki-time text-primary fs-4"></i>
                                    <span>Jam Layanan Operasional</span>
                                </div>
                                <span className="badge badge-light-primary fw-bold fs-9">
                                    {displaySchedules.length} Jadwal Dikonfigurasi
                                </span>
                            </div>

                            {/* List Jadwal Operasional Dinamis */}
                            <div className="border rounded-3 p-4 bg-white shadow-xs mb-3">
                                <div className="d-flex flex-column gap-3">
                                    {displaySchedules.map((item, idx) => (
                                        <div
                                            key={item.id || idx}
                                            className={`p-3 rounded-2 border ${item.status === 'closed' ? 'bg-light-subtle border-gray-200' : 'bg-light border-gray-200'}`}
                                        >
                                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-1">
                                                <div className="d-flex align-items-center gap-2">
                                                    <i className="ki-outline ki-calendar text-gray-500 fs-7"></i>
                                                    <strong className="text-gray-900 fs-7">{item.day_range}</strong>
                                                </div>
                                                {getStatusBadge(item.status)}
                                            </div>

                                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                                                {item.status !== 'closed' && item.start_time ? (
                                                    <span className="text-primary fw-bold font-monospace fs-7">
                                                        {item.start_time} - {item.end_time} {item.timezone || 'WIB'}
                                                    </span>
                                                ) : (
                                                    <span className="text-muted fs-8 fst-italic">Kantor Tutup</span>
                                                )}
                                            </div>

                                            {item.note && (
                                                <span className="text-muted fs-8 d-block mt-1">
                                                    <i className="ki-outline ki-information-2 text-gray-500 fs-8 me-1"></i>
                                                    {item.note}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Ringkasan Format Teks */}
                                <div className="mt-3 pt-3 border-top d-flex align-items-start gap-2 text-muted fs-9">
                                    <i className="ki-outline ki-document text-gray-500 fs-6 mt-1 flex-shrink-0"></i>
                                    <div>
                                        <strong className="text-gray-700">Ringkasan Website & Kuitansi:</strong>
                                        <p className="mb-0 text-gray-800">{organizationSettings.org_office_hours || generateOfficeHoursSummary(displaySchedules)}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-footer border-0 pt-0 pb-6 px-6 px-lg-8">
                    <div className="d-flex align-items-center gap-2 text-muted fs-7">
                        <i className="ki-outline ki-information-2 fs-5 text-gray-500"></i>
                        <span>
                            Informasi kontak dan jam layanan operasional tampil pada footer website, halaman hubungi kami, dan notifikasi tagihan & aktivasi lisensi.
                        </span>
                    </div>
                </div>
            </div>

            {/* ==================================================== */}
            {/* MODAL EDIT KONTAK & JAM LAYANAN OPERASIONAL DINAMIS */}
            {/* ==================================================== */}
            {showModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-xl">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-geolocation text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Kontak & Jam Layanan Operasional
                                        </h4>
                                        <span className="text-muted fs-8">Perbarui data narahubung kantor serta sesuaikan perbedaan jadwal jam buka operasional</span>
                                    </div>
                                </div>
                                <button type="button" className="btn-close" onClick={() => setShowModal(false)} aria-label="Close"></button>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className="modal-body px-6 py-5" style={{ maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
                                    {/* Section Kontak Utama */}
                                    <span className="fw-bolder fs-7 text-gray-900 mb-3 d-block">Kontak Narahubung Klien</span>
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Email Resmi Platform</label>
                                            <input
                                                type="email"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_email}
                                                onChange={(e) => form.setData('org_email', e.target.value)}
                                                placeholder="billing@subsengine.id"
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">WhatsApp CS Klien</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                value={form.data.org_whatsapp_cs}
                                                onChange={(e) => form.setData('org_whatsapp_cs', e.target.value)}
                                                placeholder="081234567890"
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Telepon Kantor / Sekretariat</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_phone}
                                                onChange={(e) => form.setData('org_phone', e.target.value)}
                                                placeholder="(024) 87654321"
                                            />
                                        </div>
                                    </div>

                                    {/* Section Alamat */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Alamat Lengkap Kantor Pusat / Markaz</label>
                                        <textarea
                                            className="form-control form-control-solid fs-7"
                                            rows="2"
                                            value={form.data.org_address}
                                            onChange={(e) => form.setData('org_address', e.target.value)}
                                            placeholder="Nama jalan, gedung, nomor kantor, RT/RW, kelurahan, kecamatan"
                                        ></textarea>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Kota / Kabupaten</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_city}
                                                onChange={(e) => form.setData('org_city', e.target.value)}
                                                placeholder="Kota Semarang"
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Provinsi</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={form.data.org_province}
                                                onChange={(e) => form.setData('org_province', e.target.value)}
                                                placeholder="Jawa Tengah"
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label className="form-label fw-bold fs-7">Kode Pos</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7 font-monospace"
                                                value={form.data.org_postal_code}
                                                onChange={(e) => form.setData('org_postal_code', e.target.value)}
                                                placeholder="50132"
                                            />
                                        </div>

                                        <div className="col-12">
                                            <label className="form-label fw-bold fs-7">Tautan Google Maps</label>
                                            <input
                                                type="url"
                                                className="form-control form-control-solid fs-7"
                                                placeholder="https://maps.google.com/?q=..."
                                                value={form.data.org_maps_url}
                                                onChange={(e) => form.setData('org_maps_url', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="separator my-6"></div>

                                    {/* ==================================================== */}
                                    {/* SECTION: JADWAL JAM LAYANAN OPERASIONAL DINAMIS */}
                                    {/* ==================================================== */}
                                    <div className="mb-4">
                                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
                                            <div>
                                                <span className="fw-bolder fs-6 text-gray-900 d-block">
                                                    <i className="ki-outline ki-time text-primary fs-5 me-1"></i>
                                                    Jadwal Jam Layanan Operasional Dinamis
                                                </span>
                                                <span className="text-muted fs-8">
                                                    Tentukan jadwal jam buka/tutup yang berbeda untuk masing-masing hari (misal perbedaan jam hari Jumat atau akhir pekan)
                                                </span>
                                            </div>

                                            <div className="d-flex align-items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleApplyPreset('5_DAYS')}
                                                    className="btn btn-xs btn-light-info fw-bold"
                                                    title="Pasang preset 5 hari kerja"
                                                >
                                                    Preset 5 Hari
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleApplyPreset('6_DAYS')}
                                                    className="btn btn-xs btn-light-info fw-bold"
                                                    title="Pasang preset 6 hari kerja (+Sabtu)"
                                                >
                                                    Preset 6 Hari
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleAddSchedule}
                                                    className="btn btn-sm btn-primary fw-bold"
                                                >
                                                    <i className="ki-outline ki-plus fs-5 me-1"></i>
                                                    Tambah Jadwal Hari
                                                </button>
                                            </div>
                                        </div>

                                        {/* Dynamic Schedule Rows List */}
                                        <div className="d-flex flex-column gap-3 mb-4">
                                            {form.data.org_office_schedules.map((sch, index) => (
                                                <div key={sch.id || index} className="p-4 rounded-3 border bg-light position-relative">
                                                    <div className="row g-3 align-items-center">
                                                        {/* Hari / Rentang Hari */}
                                                        <div className="col-12 col-md-4">
                                                            <label className="form-label fw-bold fs-8 text-gray-700 mb-1">
                                                                Kelompok Hari
                                                            </label>
                                                            <input
                                                                type="text"
                                                                className="form-control form-control-sm form-control-solid fs-7 fw-semibold"
                                                                placeholder="Misal: Senin - Kamis / Jumat / Sabtu"
                                                                value={sch.day_range}
                                                                onChange={(e) => handleScheduleChange(index, 'day_range', e.target.value)}
                                                                required
                                                            />
                                                            {/* Quick Suggestion Pills */}
                                                            <div className="d-flex align-items-center gap-1 flex-wrap mt-1">
                                                                {DAY_PRESET_SUGGESTIONS.slice(0, 4).map((p) => (
                                                                    <button
                                                                        key={p}
                                                                        type="button"
                                                                        onClick={() => handleScheduleChange(index, 'day_range', p)}
                                                                        className="btn btn-xs py-0 px-2 btn-light text-muted fs-9"
                                                                    >
                                                                        {p}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        {/* Status Operasional */}
                                                        <div className="col-6 col-md-2">
                                                            <label className="form-label fw-bold fs-8 text-gray-700 mb-1">Status</label>
                                                            <select
                                                                className="form-select form-select-sm form-select-solid fs-8"
                                                                value={sch.status || 'open'}
                                                                onChange={(e) => handleScheduleChange(index, 'status', e.target.value)}
                                                            >
                                                                <option value="open">Buka Penuh</option>
                                                                <option value="limited">Layanan Terbatas</option>
                                                                <option value="closed">Tutup / Libur</option>
                                                            </select>
                                                        </div>

                                                        {/* Jam Buka & Jam Tutup */}
                                                        <div className="col-6 col-md-3">
                                                            <label className="form-label fw-bold fs-8 text-gray-700 mb-1">Jam Operasional</label>
                                                            {sch.status !== 'closed' ? (
                                                                <div className="d-flex align-items-center gap-1">
                                                                    <input
                                                                        type="time"
                                                                        className="form-control form-control-sm form-control-solid fs-8 px-2"
                                                                        value={sch.start_time || '08:00'}
                                                                        onChange={(e) => handleScheduleChange(index, 'start_time', e.target.value)}
                                                                    />
                                                                    <span className="text-gray-500 fs-8">-</span>
                                                                    <input
                                                                        type="time"
                                                                        className="form-control form-control-sm form-control-solid fs-8 px-2"
                                                                        value={sch.end_time || '16:00'}
                                                                        onChange={(e) => handleScheduleChange(index, 'end_time', e.target.value)}
                                                                    />
                                                                </div>
                                                            ) : (
                                                                <span className="form-control form-control-sm form-control-solid fs-8 text-danger fst-italic">
                                                                    Tutup Sepanjang Hari
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* Zona Waktu */}
                                                        <div className="col-4 col-md-1">
                                                            <label className="form-label fw-bold fs-8 text-gray-700 mb-1">Zona</label>
                                                            <select
                                                                className="form-select form-select-sm form-select-solid fs-8 px-1"
                                                                value={sch.timezone || 'WIB'}
                                                                onChange={(e) => handleScheduleChange(index, 'timezone', e.target.value)}
                                                                disabled={sch.status === 'closed'}
                                                            >
                                                                <option value="WIB">WIB</option>
                                                                <option value="WITA">WITA</option>
                                                                <option value="WIT">WIT</option>
                                                            </select>
                                                        </div>

                                                        {/* Action Hapus */}
                                                        <div className="col-8 col-md-2 d-flex align-items-end justify-content-end">
                                                            {form.data.org_office_schedules.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveSchedule(index)}
                                                                    className="btn btn-sm btn-light-danger fw-bold d-flex align-items-center gap-1"
                                                                    title="Hapus baris jadwal ini"
                                                                >
                                                                    <i className="ki-outline ki-trash fs-5"></i>
                                                                    <span>Hapus</span>
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Catatan Tambahan (Baris bawah) */}
                                                        <div className="col-12 mt-1">
                                                            <input
                                                                type="text"
                                                                className="form-control form-control-sm form-control-solid fs-8"
                                                                placeholder="Catatan opsional (misal: Istirahat Shalat Jumat 11.30 - 13.00 WIB atau Layanan Online Aktif)"
                                                                value={sch.note || ''}
                                                                onChange={(e) => handleScheduleChange(index, 'note', e.target.value)}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Ringkasan Jam Layanan Operasional */}
                                        <div className="p-3 bg-white border rounded-3">
                                            <div className="d-flex align-items-center justify-content-between mb-1">
                                                <label className="form-label fw-bold fs-8 text-gray-800 mb-0">
                                                    Format Ringkasan Jam Operasional (Ditampilkan pada Footer & Kuitansi)
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => form.setData('org_office_hours', generateOfficeHoursSummary(form.data.org_office_schedules))}
                                                    className="btn btn-xs btn-link text-primary p-0"
                                                >
                                                    <i className="ki-outline ki-arrows-circle fs-8 me-1"></i>
                                                    Sinkronkan Ulang dari Jadwal
                                                </button>
                                            </div>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid form-control-sm fs-8"
                                                value={form.data.org_office_hours}
                                                onChange={(e) => form.setData('org_office_hours', e.target.value)}
                                                placeholder="Senin - Kamis: 08.00 - 16.30 WIB | Jumat: 08.00 - 16.00 WIB"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-5" disabled={form.processing}>
                                        {form.processing ? 'Menyimpan...' : 'Simpan Kontak & Jam Layanan'}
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
