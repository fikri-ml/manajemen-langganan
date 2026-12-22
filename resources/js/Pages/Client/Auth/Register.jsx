import React, { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Lock,
    Mail,
    MessageSquare,
    RefreshCw,
    ShieldCheck,
    UserPlus,
} from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';
import { getPendingCheckout } from '../../../Utils/checkoutIntent';

function getCsrfToken() {
    if (typeof document === 'undefined') return '';
    return (
        document
            .querySelector('meta[name="csrf-token"]')
            ?.getAttribute('content') || ''
    );
}

export default function Register({ pendingOtp = null }) {
    const [pendingCheckout, setPendingCheckout] = useState(null);
    const [step, setStep] = useState(pendingOtp ? 'otp' : 'form');

    const [formData, setFormData] = useState({
        name: '',
        email: pendingOtp?.email || '',
        phone: pendingOtp?.phone || '',
        password: '',
        password_confirmation: '',
        channel: pendingOtp?.channel || 'email',
        redirect: '',
    });
    const [formErrors, setFormErrors] = useState({});
    const [requestingOtp, setRequestingOtp] = useState(false);

    const [otpSession, setOtpSession] = useState(pendingOtp);
    const [otpCode, setOtpCode] = useState('');
    const [otpError, setOtpError] = useState('');
    const [otpNotice, setOtpNotice] = useState('');
    const [debugOtp, setDebugOtp] = useState('');
    const [cooldown, setCooldown] = useState(
        Number(pendingOtp?.cooldown_seconds || 0)
    );
    const [resending, setResending] = useState(false);
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        const pending = getPendingCheckout();
        if (pending) {
            setPendingCheckout(pending);
            setFormData((prev) => ({ ...prev, redirect: pending.href || '' }));
        }
    }, []);

    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleFieldChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        if (formErrors[field]) {
            setFormErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const handleRequestOtp = async (e) => {
        e.preventDefault();
        setRequestingOtp(true);
        setFormErrors({});
        setOtpError('');
        setOtpNotice('');

        try {
            const response = await fetch('/client/register/request-otp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify(formData),
            });

            const json = await response.json().catch(() => ({}));

            if (!response.ok) {
                if (json.errors) {
                    const mapped = {};
                    Object.keys(json.errors).forEach((key) => {
                        mapped[key] = Array.isArray(json.errors[key])
                            ? json.errors[key][0]
                            : json.errors[key];
                    });
                    setFormErrors(mapped);
                } else {
                    setFormErrors({
                        email:
                            json.message ||
                            'Gagal mengirim OTP. Silakan periksa data Anda.',
                    });
                }
                return;
            }

            setOtpSession({
                otp_id: json.otp_id,
                email: json.email,
                phone: json.phone,
                channel: json.channel,
            });
            setCooldown(Number(json.cooldown_seconds || 60));
            setOtpNotice(json.message || 'Kode OTP berhasil dikirim.');
            setDebugOtp(json.debug_otp || '');
            setOtpCode('');
            setStep('otp');
        } catch {
            setFormErrors({
                email: 'Terjadi kesalahan jaringan saat mengirim OTP.',
            });
        } finally {
            setRequestingOtp(false);
        }
    };

    const handleResendOtp = async () => {
        if (!otpSession?.otp_id || cooldown > 0 || resending) return;
        setResending(true);
        setOtpError('');
        setOtpNotice('');

        try {
            const response = await fetch('/client/register/resend-otp', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': getCsrfToken(),
                },
                body: JSON.stringify({ otp_id: otpSession.otp_id }),
            });

            const json = await response.json().catch(() => ({}));
            if (!response.ok) {
                const firstErr = json.errors?.otp_code?.[0] || json.message;
                setOtpError(firstErr || 'Gagal mengirim ulang kode OTP.');
                return;
            }

            setCooldown(Number(json.cooldown_seconds || 60));
            setOtpNotice(json.message || 'Kode OTP baru telah dikirim.');
            setDebugOtp(json.debug_otp || '');
        } catch {
            setOtpError('Terjadi kesalahan jaringan saat mengirim ulang OTP.');
        } finally {
            setResending(false);
        }
    };

    const handleVerifyOtp = (e) => {
        e.preventDefault();
        if (!otpSession?.otp_id) return;
        setVerifying(true);
        setOtpError('');

        router.post(
            '/client/register/verify-otp',
            {
                otp_id: otpSession.otp_id,
                otp_code: otpCode,
            },
            {
                onError: (errors) => {
                    setOtpError(
                        errors.otp_code ||
                            errors.otp ||
                            'Verifikasi OTP gagal. Periksa kembali kode Anda.'
                    );
                },
                onFinish: () => setVerifying(false),
            }
        );
    };

    return (
        <GuestLayout maxWidth="max-w-lg" centered>
            <Head title="Buat Akun Klien" />

            <BrutalCard
                shadow="lg"
                header={
                    <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                            {step === 'otp' ? (
                                <ShieldCheck className="h-4 w-4 stroke-[2.2]" />
                            ) : (
                                <UserPlus className="h-4 w-4 stroke-[2.2]" />
                            )}
                            {step === 'otp'
                                ? 'VERIFIKASI OTP PENDAFTARAN'
                                : 'BUAT AKUN PORTAL KLIEN'}
                        </span>
                        <BrutalBadge variant={step === 'otp' ? 'primary' : 'success'}>
                            {step === 'otp' ? 'STEP 2 / OTP' : 'REGISTER'}
                        </BrutalBadge>
                    </div>
                }
            >
                {step === 'form' ? (
                    <form onSubmit={handleRequestOtp} className="space-y-4">
                        {pendingCheckout && (
                            <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3 text-xs font-medium text-[#111111]">
                                <div className="mb-1 flex items-center gap-1.5 font-mono font-bold uppercase">
                                    <Lock className="h-3.5 w-3.5 stroke-[2.5]" />
                                    <span>Melanjutkan Checkout</span>
                                </div>
                                Buat akun &amp; verifikasi OTP untuk melanjutkan checkout{' '}
                                <strong>{pendingCheckout.productName || 'Produk Pilihan'}</strong> (
                                <strong>{pendingCheckout.duration || 1} Bulan</strong>).
                            </div>
                        )}

                        {formErrors.otp && (
                            <div className="border-2 border-[#111111] bg-[#F27D93] p-3 text-xs font-bold text-[#111111]">
                                {formErrors.otp}
                            </div>
                        )}

                        <BrutalInput
                            label="Nama Lengkap / Perusahaan"
                            name="name"
                            value={formData.name}
                            onChange={(e) => handleFieldChange('name', e.target.value)}
                            placeholder="PT Maju Karya Digital"
                            error={formErrors.name}
                            required
                        />

                        <BrutalInput
                            label="Email"
                            name="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => handleFieldChange('email', e.target.value)}
                            placeholder="billing@perusahaan.co.id"
                            error={formErrors.email}
                            required
                        />

                        <BrutalInput
                            label="Nomor WhatsApp / HP"
                            name="phone"
                            value={formData.phone}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            placeholder="+6281234567890"
                            helperText="Wajib diisi untuk verifikasi OTP & aktivasi akun."
                            error={formErrors.phone}
                            required
                        />

                        <BrutalInput
                            label="Password"
                            name="password"
                            type="password"
                            value={formData.password}
                            onChange={(e) => handleFieldChange('password', e.target.value)}
                            placeholder="Minimal 8 karakter"
                            error={formErrors.password}
                            required
                        />

                        <BrutalInput
                            label="Konfirmasi Password"
                            name="password_confirmation"
                            type="password"
                            value={formData.password_confirmation}
                            onChange={(e) =>
                                handleFieldChange('password_confirmation', e.target.value)
                            }
                            placeholder="Ulangi password"
                            required
                        />

                        {/* Pilihan Channel Pengiriman OTP */}
                        <div>
                            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[#111111]">
                                Kirim Kode OTP Via
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => handleFieldChange('channel', 'email')}
                                    className={`rounded-none flex cursor-pointer items-center justify-center gap-2 border-2 border-[#111111] px-3 py-2 text-xs font-bold transition-all ${
                                        formData.channel === 'email'
                                            ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                    }`}
                                >
                                    <Mail className="h-4 w-4 stroke-[2.2]" />
                                    <span>Email</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFieldChange('channel', 'whatsapp')}
                                    className={`rounded-none flex cursor-pointer items-center justify-center gap-2 border-2 border-[#111111] px-3 py-2 text-xs font-bold transition-all ${
                                        formData.channel === 'whatsapp'
                                            ? 'bg-[#7CE38B] shadow-[3px_3px_0px_#111111]'
                                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                    }`}
                                >
                                    <MessageSquare className="h-4 w-4 stroke-[2.2]" />
                                    <span>WhatsApp</span>
                                </button>
                            </div>
                        </div>

                        <BrutalButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            disabled={requestingOtp}
                        >
                            <span>
                                {requestingOtp ? 'Mengirim OTP...' : 'Kirim Kode OTP & Lanjut'}
                            </span>
                            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                        </BrutalButton>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3.5 text-xs font-medium text-[#111111]">
                            <p>
                                Kode OTP 6 digit telah dikirim melalui{' '}
                                <strong className="uppercase">{otpSession?.channel || 'email'}</strong>{' '}
                                ke{' '}
                                <strong className="font-mono">
                                    {otpSession?.channel === 'whatsapp'
                                        ? otpSession?.phone
                                        : otpSession?.email}
                                </strong>
                                .
                            </p>
                            {otpNotice && (
                                <p className="mt-1.5 font-bold text-[#111111]">{otpNotice}</p>
                            )}
                            {debugOtp && (
                                <p className="mt-1.5 border border-[#111111] bg-[#F5D547] px-2 py-1 font-mono text-xs font-bold">
                                    Mode Lokal OTP: {debugOtp}
                                </p>
                            )}
                        </div>

                        <BrutalInput
                            label="Kode OTP (6 Digit)"
                            name="otp_code"
                            value={otpCode}
                            onChange={(e) =>
                                setOtpCode(e.target.value.replace(/\D+/g, '').slice(0, 6))
                            }
                            placeholder="123456"
                            inputClassName="font-mono text-center text-lg tracking-[0.4em]"
                            error={otpError}
                            required
                        />

                        <BrutalButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            disabled={verifying || otpCode.length !== 6}
                        >
                            <span>
                                {verifying ? 'Memverifikasi...' : 'Verifikasi & Aktifkan Akun'}
                            </span>
                            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                        </BrutalButton>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setStep('form');
                                    setOtpError('');
                                }}
                                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#111111] underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                            >
                                <ArrowLeft className="h-3.5 w-3.5 stroke-[2.3]" />
                                <span>Ubah Data</span>
                            </button>

                            <button
                                type="button"
                                disabled={cooldown > 0 || resending}
                                onClick={handleResendOtp}
                                className="inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#111111] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#111111] hover:bg-[#FDF8EE] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <RefreshCw className="h-3.5 w-3.5 stroke-[2.2]" />
                                <span>
                                    {resending
                                        ? 'Mengirim...'
                                        : cooldown > 0
                                          ? `Kirim Ulang (${cooldown}s)`
                                          : 'Kirim Ulang OTP'}
                                </span>
                            </button>
                        </div>
                    </form>
                )}

                <div className="mt-5 flex items-center justify-between border-t-2 border-[#111111] pt-4 text-xs">
                    <span className="font-medium text-[#111111]/80">Sudah punya akun?</span>
                    <Link
                        href="/client/login"
                        className="font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                    >
                        Masuk ke Akun
                    </Link>
                </div>
            </BrutalCard>
        </GuestLayout>
    );
}
