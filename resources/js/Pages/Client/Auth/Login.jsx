import React, { useEffect, useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, KeyRound, Lock, UserPlus } from 'lucide-react';
import ClientLayout from '../../../Layouts/ClientLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';
import { getPendingCheckout } from '../../../Utils/checkoutIntent';

export default function Login({ canRegister = true }) {
    const [pendingCheckout, setPendingCheckout] = useState(null);
    const { flash } = usePage().props;

    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: false,
        redirect: '',
    });

    useEffect(() => {
        const pending = getPendingCheckout();
        if (pending) {
            setPendingCheckout(pending);
            setData('redirect', pending.href || '');
        }
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/client/login');
    };

    return (
        <ClientLayout>
            <Head title="Login Klien" />

            <header className="border-b-2 border-[#111111] bg-[#FFFFFF]">
                <nav
                    aria-label="Navigasi Halaman Guest"
                    className="mx-auto flex w-full max-w-5xl items-center gap-2.5 px-4 py-3 sm:px-6"
                >
                    <Link
                        href="/"
                        className="rounded-none inline-flex items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#FDF8EE] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm"
                    >
                        Product
                    </Link>
                    <Link
                        href="/client/login"
                        className="rounded-none inline-flex items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#f2cc26] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm"
                    >
                        Login
                    </Link>
                </nav>
            </header>

            <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-8 sm:px-6">
                <div className="w-full">
                    <BrutalCard
                        shadow="lg"
                        header={
                            <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                                    <KeyRound className="h-4 w-4 stroke-[2.2]" />
                                    LOGIN PORTAL KLIEN
                                </span>
                                <BrutalBadge variant="primary">CLIENT</BrutalBadge>
                            </div>
                        }
                    >
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {flash?.success && (
                                <div className="rounded-none border-2 border-[#111111] bg-[#ECFCCB] p-3 text-xs font-semibold text-[#111111]">
                                    {flash.success}
                                </div>
                            )}

                            {pendingCheckout && (
                                <div className="rounded-none border-2 border-[#111111] bg-[#FDF8EE] p-3 text-xs font-medium text-[#111111]">
                                    <div className="mb-1 flex items-center gap-1.5 font-mono font-bold uppercase">
                                        <Lock className="h-3.5 w-3.5 stroke-[2.5]" />
                                        <span>Melanjutkan Checkout</span>
                                    </div>
                                    Login untuk melanjutkan checkout{' '}
                                    <strong>{pendingCheckout.productName || 'Produk Pilihan'}</strong> (
                                    <strong>{pendingCheckout.duration || 1} Bulan</strong>).
                                </div>
                            )}

                            <BrutalInput
                                label="Email atau Nomor WhatsApp / HP"
                                name="login"
                                type="text"
                                autoComplete="username"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                placeholder="nama@domain.com atau 0852... / 628..."
                                error={errors.login || errors.email}
                                required
                            />

                            <BrutalInput
                                label="Password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="••••••••"
                                error={errors.password}
                                required
                            />

                            <div className="flex items-center justify-between gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#111111]">
                                    <input
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                        className="h-4 w-4 accent-[#111111]"
                                    />
                                    <span>Ingat sesi saya</span>
                                </label>

                                <Link
                                    href="/client/forgot-password"
                                    className="text-xs font-bold text-[#111111] underline underline-offset-4 hover:text-[#4B5563]"
                                >
                                    Lupa Password?
                                </Link>
                            </div>

                            <BrutalButton
                                type="submit"
                                variant="primary"
                                size="lg"
                                fullWidth
                                disabled={processing}
                            >
                                <span>{processing ? 'Memproses...' : 'Masuk'}</span>
                                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                            </BrutalButton>
                        </form>

                        {canRegister && (
                            <div className="mt-5 space-y-2.5 border-t-2 border-[#111111] pt-4">
                                <BrutalButton
                                    href="/client/register"
                                    variant="neutral"
                                    size="lg"
                                    fullWidth
                                >
                                    <UserPlus className="h-4 w-4 stroke-[2.3]" />
                                    <span>Buat Akun Baru</span>
                                </BrutalButton>
                            </div>
                        )}
                    </BrutalCard>
                </div>
            </main>
        </ClientLayout>
    );
}
