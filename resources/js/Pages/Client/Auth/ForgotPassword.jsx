import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, KeyRound, Mail, MessageCircle } from 'lucide-react';
import ClientLayout from '../../../Layouts/ClientLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        channel: 'email',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/client/forgot-password');
    };

    return (
        <ClientLayout>
            <Head title="Lupa Password Klien" />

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
                                    LUPA PASSWORD
                                </span>
                                <BrutalBadge variant="primary">CLIENT</BrutalBadge>
                            </div>
                        }
                    >
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <p className="text-xs font-medium leading-relaxed text-[#4B5563]">
                                Masukkan email atau nomor WhatsApp / HP akun Anda. Kami akan mengirimkan kode verifikasi 6 digit untuk mengatur ulang password.
                            </p>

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

                            <div>
                                <div className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                                    Kirim Kode Melalui
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setData('channel', 'email')}
                                        className={`rounded-none inline-flex cursor-pointer items-center justify-center gap-2 border-2 border-[#111111] px-3 py-2 text-xs font-bold transition-all ${
                                            data.channel === 'email'
                                                ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                                                : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                        }`}
                                    >
                                        <Mail className="h-3.5 w-3.5 stroke-[2.3]" />
                                        <span>Email</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setData('channel', 'whatsapp')}
                                        className={`rounded-none inline-flex cursor-pointer items-center justify-center gap-2 border-2 border-[#111111] px-3 py-2 text-xs font-bold transition-all ${
                                            data.channel === 'whatsapp'
                                                ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                                                : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                        }`}
                                    >
                                        <MessageCircle className="h-3.5 w-3.5 stroke-[2.3]" />
                                        <span>WhatsApp</span>
                                    </button>
                                </div>
                            </div>

                            <BrutalButton
                                type="submit"
                                variant="primary"
                                size="lg"
                                fullWidth
                                disabled={processing}
                            >
                                <span>{processing ? 'Mengirim...' : 'Kirim Kode Verifikasi'}</span>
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
                                href="/client/reset-password"
                                className="text-[#111111] underline underline-offset-4 hover:text-[#4B5563]"
                            >
                                Sudah punya kode?
                            </Link>
                        </div>
                    </BrutalCard>
                </div>
            </main>
        </ClientLayout>
    );
}
