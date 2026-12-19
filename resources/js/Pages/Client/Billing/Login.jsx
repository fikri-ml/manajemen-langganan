import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { KeyRound, UserPlus } from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';

export default function Login() {
    const [mode, setMode] = useState('login');

    const loginForm = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const registerForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const handleLoginSubmit = (e) => {
        e.preventDefault();
        loginForm.post('/billing/login');
    };

    const handleRegisterSubmit = (e) => {
        e.preventDefault();
        registerForm.post('/billing/register');
    };

    return (
        <GuestLayout maxWidth="max-w-lg" centered>
            <Head title={mode === 'login' ? 'Masuk Portal Klien' : 'Daftar Akun Klien'} />

            <div className="mb-5 flex gap-2">
                <button
                    type="button"
                    onClick={() => setMode('login')}
                    className={`rounded-none flex-1 cursor-pointer border-2 border-[#111111] px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                        mode === 'login'
                            ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                    }`}
                >
                    Masuk Portal
                </button>
                <button
                    type="button"
                    onClick={() => setMode('register')}
                    className={`rounded-none flex-1 cursor-pointer border-2 border-[#111111] px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all ${
                        mode === 'register'
                            ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                    }`}
                >
                    Daftar Akun Baru
                </button>
            </div>

            {mode === 'login' ? (
                <BrutalCard
                    shadow="lg"
                    header={
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest">
                                <KeyRound className="h-4 w-4 stroke-[2.2]" />
                                LOGIN MEMBER PORTAL
                            </span>
                            <BrutalBadge variant="primary">CLIENT</BrutalBadge>
                        </div>
                    }
                >
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <BrutalInput
                            label="Email Billing"
                            name="email"
                            type="email"
                            value={loginForm.data.email}
                            onChange={(e) => loginForm.setData('email', e.target.value)}
                            placeholder="billing@perusahaan.co.id"
                            error={loginForm.errors.email}
                            required
                        />
                        <BrutalInput
                            label="Password"
                            name="password"
                            type="password"
                            value={loginForm.data.password}
                            onChange={(e) => loginForm.setData('password', e.target.value)}
                            placeholder="••••••••"
                            error={loginForm.errors.password}
                            required
                        />
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-[#111111]">
                            <input
                                type="checkbox"
                                checked={loginForm.data.remember}
                                onChange={(e) => loginForm.setData('remember', e.target.checked)}
                                className="h-4 w-4 accent-[#111111]"
                            />
                            <span>Ingat sesi saya</span>
                        </label>

                        <BrutalButton
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            disabled={loginForm.processing}
                        >
                            {loginForm.processing ? 'Memproses...' : 'Masuk ke Portal Klien'}
                        </BrutalButton>
                    </form>
                </BrutalCard>
            ) : (
                <BrutalCard
                    shadow="lg"
                    header={
                        <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest">
                                <UserPlus className="h-4 w-4 stroke-[2.2]" />
                                DAFTAR AKUN KLIEN
                            </span>
                            <BrutalBadge variant="success">MEMBER</BrutalBadge>
                        </div>
                    }
                >
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                        <BrutalInput
                            label="Nama Klien / Perusahaan"
                            name="name"
                            value={registerForm.data.name}
                            onChange={(e) => registerForm.setData('name', e.target.value)}
                            placeholder="PT Maju Karya Digital"
                            error={registerForm.errors.name}
                            required
                        />
                        <BrutalInput
                            label="Email Billing"
                            name="email"
                            type="email"
                            value={registerForm.data.email}
                            onChange={(e) => registerForm.setData('email', e.target.value)}
                            placeholder="billing@perusahaan.co.id"
                            helperText="Gunakan email yang sama dengan transaksi checkout untuk menautkan lisensi otomatis."
                            error={registerForm.errors.email}
                            required
                        />
                        <BrutalInput
                            label="Password"
                            name="password"
                            type="password"
                            value={registerForm.data.password}
                            onChange={(e) => registerForm.setData('password', e.target.value)}
                            placeholder="Minimal 8 karakter"
                            error={registerForm.errors.password}
                            required
                        />
                        <BrutalInput
                            label="Konfirmasi Password"
                            name="password_confirmation"
                            type="password"
                            value={registerForm.data.password_confirmation}
                            onChange={(e) =>
                                registerForm.setData('password_confirmation', e.target.value)
                            }
                            placeholder="Ulangi password"
                            required
                        />

                        <BrutalButton
                            type="submit"
                            variant="success"
                            size="lg"
                            fullWidth
                            disabled={registerForm.processing}
                        >
                            {registerForm.processing ? 'Mendaftar...' : 'Buat Akun & Masuk Portal'}
                        </BrutalButton>
                    </form>
                </BrutalCard>
            )}
        </GuestLayout>
    );
}
