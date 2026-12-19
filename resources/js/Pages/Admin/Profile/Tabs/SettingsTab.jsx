import React, { useState, useRef } from 'react';
import { useForm } from '@inertiajs/react';

export default function SettingsTab({ profile, onCancel }) {
    const fileInputRef = useRef(null);
    const [previewUrl, setPreviewUrl] = useState(profile.avatar || '/assets/media/avatars/300-2.jpg');

    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm({
        _method: 'PUT',
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
        avatar: null,
    });

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            setData('avatar', file);
            const objectUrl = URL.createObjectURL(file);
            setPreviewUrl(objectUrl);
        }
    };

    const handleRemoveAvatar = () => {
        setData('avatar', null);
        setPreviewUrl(profile.avatar || '/assets/media/avatars/300-2.jpg');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/dns-admin/profile', {
            preserveScroll: true,
            preserveState: true,
            forceFormData: true,
            onSuccess: () => {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.success('Profil berhasil diperbarui!');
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
                    window.toastr.error('Gagal memperbarui profil. Silakan periksa kembali input Anda.');
                }
            },
        });
    };

    return (
        <div className="card mb-5 mb-xl-10">
            {/* Card Header */}
            <div className="card-header border-0 cursor-pointer">
                <div className="card-title m-0">
                    <h3 className="fw-bold m-0 text-gray-900">
                        <i className="ki-outline ki-profile-user fs-3 text-primary me-2"></i>
                        Edit Profil Pengguna
                    </h3>
                </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="form" encType="multipart/form-data">
                <div className="card-body border-top p-9">
                    {/* Avatar Upload */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label fw-semibold fs-6">Foto Profil</label>
                        <div className="col-lg-8">
                            <div className="d-flex align-items-center gap-5">
                                {/* Image preview */}
                                <div
                                    className="symbol symbol-150px symbol-circle border border-gray-300 border-2 overflow-hidden shadow-sm flex-shrink-0"
                                    style={{ width: '150px', height: '150px' }}
                                >
                                    <img
                                        src={previewUrl}
                                        alt="Avatar preview"
                                        className="w-100 h-100 object-fit-cover rounded-circle"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = '/assets/media/avatars/300-2.jpg';
                                        }}
                                    />
                                </div>

                                <div className="d-flex flex-column gap-2">
                                    <div className="d-flex align-items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-light-primary fw-bold"
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <i className="ki-outline ki-picture fs-6 me-1"></i>
                                            Pilih Foto
                                        </button>

                                        {data.avatar && (
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-light-danger fw-bold"
                                                onClick={handleRemoveAvatar}
                                            >
                                                <i className="ki-outline ki-trash fs-6 me-1"></i>
                                                Batalkan
                                            </button>
                                        )}
                                    </div>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept=".png, .jpg, .jpeg, .webp"
                                        className="d-none"
                                        onChange={handleAvatarChange}
                                    />

                                    <div className="form-text text-muted fs-7">
                                        Tipe file yang diizinkan: png, jpg, jpeg, webp. Maksimal 2MB.
                                    </div>
                                    {errors.avatar && (
                                        <div className="text-danger fs-7 mt-1">{errors.avatar}</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Name */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label required fw-semibold fs-6">Nama Lengkap</label>
                        <div className="col-lg-8 fv-row">
                            <input
                                type="text"
                                name="name"
                                className={`form-control form-control-lg form-control-solid ${errors.name ? 'is-invalid' : ''}`}
                                placeholder="Masukkan nama lengkap"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                            />
                            {errors.name && (
                                <div className="invalid-feedback">{errors.name}</div>
                            )}
                        </div>
                    </div>

                    {/* Email */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label required fw-semibold fs-6">Alamat Email</label>
                        <div className="col-lg-8 fv-row">
                            <input
                                type="email"
                                name="email"
                                className={`form-control form-control-lg form-control-solid ${errors.email ? 'is-invalid' : ''}`}
                                placeholder="email@contoh.id"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                required
                            />
                            <div className="form-text text-muted fs-7">
                                Email ini digunakan untuk login ke portal administrator.
                            </div>
                            {errors.email && (
                                <div className="invalid-feedback">{errors.email}</div>
                            )}
                        </div>
                    </div>

                    {/* Phone */}
                    <div className="row mb-6">
                        <label className="col-lg-4 col-form-label fw-semibold fs-6">Nomor Telepon / WhatsApp</label>
                        <div className="col-lg-8 fv-row">
                            <input
                                type="tel"
                                name="phone"
                                className={`form-control form-control-lg form-control-solid ${errors.phone ? 'is-invalid' : ''}`}
                                placeholder="081234567890"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                            />
                            {errors.phone && (
                                <div className="invalid-feedback">{errors.phone}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Card Footer */}
                <div className="card-footer d-flex justify-content-end py-6 px-9 gap-3">
                    <button
                        type="button"
                        className="btn btn-light btn-active-light-primary"
                        onClick={onCancel}
                        disabled={processing}
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                                Menyimpan...
                            </>
                        ) : (
                            <>
                                <i className="ki-outline ki-check fs-6 me-1"></i>
                                Simpan Perubahan
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}
