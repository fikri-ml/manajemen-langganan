import React, { useState, useRef, useMemo } from 'react';
import { useForm, router } from '@inertiajs/react';
import { optimizeImageBeforeUpload, validateFileSize } from '@/Utils/imageOptimizer';

// Helper to resolve storage path or external URL
const getImageSrc = (path) => {
    if (!path || typeof path !== 'string') return null;
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
        return path;
    }
    return path.startsWith('/') ? path : '/storage/' + path;
};

// Helper for initials fallback avatar
const getInitials = (name) => {
    if (!name) return 'O';
    const clean = name.replace(/(Dr\.|Prof\.|H\.|KH\.|Hj\.|Ir\.|Lc\.|MA|M\.Ag|M\.E\.I|M\.Si|MBA|SE|SH|S\.Kom|S\.Pd)/gi, '').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0]?.[0] || 'O').toUpperCase();
};

const PRESET_CATEGORIES = [
    'Direksi & Manajemen',
    'Tim Teknis & Infrastruktur',
    'Operasional',
    'Manajemen Pelaksana',
];

export default function OfficialsTab({
    organizationSettings = {},
    canEdit = false,
}) {
    // ----------------------------------------------------
    // 1. DATA PENGURUS DINAMIS
    // ----------------------------------------------------
    const officialsList = useMemo(() => {
        const list = organizationSettings.org_officials;
        if (Array.isArray(list) && list.length > 0) {
            return list;
        }
        return [
            {
                id: 'off_pembina',
                name: organizationSettings.org_advisor_name || 'Prof. Dr. KH. Abdullah Mansur, MA',
                position: 'Ketua Direksi & Manajemen',
                category: 'Direksi & Manajemen',
                photo: null,
                order: 1,
            },
            {
                id: 'off_dps',
                name: organizationSettings.org_sharia_advisor || 'Dr. H. Muhammad Zulkarnain, Lc., MA',
                position: 'Tim Teknis & Infrastruktur',
                category: 'Tim Teknis & Infrastruktur',
                photo: null,
                order: 2,
            },
            {
                id: 'off_ketua',
                name: organizationSettings.org_leader_name || 'H. Ahmad Syarifuddin, M.E.I',
                position: organizationSettings.org_leader_title || 'Chief Executive Officer',
                category: 'Operasional',
                photo: null,
                order: 3,
            },
        ];
    }, [
        organizationSettings.org_officials,
        organizationSettings.org_advisor_name,
        organizationSettings.org_sharia_advisor,
        organizationSettings.org_leader_name,
        organizationSettings.org_leader_title,
    ]);

    // Active Category Filter for Officials Grid
    const [selectedCategory, setSelectedCategory] = useState('ALL');

    const availableCategories = useMemo(() => {
        const set = new Set();
        officialsList.forEach((item) => {
            if (item.category) set.add(item.category);
        });
        return Array.from(set);
    }, [officialsList]);

    const filteredOfficials = useMemo(() => {
        if (selectedCategory === 'ALL') return officialsList;
        return officialsList.filter((item) => item.category === selectedCategory);
    }, [officialsList, selectedCategory]);

    // ----------------------------------------------------
    // 2. MODAL FORM PENGURUS (TAMBAH / EDIT + UPLOAD FOTO)
    // ----------------------------------------------------
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [isEditingMember, setIsEditingMember] = useState(false);
    const [isMemberOptimizing, setIsMemberOptimizing] = useState(false);
    const [memberPhotoPreview, setMemberPhotoPreview] = useState(null);
    const memberPhotoInputRef = useRef(null);

    const memberForm = useForm({
        id: '',
        name: '',
        position: '',
        category: 'Operasional',
        order: 1,
        photo: null,
        photo_file: null,
        remove_photo: false,
        is_signatory: false,
    });

    const handleOpenAddMemberModal = () => {
        setIsEditingMember(false);
        memberForm.clearErrors();
        memberForm.setData({
            id: '',
            name: '',
            position: '',
            category: 'Operasional',
            order: officialsList.length + 1,
            photo: null,
            photo_file: null,
            remove_photo: false,
            is_signatory: false,
        });
        setMemberPhotoPreview(null);
        if (memberPhotoInputRef.current) memberPhotoInputRef.current.value = '';
        setShowMemberModal(true);
    };

    const handleOpenEditMemberModal = (member) => {
        setIsEditingMember(true);
        memberForm.clearErrors();
        const isCurrentSignatory = member.name && member.name === organizationSettings.org_leader_name;
        memberForm.setData({
            id: member.id || '',
            name: member.name || '',
            position: member.position || '',
            category: member.category || 'Operasional',
            order: member.order || 1,
            photo: member.photo || null,
            photo_file: null,
            remove_photo: false,
            is_signatory: isCurrentSignatory,
        });
        setMemberPhotoPreview(getImageSrc(member.photo));
        if (memberPhotoInputRef.current) memberPhotoInputRef.current.value = '';
        setShowMemberModal(true);
    };

    const handleMemberPhotoChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsMemberOptimizing(true);
        try {
            // Compress image to 600x600 for sharp, lightweight avatar under 200KB
            const optimized = await optimizeImageBeforeUpload(file, { maxWidth: 600, maxHeight: 600 });
            const validation = validateFileSize(optimized);
            if (!validation.valid) {
                window.toastr?.error(validation.message);
                if (memberPhotoInputRef.current) memberPhotoInputRef.current.value = '';
                setIsMemberOptimizing(false);
                return;
            }

            memberForm.setData('photo_file', optimized);
            memberForm.setData('remove_photo', false);
            setMemberPhotoPreview(URL.createObjectURL(optimized));
        } catch (err) {
            console.error('Failed to optimize photo:', err);
            memberForm.setData('photo_file', file);
            memberForm.setData('remove_photo', false);
            setMemberPhotoPreview(URL.createObjectURL(file));
        } finally {
            setIsMemberOptimizing(false);
        }
    };

    const handleRemoveMemberPhoto = () => {
        memberForm.setData('photo_file', null);
        memberForm.setData('photo', null);
        memberForm.setData('remove_photo', true);
        setMemberPhotoPreview(null);
        if (memberPhotoInputRef.current) memberPhotoInputRef.current.value = '';
    };

    const handleMemberSubmit = (e) => {
        e.preventDefault();
        memberForm.post('/dns-admin/settings/officials/member', {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                setShowMemberModal(false);
                window.toastr?.success(isEditingMember ? 'Data pengurus berhasil diperbarui.' : 'Pengurus baru berhasil ditambahkan.');
            },
            onError: (errs) => {
                const first = Object.values(errs || {})[0];
                if (first && window.toastr) {
                    window.toastr.error(first);
                }
            },
        });
    };

    // ----------------------------------------------------
    // 3. DELETE MODAL KONFIRMASI
    // ----------------------------------------------------
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;
        setIsDeleting(true);
        router.delete(`/dns-admin/settings/officials/member/${deleteTarget.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
                setIsDeleting(false);
                window.toastr?.success('Pengurus berhasil dihapus.');
            },
            onError: () => {
                setIsDeleting(false);
                window.toastr?.error('Gagal menghapus pengurus.');
            },
        });
    };

    // ----------------------------------------------------
    // 4. MODAL INSTRUMEN KUITANSI (STEMPEL, TTD & MEDIA SOSIAL)
    // ----------------------------------------------------
    const [showReceiptModal, setShowReceiptModal] = useState(false);
    const [isReceiptOptimizing, setIsReceiptOptimizing] = useState(false);

    const [stampPreview, setStampPreview] = useState(() => getImageSrc(organizationSettings.org_stamp_image));
    const [signaturePreview, setSignaturePreview] = useState(() => getImageSrc(organizationSettings.org_signature_image));

    const stampInputRef = useRef(null);
    const signatureInputRef = useRef(null);

    const receiptForm = useForm({
        _method: 'put',
        org_leader_name: organizationSettings.org_leader_name || 'H. Ahmad Syarifuddin, M.E.I',
        org_leader_title: organizationSettings.org_leader_title || 'Chief Executive Officer',
        org_stamp_image: null,
        org_signature_image: null,
        remove_org_stamp_image: false,
        remove_org_signature_image: false,
        org_social_instagram: organizationSettings.org_social_instagram || '',
        org_social_youtube: organizationSettings.org_social_youtube || '',
        org_social_tiktok: organizationSettings.org_social_tiktok || '',
        org_social_facebook: organizationSettings.org_social_facebook || '',
    });

    const handleOpenReceiptModal = () => {
        receiptForm.clearErrors();
        receiptForm.setData({
            _method: 'put',
            org_leader_name: organizationSettings.org_leader_name || '',
            org_leader_title: organizationSettings.org_leader_title || '',
            org_stamp_image: null,
            org_signature_image: null,
            remove_org_stamp_image: false,
            remove_org_signature_image: false,
            org_social_instagram: organizationSettings.org_social_instagram || '',
            org_social_youtube: organizationSettings.org_social_youtube || '',
            org_social_tiktok: organizationSettings.org_social_tiktok || '',
            org_social_facebook: organizationSettings.org_social_facebook || '',
        });
        setStampPreview(getImageSrc(organizationSettings.org_stamp_image));
        setSignaturePreview(getImageSrc(organizationSettings.org_signature_image));
        setShowReceiptModal(true);
    };

    const handleStampChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsReceiptOptimizing(true);
        try {
            const optimized = await optimizeImageBeforeUpload(file, { maxWidth: 800, maxHeight: 800 });
            const validation = validateFileSize(optimized);
            if (!validation.valid) {
                window.toastr?.error(validation.message);
                if (stampInputRef.current) stampInputRef.current.value = '';
                setIsReceiptOptimizing(false);
                return;
            }

            receiptForm.setData('org_stamp_image', optimized);
            receiptForm.setData('remove_org_stamp_image', false);
            setStampPreview(URL.createObjectURL(optimized));
        } catch (err) {
            console.error('Failed to optimize stamp image:', err);
            receiptForm.setData('org_stamp_image', file);
            receiptForm.setData('remove_org_stamp_image', false);
            setStampPreview(URL.createObjectURL(file));
        } finally {
            setIsReceiptOptimizing(false);
        }
    };

    const handleRemoveStamp = () => {
        receiptForm.setData('org_stamp_image', null);
        receiptForm.setData('remove_org_stamp_image', true);
        setStampPreview(null);
        if (stampInputRef.current) stampInputRef.current.value = '';
    };

    const handleSignatureChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsReceiptOptimizing(true);
        try {
            const optimized = await optimizeImageBeforeUpload(file, { maxWidth: 800, maxHeight: 500 });
            const validation = validateFileSize(optimized);
            if (!validation.valid) {
                window.toastr?.error(validation.message);
                if (signatureInputRef.current) signatureInputRef.current.value = '';
                setIsReceiptOptimizing(false);
                return;
            }

            receiptForm.setData('org_signature_image', optimized);
            receiptForm.setData('remove_org_signature_image', false);
            setSignaturePreview(URL.createObjectURL(optimized));
        } catch (err) {
            console.error('Failed to optimize signature image:', err);
            receiptForm.setData('org_signature_image', file);
            receiptForm.setData('remove_org_signature_image', false);
            setSignaturePreview(URL.createObjectURL(file));
        } finally {
            setIsReceiptOptimizing(false);
        }
    };

    const handleRemoveSignature = () => {
        receiptForm.setData('org_signature_image', null);
        receiptForm.setData('remove_org_signature_image', true);
        setSignaturePreview(null);
        if (signatureInputRef.current) signatureInputRef.current.value = '';
    };

    const handleReceiptSubmit = (e) => {
        e.preventDefault();
        receiptForm.post('/dns-admin/settings/officials', {
            preserveScroll: true,
            forceFormData: true,
            onSuccess: () => {
                setShowReceiptModal(false);
                window.toastr?.success('Pengaturan kuitansi & tanda tangan berhasil disimpan.');
            },
            onError: (errs) => {
                const first = Object.values(errs || {})[0];
                if (first && window.toastr) {
                    window.toastr.error(first);
                }
            },
        });
    };

    const currentLogoSrc = getImageSrc(organizationSettings.org_logo);
    const currentStampSrc = getImageSrc(organizationSettings.org_stamp_image);
    const currentSignatureSrc = getImageSrc(organizationSettings.org_signature_image);

    const checkerboardStyle = {
        backgroundImage: 'repeating-conic-gradient(#f1f1f4 0% 25%, #ffffff 0% 50%)',
        backgroundSize: '16px 16px',
    };

    const getCategoryBadgeClass = (cat) => {
        switch (cat) {
            case 'Direksi & Manajemen':
                return 'badge-light-info text-info';
            case 'Dewan Pengawas':
            case 'Tim Teknis & Infrastruktur':
                return 'badge-light-warning text-warning';
            case 'Operasional':
                return 'badge-light-primary text-primary';
            case 'Manajemen Pelaksana':
                return 'badge-light-success text-success';
            default:
                return 'badge-light-dark text-gray-700';
        }
    };

    return (
        <>
            <div className="card border border-gray-200 shadow-none rounded-3">
                {/* Header */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8 d-flex align-items-center justify-content-between flex-wrap gap-3">
                    <div className="card-title m-0 d-flex align-items-center gap-3">
                        <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                            <i className="ki-outline ki-user-square text-white fs-3"></i>
                        </div>
                        <div>
                            <h3 className="fw-bolder text-gray-900 fs-5 mb-0">
                                Struktur Pengurus & Dokumen Kuitansi
                            </h3>
                            <span className="text-muted fs-8">
                                Kelola dewan pengurus dinamis beserta foto profil resmi, stempel perusahaan, dan e-Invoice & sertifikat lisensi
                            </span>
                        </div>
                    </div>

                    {canEdit && (
                        <div className="d-flex align-items-center gap-2">
                            <button
                                type="button"
                                onClick={handleOpenAddMemberModal}
                                className="btn btn-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                            >
                                <i className="ki-outline ki-plus fs-5"></i>
                                <span>Tambah Pengurus</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleOpenReceiptModal}
                                className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                            >
                                <i className="ki-outline ki-notepad-edit fs-5"></i>
                                <span>Instrumen Kuitansi & TTD</span>
                            </button>
                        </div>
                    )}
                </div>

                <div className="card-body pt-6 pb-6 px-6 px-lg-8">
                    {/* ==================================================== */}
                    {/* BAGIAN 1: STRUKTUR & DAFTAR PENGURUS DINAMIS */}
                    {/* ==================================================== */}
                    <div className="mb-8">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4 pb-2 border-bottom">
                            <div className="d-flex align-items-center gap-2">
                                <span className="fw-bolder fs-6 text-gray-900">Dewan & Manajemen & Penanggung Jawab</span>
                                <span className="badge badge-light-primary fw-bold fs-8">
                                    {officialsList.length} Pengurus Terdaftar
                                </span>
                            </div>

                            {/* Category Filter Pills */}
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCategory('ALL')}
                                    className={`btn btn-xs fw-bold rounded-pill px-3 py-1 ${selectedCategory === 'ALL'
                                        ? 'btn-primary'
                                        : 'btn-light text-gray-600'
                                        }`}
                                >
                                    Semua ({officialsList.length})
                                </button>
                                {availableCategories.map((cat) => {
                                    const count = officialsList.filter((i) => i.category === cat).length;
                                    return (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`btn btn-xs fw-bold rounded-pill px-3 py-1 ${selectedCategory === cat
                                                ? 'btn-primary'
                                                : 'btn-light text-gray-600'
                                                }`}
                                        >
                                            {cat} ({count})
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Grid Card Pengurus */}
                        {filteredOfficials.length > 0 ? (
                            <div className="row g-4">
                                {filteredOfficials.map((item) => {
                                    const photoSrc = getImageSrc(item.photo);
                                    const isSignatory = item.name && item.name === organizationSettings.org_leader_name;

                                    return (
                                        <div key={item.id} className="col-12 col-sm-6 col-xl-4">
                                            <div className="card border border-gray-200 shadow-none rounded-3 h-100 hover-elevate-up bg-white position-relative overflow-hidden">
                                                {/* Top Status Bar & Actions */}
                                                <div className="d-flex align-items-center justify-content-between p-4 pb-0">
                                                    <span className={`badge ${getCategoryBadgeClass(item.category)} fw-bold fs-8`}>
                                                        {item.category || 'Pengurus'}
                                                    </span>

                                                    {canEdit && (
                                                        <div className="d-flex align-items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenEditMemberModal(item)}
                                                                className="btn btn-icon btn-sm btn-light-primary w-28px h-28px"
                                                                title="Edit Pengurus"
                                                            >
                                                                <i className="ki-outline ki-notepad-edit fs-6"></i>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeleteTarget(item)}
                                                                className="btn btn-icon btn-sm btn-light-danger w-28px h-28px"
                                                                title="Hapus Pengurus"
                                                            >
                                                                <i className="ki-outline ki-trash fs-6"></i>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Card Content & Avatar */}
                                                <div className="card-body p-4 pt-3 text-center d-flex flex-column align-items-center justify-content-between">
                                                    <div className="d-flex flex-column align-items-center mb-3">
                                                        {/* Avatar Container */}
                                                        <div
                                                            className="symbol symbol-80px symbol-circle mb-3 border border-3 border-light shadow-xs position-relative overflow-hidden"
                                                            style={{ width: '80px', height: '80px' }}
                                                        >
                                                            {photoSrc ? (
                                                                <img
                                                                    src={photoSrc}
                                                                    alt={item.name}
                                                                    className="w-100 h-100 object-fit-cover"
                                                                    onError={(e) => {
                                                                        e.target.style.display = 'none';
                                                                    }}
                                                                />
                                                            ) : (
                                                                <div className="w-100 h-100 bg-light-primary text-primary d-flex align-items-center justify-content-center fw-bolder fs-3">
                                                                    {getInitials(item.name)}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Name & Position */}
                                                        <h5 className="fw-bolder text-gray-900 fs-6 mb-1 text-truncate w-100" title={item.name}>
                                                            {item.name}
                                                        </h5>
                                                        <span className="text-primary fw-semibold fs-7 mb-2 text-truncate w-100" title={item.position}>
                                                            {item.position || '-'}
                                                        </span>

                                                        {isSignatory && (
                                                            <span className="badge badge-light-success fw-bold fs-9 py-1 px-2 mt-1">
                                                                <i className="ki-outline ki-verify fs-8 me-1 text-success"></i>
                                                                Penandatangan e-Receipt
                                                            </span>
                                                        )}
                                                    </div>

                                                    <span className="text-muted fs-9">
                                                        Urutan Tampilan: #{item.order || 1}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-8 border border-dashed rounded-3 text-center bg-light-subtle">
                                <i className="ki-outline ki-profile-user fs-3x text-gray-400 mb-2"></i>
                                <h5 className="fw-bold text-gray-800 fs-6 mb-1">Belum Ada Pengurus di Kategori Ini</h5>
                                <p className="text-muted fs-8 mb-4">Tambahkan struktur pengurus untuk kategori ini agar tampil di profil perusahaan.</p>
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={handleOpenAddMemberModal}
                                        className="btn btn-primary btn-sm fw-bold"
                                    >
                                        <i className="ki-outline ki-plus fs-5 me-1"></i>
                                        Tambah Pengurus Sekarang
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="separator my-8"></div>

                    {/* ==================================================== */}
                    {/* BAGIAN 2: INSTRUMEN KUITANSI DIGITAL & LIVE PREVIEW */}
                    {/* ==================================================== */}
                    <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-4">
                        <div>
                            <span className="fw-bolder fs-6 text-gray-900 d-block">
                                <i className="ki-outline ki-document text-primary me-2 fs-5"></i>
                                Instrumen & Pratinjau Kuitansi Digital (e-Receipt)
                            </span>
                            <span className="text-muted fs-8">
                                Konfigurasi pejabat penandatangan, stempel resmi perusahaan, dan tanda tangan digital untuk e-Invoice & sertifikat lisensi klien
                            </span>
                        </div>

                        {canEdit && (
                            <button
                                type="button"
                                onClick={handleOpenReceiptModal}
                                className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2"
                            >
                                <i className="ki-outline ki-notepad-edit fs-5"></i>
                                <span>Edit Kuitansi & TTD</span>
                            </button>
                        )}
                    </div>

                    <div className="row g-6 mb-6">
                        {/* Live Preview Mockup Kuitansi */}
                        <div className="col-12 col-xl-7">
                            <div className="border border-dashed border-gray-300 rounded-3 p-5 bg-white shadow-xs">
                                {/* Kop Kuitansi */}
                                <div className="d-flex align-items-center justify-content-between border-bottom pb-3 mb-4">
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="symbol rounded-2 bg-white border p-1 d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{ width: '45px', height: '45px' }}
                                        >
                                            {currentLogoSrc ? (
                                                <img
                                                    src={currentLogoSrc}
                                                    alt="Logo"
                                                    className="w-100 h-100 object-fit-contain"
                                                    onError={(e) => { e.target.style.display = 'none'; }}
                                                />
                                            ) : (
                                                <i className="ki-outline ki-bank fs-2 text-primary"></i>
                                            )}
                                        </div>
                                        <div>
                                            <h5 className="fw-bolder text-gray-900 fs-6 mb-0">
                                                {organizationSettings.org_name || 'PT SubsEngine Teknologi Indonesia'}
                                            </h5>
                                            <span className="text-muted fs-8 d-block">
                                                SK Kemenkumham: {organizationSettings.org_kemenkumham_number || '-'} | Izin PSE: {organizationSettings.org_pub_license_number || '-'}
                                            </span>
                                        </div>
                                    </div>
                                    <span className="badge badge-primary fs-9 px-3 py-1">E-INVOICE LISENSI</span>
                                </div>

                                {/* Data Transaksi Dummy */}
                                <div className="bg-light p-3 rounded border mb-3 fs-8">
                                    <div className="d-flex justify-content-between mb-1">
                                        <span className="text-muted">Nomor Kuitansi:</span>
                                        <span className="font-monospace fw-bold text-gray-900">OD-INV/2026/0001</span>
                                    </div>
                                    <div className="d-flex justify-content-between mb-1">
                                        <span className="text-muted">Diterima dari Klien:</span>
                                        <span className="fw-bold text-gray-900">Bpk. H. Rahmat Hidayat</span>
                                    </div>
                                    <div className="d-flex justify-content-between mb-1">
                                        <span className="text-muted">Untuk Penyaluran:</span>
                                        <span className="text-gray-900">Program Sedekah Pangan Yatim & Dhuafa</span>
                                    </div>
                                    <div className="d-flex justify-content-between border-top pt-2 mt-2">
                                        <span className="fw-bold text-gray-900">Total Tagihan:</span>
                                        <span className="fw-bolder text-primary fs-6">Rp 1.000.000,-</span>
                                    </div>
                                </div>

                                {/* Stempel & Tanda Tangan */}
                                <div className="d-flex justify-content-end text-center mt-3">
                                    <div style={{ width: '180px' }}>
                                        <span className="fs-9 text-muted d-block">
                                            {organizationSettings.org_city ? `${organizationSettings.org_city}, ` : ''}17 Oktober 2026
                                        </span>
                                        <span className="fs-9 text-gray-700 fw-semibold d-block">
                                            {organizationSettings.org_leader_title || 'Chief Executive Officer'}
                                        </span>

                                        {/* Signature & Stamp Overlay */}
                                        <div className="position-relative my-1" style={{ height: '75px' }}>
                                            {currentStampSrc && (
                                                <img
                                                    src={currentStampSrc}
                                                    alt="Stempel"
                                                    className="position-absolute start-0 top-0 opacity-75"
                                                    style={{ width: '75px', height: '75px', objectFit: 'contain' }}
                                                    onError={(e) => { e.target.style.display = 'none'; }}
                                                />
                                            )}
                                            {currentSignatureSrc ? (
                                                <img
                                                    src={currentSignatureSrc}
                                                    alt="TTD"
                                                    className="w-100 h-100 object-fit-contain"
                                                    onError={(e) => { e.target.style.display = 'none'; }}
                                                />
                                            ) : (
                                                <div className="d-flex align-items-center justify-content-center h-100 text-muted fs-9 border border-dashed rounded">
                                                    (Tanda Tangan)
                                                </div>
                                            )}
                                        </div>

                                        <strong className="fs-8 text-gray-900 border-top pt-1 d-block text-truncate">
                                            {organizationSettings.org_leader_name || 'Nama Direktur'}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Status Instrumen Kuitansi & Media Sosial */}
                        <div className="col-12 col-xl-5">
                            <div className="border rounded-3 p-5 bg-light-subtle h-100 d-flex flex-column justify-content-between">
                                <div>
                                    <span className="fw-bolder fs-7 text-gray-900 mb-3 d-block">
                                        Status Dokumen Digital
                                    </span>
                                    <div className="d-flex flex-column gap-3 mb-4">
                                        <div className="d-flex align-items-center justify-content-between bg-white p-3 rounded border">
                                            <div className="d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-shield-tick text-primary fs-3"></i>
                                                <div>
                                                    <span className="fw-bold fs-8 text-gray-800 d-block">Stempel Resmi Perusahaan</span>
                                                    <span className="text-muted fs-9">PNG latar transparan</span>
                                                </div>
                                            </div>
                                            <span className={`badge ${currentStampSrc ? 'badge-light-success' : 'badge-light-secondary'} fs-8`}>
                                                {currentStampSrc ? 'Terunggah' : 'Belum Ada'}
                                            </span>
                                        </div>

                                        <div className="d-flex align-items-center justify-content-between bg-white p-3 rounded border">
                                            <div className="d-flex align-items-center gap-2">
                                                <i className="ki-outline ki-notepad-edit text-primary fs-3"></i>
                                                <div>
                                                    <span className="fw-bold fs-8 text-gray-800 d-block">Tanda Tangan Digital</span>
                                                    <span className="text-muted fs-9">PNG tanda tangan pimpinan</span>
                                                </div>
                                            </div>
                                            <span className={`badge ${currentSignatureSrc ? 'badge-light-success' : 'badge-light-secondary'} fs-8`}>
                                                {currentSignatureSrc ? 'Terunggah' : 'Belum Ada'}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="fw-bolder fs-7 text-gray-900 mb-2 d-block">
                                        Media Sosial Resmi Perusahaan
                                    </span>
                                    <div className="d-flex flex-column gap-2 mb-4">
                                        <div className="d-flex align-items-center gap-2 fs-8">
                                            <i className="ki-outline ki-instagram text-danger fs-6"></i>
                                            <span className="text-gray-800 text-truncate">{organizationSettings.org_social_instagram || '-'}</span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 fs-8">
                                            <i className="ki-outline ki-youtube text-danger fs-6"></i>
                                            <span className="text-gray-800 text-truncate">{organizationSettings.org_social_youtube || '-'}</span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 fs-8">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.68 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.33-6.32V8.6a8.28 8.28 0 0 0 4.84 1.55V6.71a4.87 4.87 0 0 1-.93-.02z" />
                                            </svg>
                                            <span className="text-gray-800 text-truncate">{organizationSettings.org_social_tiktok || '-'}</span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 fs-8">
                                            <i className="ki-outline ki-facebook text-primary fs-6"></i>
                                            <span className="text-gray-800 text-truncate">{organizationSettings.org_social_facebook || '-'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-muted fs-9 border-top pt-3">
                                    <i className="ki-outline ki-information-2 me-1 text-gray-500"></i>
                                    Stempel dan tanda tangan akan disematkan secara otomatis pada setiap e-Invoice & sertifikat lisensi.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ==================================================== */}
            {/* MODAL 1: FORM PENGURUS (TAMBAH / EDIT + UPLOAD FOTO) */}
            {/* ==================================================== */}
            {showMemberModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-md">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-user text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            {isEditingMember ? 'Edit Data Pengurus' : 'Tambah Manajemen & Penanggung Jawab'}
                                        </h4>
                                        <span className="text-muted fs-8">Lengkapi nama, jabatan, kategori, dan unggah foto resmi</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowMemberModal(false)}
                                    aria-label="Close"
                                ></button>
                            </div>

                            <form onSubmit={handleMemberSubmit}>
                                <div className="modal-body py-5 px-6" style={{ maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
                                    {/* Upload Foto Avatar Pengurus */}
                                    <div className="text-center mb-5">
                                        <label className="form-label fw-bold fs-7 d-block mb-3">Foto Profil Pengurus</label>

                                        <div className="d-flex flex-column align-items-center">
                                            <div
                                                className="symbol symbol-100px symbol-circle border border-3 border-light shadow-sm position-relative overflow-hidden mb-3"
                                                style={{ width: '100px', height: '100px' }}
                                            >
                                                {memberPhotoPreview ? (
                                                    <img
                                                        src={memberPhotoPreview}
                                                        alt="Preview"
                                                        className="w-100 h-100 object-fit-cover"
                                                    />
                                                ) : (
                                                    <div className="w-100 h-100 bg-light-primary text-primary d-flex align-items-center justify-content-center fw-bolder fs-1">
                                                        {getInitials(memberForm.data.name)}
                                                    </div>
                                                )}
                                            </div>

                                            <input
                                                type="file"
                                                ref={memberPhotoInputRef}
                                                onChange={handleMemberPhotoChange}
                                                accept="image/png,image/jpeg,image/jpg,image/webp"
                                                className="d-none"
                                            />

                                            <div className="d-flex align-items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => memberPhotoInputRef.current?.click()}
                                                    className="btn btn-sm btn-light-primary fw-bold"
                                                    disabled={isMemberOptimizing}
                                                >
                                                    <i className="ki-outline ki-camera fs-5 me-1"></i>
                                                    {memberPhotoPreview ? 'Ganti Foto' : 'Pilih Foto'}
                                                </button>
                                                {memberPhotoPreview && (
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveMemberPhoto}
                                                        className="btn btn-sm btn-light-danger fw-bold"
                                                        title="Hapus Foto"
                                                    >
                                                        <i className="ki-outline ki-trash fs-5"></i>
                                                    </button>
                                                )}
                                            </div>

                                            {memberForm.errors.photo_file && (
                                                <div className="text-danger fs-8 mt-1">{memberForm.errors.photo_file}</div>
                                            )}
                                            <span className="text-muted fs-9 mt-1">Format: JPG, PNG, WEBP (Otomatis dikompresi)</span>
                                        </div>
                                    </div>

                                    {/* Nama Lengkap */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7 required">Nama Lengkap & Gelar</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7"
                                            value={memberForm.data.name}
                                            onChange={(e) => memberForm.setData('name', e.target.value)}
                                            placeholder="Contoh: Prof. Dr. KH. Abdullah Mansur, MA"
                                            required
                                        />
                                        {memberForm.errors.name && (
                                            <div className="text-danger fs-8 mt-1">{memberForm.errors.name}</div>
                                        )}
                                    </div>

                                    {/* Jabatan */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7 required">Jabatan / Posisi</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7"
                                            value={memberForm.data.position}
                                            onChange={(e) => memberForm.setData('position', e.target.value)}
                                            placeholder="Contoh: Ketua Perusahaan / Direksi & Manajemen / Sekretaris"
                                            required
                                        />
                                        {memberForm.errors.position && (
                                            <div className="text-danger fs-8 mt-1">{memberForm.errors.position}</div>
                                        )}
                                    </div>

                                    {/* Kategori Pengurus */}
                                    <div className="mb-4">
                                        <label className="form-label fw-bold fs-7">Kategori / Organ Perusahaan</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid fs-7 mb-2"
                                            value={memberForm.data.category}
                                            onChange={(e) => memberForm.setData('category', e.target.value)}
                                            placeholder="Pilih atau ketik kategori..."
                                        />
                                        <div className="d-flex align-items-center gap-1 flex-wrap">
                                            {PRESET_CATEGORIES.map((cat) => (
                                                <button
                                                    key={cat}
                                                    type="button"
                                                    onClick={() => memberForm.setData('category', cat)}
                                                    className={`btn btn-xs rounded-pill ${memberForm.data.category === cat ? 'btn-primary' : 'btn-light text-gray-700'}`}
                                                >
                                                    {cat}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Urutan & Opsi Penandatangan */}
                                    <div className="row g-3 mb-3">
                                        <div className="col-6">
                                            <label className="form-label fw-bold fs-7">Nomor Urutan Tampilan</label>
                                            <input
                                                type="number"
                                                min="1"
                                                className="form-control form-control-solid fs-7"
                                                value={memberForm.data.order}
                                                onChange={(e) => memberForm.setData('order', e.target.value)}
                                            />
                                        </div>

                                        <div className="col-12 mt-3">
                                            <div className="form-check form-check-custom form-check-solid">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    id="checkIsSignatory"
                                                    checked={memberForm.data.is_signatory}
                                                    onChange={(e) => memberForm.setData('is_signatory', e.target.checked)}
                                                />
                                                <label className="form-check-label text-gray-800 fs-7 fw-semibold" htmlFor="checkIsSignatory">
                                                    Jadikan penandatangan utama e-Invoice & sertifikat lisensi (e-Receipt)
                                                </label>
                                            </div>
                                            <span className="text-muted fs-9 d-block ms-7 mt-1">
                                                Otomatis menyinkronkan nama & jabatan pejabat di format tanda terima kuitansi.
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowMemberModal(false)}>
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-sm fw-bold px-5"
                                        disabled={memberForm.processing || isMemberOptimizing}
                                    >
                                        {isMemberOptimizing ? 'Mengoptimalkan Foto...' : memberForm.processing ? 'Menyimpan...' : 'Simpan Pengurus'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* ==================================================== */}
            {/* MODAL 2: EDIT INSTRUMEN KUITANSI & STEMPEL / TTD */}
            {/* ==================================================== */}
            {showReceiptModal && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-header pt-5 pb-4 px-6 border-bottom">
                                <div className="d-flex align-items-center gap-3">
                                    <div className="symbol symbol-35px bg-light-primary rounded d-flex align-items-center justify-content-center">
                                        <i className="ki-outline ki-notepad-edit text-primary fs-2"></i>
                                    </div>
                                    <div>
                                        <h4 className="modal-title fw-bolder text-gray-900 fs-5 mb-0">
                                            Edit Instrumen e-Invoice & Dokumen Lisensi
                                        </h4>
                                        <span className="text-muted fs-8">Atur penandatangan kuitansi, unggah stempel transparan, dan tanda tangan digital</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowReceiptModal(false)}
                                    aria-label="Close"
                                ></button>
                            </div>

                            <form onSubmit={handleReceiptSubmit}>
                                <div className="modal-body py-5 px-6" style={{ maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
                                    {/* Pilih dari Pengurus Terdaftar */}
                                    <div className="mb-4 p-3 bg-light rounded border">
                                        <label className="form-label fw-bold fs-8 text-gray-700 mb-1">
                                            Pilih Cepat dari Pengurus Terdaftar
                                        </label>
                                        <select
                                            className="form-select form-select-solid form-select-sm fs-8"
                                            defaultValue=""
                                            onChange={(e) => {
                                                const chosen = officialsList.find((o) => o.id === e.target.value);
                                                if (chosen) {
                                                    receiptForm.setData('org_leader_name', chosen.name);
                                                    receiptForm.setData('org_leader_title', chosen.position);
                                                }
                                            }}
                                        >
                                            <option value="">-- Pilih Pengurus untuk Kuitansi --</option>
                                            {officialsList.map((m) => (
                                                <option key={m.id} value={m.id}>
                                                    {m.name} ({m.position})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Nama Penandatangan Kuitansi</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={receiptForm.data.org_leader_name}
                                                onChange={(e) => receiptForm.setData('org_leader_name', e.target.value)}
                                                placeholder="Contoh: H. Ahmad Syarifuddin, M.E.I"
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7">Jabatan Penandatangan</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-7"
                                                value={receiptForm.data.org_leader_title}
                                                onChange={(e) => receiptForm.setData('org_leader_title', e.target.value)}
                                                placeholder="Contoh: Chief Executive Officer"
                                            />
                                        </div>
                                    </div>

                                    <div className="separator my-4"></div>
                                    <span className="fw-bolder fs-7 text-gray-900 mb-3 d-block">
                                        Unggah Stempel & Tanda Tangan Digital (PNG Transparan Maks. 2MB)
                                    </span>

                                    {/* Upload Stempel & Tanda Tangan */}
                                    <div className="row g-4 mb-5">
                                        {/* Stempel Resmi */}
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7 d-block">Stempel Resmi Perusahaan (Transparan)</label>
                                            <div className="border border-dashed border-gray-300 rounded-3 p-3 bg-light-subtle">
                                                <div
                                                    className="d-flex align-items-center justify-content-center border rounded-2 mb-3 position-relative overflow-hidden"
                                                    style={{ height: '110px', ...checkerboardStyle }}
                                                >
                                                    {stampPreview ? (
                                                        <img
                                                            src={stampPreview}
                                                            alt="Preview Stempel"
                                                            className="w-100 h-100 object-fit-contain p-2"
                                                        />
                                                    ) : (
                                                        <div className="text-center text-muted fs-8">
                                                            <i className="ki-outline ki-shield-tick fs-2 text-gray-400 d-block mb-1"></i>
                                                            <span>Belum ada file stempel</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <input
                                                    type="file"
                                                    ref={stampInputRef}
                                                    onChange={handleStampChange}
                                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                    className="d-none"
                                                />

                                                <div className="d-flex align-items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => stampInputRef.current?.click()}
                                                        className="btn btn-sm btn-light-primary fw-bold flex-grow-1"
                                                    >
                                                        <i className="ki-outline ki-file-up fs-5 me-1"></i>
                                                        {stampPreview ? 'Ganti Stempel' : 'Pilih File Stempel'}
                                                    </button>
                                                    {stampPreview && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveStamp}
                                                            className="btn btn-sm btn-light-danger fw-bold"
                                                            title="Hapus Stempel"
                                                        >
                                                            <i className="ki-outline ki-trash fs-5"></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {receiptForm.errors.org_stamp_image && (
                                                    <div className="text-danger fs-8 mt-1">{receiptForm.errors.org_stamp_image}</div>
                                                )}
                                                <span className="text-muted fs-9 d-block mt-1">Disarankan format PNG transparan bulat atau oval</span>
                                            </div>
                                        </div>

                                        {/* Tanda Tangan */}
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-7 d-block">Tanda Tangan Digital (Transparan)</label>
                                            <div className="border border-dashed border-gray-300 rounded-3 p-3 bg-light-subtle">
                                                <div
                                                    className="d-flex align-items-center justify-content-center border rounded-2 mb-3 position-relative overflow-hidden"
                                                    style={{ height: '110px', ...checkerboardStyle }}
                                                >
                                                    {signaturePreview ? (
                                                        <img
                                                            src={signaturePreview}
                                                            alt="Preview Tanda Tangan"
                                                            className="w-100 h-100 object-fit-contain p-2"
                                                        />
                                                    ) : (
                                                        <div className="text-center text-muted fs-8">
                                                            <i className="ki-outline ki-notepad-edit fs-2 text-gray-400 d-block mb-1"></i>
                                                            <span>Belum ada tanda tangan</span>
                                                        </div>
                                                    )}
                                                </div>

                                                <input
                                                    type="file"
                                                    ref={signatureInputRef}
                                                    onChange={handleSignatureChange}
                                                    accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
                                                    className="d-none"
                                                />

                                                <div className="d-flex align-items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => signatureInputRef.current?.click()}
                                                        className="btn btn-sm btn-light-primary fw-bold flex-grow-1"
                                                    >
                                                        <i className="ki-outline ki-file-up fs-5 me-1"></i>
                                                        {signaturePreview ? 'Ganti TTD' : 'Pilih File TTD'}
                                                    </button>
                                                    {signaturePreview && (
                                                        <button
                                                            type="button"
                                                            onClick={handleRemoveSignature}
                                                            className="btn btn-sm btn-light-danger fw-bold"
                                                            title="Hapus TTD"
                                                        >
                                                            <i className="ki-outline ki-trash fs-5"></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {receiptForm.errors.org_signature_image && (
                                                    <div className="text-danger fs-8 mt-1">{receiptForm.errors.org_signature_image}</div>
                                                )}
                                                <span className="text-muted fs-9 d-block mt-1">Disarankan scan tanda tangan hitam di atas background transparan</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="separator my-4"></div>
                                    <span className="fw-bolder fs-7 text-gray-900 mb-3 d-block">Media Sosial Resmi</span>

                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-8">Instagram</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-8"
                                                value={receiptForm.data.org_social_instagram}
                                                onChange={(e) => receiptForm.setData('org_social_instagram', e.target.value)}
                                                placeholder="Contoh: https://instagram.com/subsengine"
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-8">YouTube</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-8"
                                                value={receiptForm.data.org_social_youtube}
                                                onChange={(e) => receiptForm.setData('org_social_youtube', e.target.value)}
                                                placeholder="Contoh: https://youtube.com/@subsengine"
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-8">TikTok</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-8"
                                                value={receiptForm.data.org_social_tiktok}
                                                onChange={(e) => receiptForm.setData('org_social_tiktok', e.target.value)}
                                                placeholder="Contoh: https://tiktok.com/@subsengine"
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold fs-8">Facebook</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-solid fs-8"
                                                value={receiptForm.data.org_social_facebook}
                                                onChange={(e) => receiptForm.setData('org_social_facebook', e.target.value)}
                                                placeholder="Contoh: https://facebook.com/subsengine"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer px-6 py-4 border-top">
                                    <button type="button" className="btn btn-light btn-sm" onClick={() => setShowReceiptModal(false)}>
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary btn-sm fw-bold px-5"
                                        disabled={receiptForm.processing || isReceiptOptimizing}
                                    >
                                        {isReceiptOptimizing ? 'Mengoptimalkan Gambar...' : receiptForm.processing ? 'Menyimpan...' : 'Simpan Instrumen'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* ==================================================== */}
            {/* MODAL 3: KONFIRMASI HAPUS PENGURUS */}
            {/* ==================================================== */}
            {deleteTarget && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered modal-sm">
                        <div className="modal-content border-0 shadow-lg rounded-4">
                            <div className="modal-body p-6 text-center">
                                <div className="symbol symbol-60px symbol-circle bg-light-danger mb-4 mx-auto d-flex align-items-center justify-content-center">
                                    <i className="ki-outline ki-trash text-danger fs-2x"></i>
                                </div>
                                <h4 className="fw-bolder text-gray-900 fs-5 mb-2">Hapus Pengurus?</h4>
                                <p className="text-muted fs-7 mb-4">
                                    Apakah Anda yakin ingin menghapus <strong>{deleteTarget.name}</strong> ({deleteTarget.position})? Foto profil juga akan dihapus secara permanen.
                                </p>
                                <div className="d-flex align-items-center justify-content-center gap-2">
                                    <button
                                        type="button"
                                        className="btn btn-light btn-sm px-4"
                                        onClick={() => setDeleteTarget(null)}
                                        disabled={isDeleting}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm px-4 fw-bold"
                                        onClick={handleConfirmDelete}
                                        disabled={isDeleting}
                                    >
                                        {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
