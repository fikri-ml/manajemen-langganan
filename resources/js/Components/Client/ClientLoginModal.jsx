import React, { useEffect } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { ArrowRight, Lock } from 'lucide-react';
import {
    BrutalBadge,
    BrutalButton,
    BrutalInput,
    BrutalModal,
} from './Brutal';

export default function ClientLoginModal({ open, onClose, checkoutIntent = null }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
        redirect: checkoutIntent?.href || '/billing/checkout',
    });

    useEffect(() => {
        setData('redirect', checkoutIntent?.href || '/billing/checkout');
    }, [checkoutIntent?.href]);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/client/login', {
            onSuccess: () => {
                reset('password');
                onClose?.();
            },
        });
    };

    const handleDemoLogin = () => {
        router.post(
            '/client/demo-login',
            { redirect: checkoutIntent?.href || '/billing/checkout' },
            {
                onSuccess: () => {
                    onClose?.();
                },
            }
        );
    };

    return (
        <BrutalModal
            open={open}
            onClose={onClose}
            title="Login Member Diperlukan"
            headerBg="bg-[#F5D547]"
        >
            <div className="space-y-4">
                <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3 text-xs font-medium text-[#111111]">
                    <div className="mb-1 flex items-center gap-1.5 font-mono font-bold uppercase">
                        <Lock className="h-3.5 w-3.5 stroke-[2.5]" />
                        <span>Autentikasi Checkout</span>
                    </div>
                    {checkoutIntent?.productName ? (
                        <p>
                            Silakan masuk untuk melanjutkan checkout{' '}
                            <strong>{checkoutIntent.productName}</strong> (
                            <strong>{checkoutIntent.duration || 1} Bulan</strong>). Pilihan paket Anda sudah disimpan.
                        </p>
                    ) : (
                        <p>
                            Silakan masuk terlebih dahulu untuk mengakses halaman checkout dan menerbitkan invoice.
                        </p>
                    )}
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <BrutalInput
                        label="Email"
                        name="email"
                        type="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="billing@perusahaan.co.id"
                        error={errors.email}
                        required
                    />

                    <BrutalInput
                        label="Password"
                        name="password"
                        type="password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="••••••••"
                        error={errors.password}
                        required
                    />

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#111111]">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="h-4 w-4 accent-[#111111]"
                        />
                        <span>Ingat sesi saya</span>
                    </label>

                    <BrutalButton
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        disabled={processing}
                    >
                        <span>{processing ? 'Memproses...' : 'Masuk & Lanjut Checkout'}</span>
                        <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                    </BrutalButton>
                </form>

                <div className="space-y-2 border-t-2 border-[#111111] pt-3">
                    <BrutalButton
                        type="button"
                        variant="success"
                        size="md"
                        fullWidth
                        onClick={handleDemoLogin}
                    >
                        Masuk Demo Portal Klien
                    </BrutalButton>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <BrutalBadge variant="neutral">MEMBER ONLY</BrutalBadge>
                        <div className="flex items-center gap-3">
                            <Link
                                href="/client/register"
                                className="font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                            >
                                Buat Akun
                            </Link>
                            <Link
                                href="/client/login"
                                className="font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                            >
                                Halaman Login Penuh
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </BrutalModal>
    );
}
