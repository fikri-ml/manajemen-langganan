import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import ClientLayout from '../../../Layouts/ClientLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';

export default function ResetPassword({ initialLogin = '' }) {
    const { flash } = usePage().props;

    const { data, setData, post, processing, errors } = useForm({
        login: initialLogin || '',
        code: '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/client/reset-password');
    };

    return (
        <ClientLayout>
            <Head title="Reset Password Klien" />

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
                                    <ShieldCheck className="h-4 w-4 stroke-[2.2]" />
                                    RESET PASSWORD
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

                            <BrutalInput
                                label="Email atau Nomor WhatsApp / HP"
                                name="login"
                                type="text"
                                autoComplete="username"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                placeholder="nama@domain.com atau 0852... / 628..."
                                error={errors.login}
                                required
                            />

                            <BrutalInput
                                label="Kode Verifikasi (6 Digit)"
                                name="code"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value)}
                                placeholder="123456"
                                error={errors.code}
                                required
                            />

                            <BrutalInput
                                label="Password Baru"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter"
                                error={errors.password}
                                required
                            />

                            <BrutalInput
                                label="Konfirmasi Password Baru"
                                name="password_confirmation"
                                type="password"
                                autoComplete="new-password"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="Ulangi password baru"
                                error={errors.password_confirmation}
                                required
                            />

                            <BrutalButton
                                type="submit"
                                variant="primary"
                                size="lg"
                                fullWidth
                                disabled={processing}
                            >
                                <span>{processing ? 'Menyimpan...' : 'Simpan Password Baru'}</span>
                                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                            </BrutalButton>
                        </form>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#111111] pt-4 text-xs font-bold">
                            <Link
                                href="/client/login"
                                className="inline-flex items-center gap-1.5 text-[#111111] underline underline-offset-4 hover:text-[#4B5563]"
                            >
                                <ArrowLeft className="h-3.5 w-3.5 stroke-[2.4]" />
                                <span>Kembali ke Login</span>
                            </Link>

                            <Link
                                href="/client/forgot-password"
                                className="text-[#111111] underline underline-offset-4 hover:text-[#4B5563]"
                            >
                                Minta Kode Baru
                            </Link>
                        </div>
                    </BrutalCard>
                </div>
            </main>
        </ClientLayout>
    );
}
