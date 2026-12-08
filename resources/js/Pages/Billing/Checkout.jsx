import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowRight, Check, CreditCard, Globe, Layers, ShieldCheck } from 'lucide-react';
import BillingLayout from '../../Layouts/BillingLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../Components/Brutal';

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

const DUMMY_PLANS = [
    {
        id: 'basic',
        name: 'Paket Basic',
        tagline: 'Untuk website profil perusahaan & landing page klien.',
        monthly_price: 250000,
        annual_price: 2500000,
        setup_fee: 500000,
        features: [
            '1 Domain Website Klien Terikat',
            'License Key & SSL Otomatis',
            'Webhook Sync Standar',
            'Backup Harian 7 Hari',
        ],
    },
    {
        id: 'pro',
        name: 'Paket Pro',
        tagline: 'Untuk aplikasi web bisnis dengan integrasi payment & SLA.',
        monthly_price: 500000,
        annual_price: 5000000,
        setup_fee: 1000000,
        recommended: true,
        features: [
            'Hingga 3 Subdomain Terikat',
            'Auto-Debit & Invoice VA/QRIS',
            'Webhook Sync Real-time + Retry',
            'Backup Harian 30 Hari & Staging',
        ],
    },
    {
        id: 'enterprise',
        name: 'Paket Enterprise',
        tagline: 'Infrastruktur terisolasi dengan kapasitas tinggi & SLA 99.9%.',
        monthly_price: 1250000,
        annual_price: 12500000,
        setup_fee: 2500000,
        features: [
            'Domain & Multi-Tenant Tanpa Batas',
            'Dedicated Database & Instance',
            'Custom Webhook & Audit Log Penuh',
            'Prioritas Dukungan Teknis 24/7',
        ],
    },
];

const DUMMY_PAYMENT_METHODS = [
    {
        id: 'autodebit',
        name: 'Auto-debit (Xendit • Kartu / E-Wallet)',
        description: 'Perpanjangan otomatis tiap siklus tagihan tanpa risiko Grace Period.',
    },
    {
        id: 'invoice_va_qris',
        name: 'Invoice Otomatis (Virtual Account & QRIS)',
        description: 'Tagihan diterbitkan otomatis setiap siklus dengan pembayaran VA BCA/Mandiri/BNI & QRIS.',
    },
];

const INITIAL_CHECKOUT_FORM = {
    plan: 'pro',
    cycle: 'annual',
    company_name: 'PT Maju Karya Digital',
    billing_email: 'billing@majukarya.co.id',
    domain: 'app.majukarya.co.id',
    payment_method: 'autodebit',
};

export default function Checkout() {
    const plans = DUMMY_PLANS;
    const paymentMethods = DUMMY_PAYMENT_METHODS;

    const [data, setFormData] = useState(INITIAL_CHECKOUT_FORM);
    const [errors, setErrors] = useState({});
    const [processing, setProcessing] = useState(false);

    const setData = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const selectedPlan = useMemo(
        () => plans.find((p) => p.id === data.plan) ?? plans[1],
        [plans, data.plan]
    );

    const subscriptionFee =
        data.cycle === 'annual' ? selectedPlan.annual_price : selectedPlan.monthly_price;
    const setupFee = selectedPlan.setup_fee;
    const subtotal = subscriptionFee + setupFee;
    const tax = Math.round(subtotal * 0.11);
    const total = subtotal + tax;

    const handleSubmit = (e) => {
        e.preventDefault();

        const nextErrors = {};
        if (!data.company_name.trim()) {
            nextErrors.company_name = 'Nama klien / perusahaan wajib diisi.';
        }
        if (!data.billing_email.trim() || !data.billing_email.includes('@')) {
            nextErrors.billing_email = 'Email billing tidak valid.';
        }
        if (!data.domain.trim()) {
            nextErrors.domain = 'Domain website klien wajib diisi.';
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setProcessing(true);
        const invoiceCode = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const cleanDomain = data.domain.trim().replace(/^https?:\/\//i, '');

        const demoOrder = {
            invoice: invoiceCode,
            company_name: data.company_name.trim(),
            billing_email: data.billing_email.trim(),
            domain: cleanDomain,
            plan_name: selectedPlan.name,
            cycle_label: data.cycle === 'annual' ? 'Tahunan' : 'Bulanan',
            payment_method_label:
                data.payment_method === 'autodebit'
                    ? 'Auto-debit Xendit • Kartu/E-Wallet'
                    : 'Invoice Otomatis VA/QRIS',
            total_amount: total,
            license_key: 'LIC-MKD-2026-8841',
            webhook_endpoint: `https://${cleanDomain}/api/billing/webhook`,
            created_at: '08 Des 2026, 13:50 WIB',
        };

        try {
            window.sessionStorage.setItem('billing_demo_order', JSON.stringify(demoOrder));
        } catch {
            // Ignore storage restrictions
        }

        router.visit(`/billing/status/${invoiceCode}`);
    };

    return (
        <BillingLayout maxWidth="max-w-5xl">
            <Head title="Checkout Langganan" />

            {/* Header Halaman */}
            <div className="mb-6 border-b-2 border-[#111111] pb-4">
                <BrutalBadge variant="primary" className="mb-2">
                    AKTIVASI WEBSITE KLIEN BARU / PERPANJANGAN
                </BrutalBadge>
                <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
                    Checkout Paket Langganan &amp; Lisensi
                </h1>
                <p className="mt-1 text-sm font-medium text-[#111111]/80">
                    Pilih paket, siklus tagihan, domain target, dan metode pembayaran otomatis untuk menerbitkan License Key.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Kolom Kiri: Konfigurasi Paket & Data Klien */}
                <div className="space-y-6 lg:col-span-8">
                    {/* 1. Siklus Tagihan & Pilihan Paket */}
                    <BrutalCard shadow="lg">
                        <div className="mb-4 flex flex-col gap-3 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                                <Layers className="h-5 w-5 stroke-[2.2]" />
                                <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                                    1. Pilih Paket &amp; Siklus Tagihan
                                </h2>
                            </div>

                            {/* Toggle Bulanan / Tahunan */}
                            <div className="inline-flex border-2 border-[#111111] bg-[#FDF8EE] p-1">
                                {[
                                    { id: 'monthly', label: 'Bulanan' },
                                    { id: 'annual', label: 'Tahunan (Hemat 17%)' },
                                ].map((cycleOpt) => (
                                    <button
                                        key={cycleOpt.id}
                                        type="button"
                                        onClick={() => setData('cycle', cycleOpt.id)}
                                        className={`rounded-none cursor-pointer px-3 py-1.5 text-xs font-bold transition-colors ${data.cycle === cycleOpt.id
                                            ? 'border-2 border-[#111111] bg-[#F5D547] shadow-[2px_2px_0px_#111111]'
                                            : 'border-2 border-transparent hover:bg-[#FFFFFF]'
                                            }`}
                                    >
                                        {cycleOpt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            {plans.map((plan) => {
                                const selected = data.plan === plan.id;
                                const price =
                                    data.cycle === 'annual' ? plan.annual_price : plan.monthly_price;

                                return (
                                    <button
                                        key={plan.id}
                                        type="button"
                                        onClick={() => setData('plan', plan.id)}
                                        className={`rounded-none flex cursor-pointer flex-col justify-between border-2 border-[#111111] p-4 text-left transition-all ${selected
                                            ? 'bg-[#F5D547] shadow-[4px_4px_0px_#111111]'
                                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                            }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-base font-bold text-[#111111]">
                                                    {plan.name}
                                                </span>
                                                {plan.recommended && (
                                                    <BrutalBadge variant="dark">Populer</BrutalBadge>
                                                )}
                                            </div>
                                            <p className="mt-1 text-xs font-medium text-[#111111]/80">
                                                {plan.tagline}
                                            </p>

                                            <div className="mt-3 border-y-2 border-[#111111] py-2.5">
                                                <div className="font-mono text-lg font-bold tabular-nums text-[#111111]">
                                                    {formatRupiah(price)}
                                                </div>
                                                <div className="text-[11px] font-bold uppercase text-[#111111]/75 tabular-nums">
                                                    / {data.cycle === 'annual' ? 'tahun' : 'bulan'} • Setup{' '}
                                                    {formatRupiah(plan.setup_fee)}
                                                </div>
                                            </div>

                                            <ul className="mt-3 space-y-1.5">
                                                {plan.features.map((feat) => (
                                                    <li
                                                        key={feat}
                                                        className="flex items-start gap-1.5 text-xs font-medium text-[#111111]"
                                                    >
                                                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
                                                        <span>{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        <div className="mt-4 pt-2">
                                            <span
                                                className={`rounded-none block border-2 border-[#111111] py-1.5 text-center text-xs font-bold ${selected ? 'bg-[#111111] text-[#FFFFFF]' : 'bg-[#FDF8EE]'
                                                    }`}
                                            >
                                                {selected ? '✓ Paket Dipilih' : 'Pilih Paket'}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </BrutalCard>

                    {/* 2. Data Klien & Domain Website Target */}
                    <BrutalCard shadow="lg">
                        <div className="mb-4 flex items-center gap-2 border-b-2 border-[#111111] pb-3">
                            <Globe className="h-5 w-5 stroke-[2.2]" />
                            <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                                2. Data Klien &amp; Domain Target
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <BrutalInput
                                label="Nama Klien / Perusahaan"
                                name="company_name"
                                value={data.company_name}
                                onChange={(e) => setData('company_name', e.target.value)}
                                placeholder="PT Maju Karya Digital"
                                error={errors.company_name}
                                required
                            />
                            <BrutalInput
                                label="Email Billing"
                                name="billing_email"
                                type="email"
                                value={data.billing_email}
                                onChange={(e) => setData('billing_email', e.target.value)}
                                placeholder="billing@perusahaan.co.id"
                                error={errors.billing_email}
                                required
                            />
                        </div>

                        <div className="mt-4">
                            <BrutalInput
                                label="Domain / Subdomain Website Klien"
                                name="domain"
                                prefix="https://"
                                value={data.domain}
                                onChange={(e) => setData('domain', e.target.value)}
                                placeholder="app.majukarya.co.id"
                                helperText="License Key akan diikat secara eksklusif ke domain ini untuk validasi & Webhook Sync."
                                error={errors.domain}
                                inputClassName="font-mono"
                                required
                            />
                        </div>
                    </BrutalCard>

                    {/* 3. Metode Pembayaran */}
                    <BrutalCard shadow="lg">
                        <div className="mb-4 flex items-center gap-2 border-b-2 border-[#111111] pb-3">
                            <CreditCard className="h-5 w-5 stroke-[2.2]" />
                            <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                                3. Metode Pembayaran
                            </h2>
                        </div>

                        <div className="space-y-3">
                            {paymentMethods.map((method) => {
                                const selected = data.payment_method === method.id;
                                return (
                                    <label
                                        key={method.id}
                                        className={`rounded-none flex cursor-pointer items-start gap-3 border-2 border-[#111111] p-4 transition-colors ${selected
                                            ? 'bg-[#7CE38B] shadow-[3px_3px_0px_#111111]'
                                            : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                            }`}
                                    >
                                        <input
                                            type="radio"
                                            name="payment_method"
                                            value={method.id}
                                            checked={selected}
                                            onChange={() => setData('payment_method', method.id)}
                                            className="mt-1 h-4 w-4 accent-[#111111]"
                                        />
                                        <div>
                                            <div className="text-sm font-bold text-[#111111]">
                                                {method.name}
                                            </div>
                                            <p className="mt-0.5 text-xs font-medium text-[#111111]/85">
                                                {method.description}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </BrutalCard>
                </div>

                {/* Kolom Kanan: Ringkasan Biaya */}
                <div className="lg:col-span-4">
                    <div className="lg:sticky lg:top-6">
                        <BrutalCard
                            shadow="lg"
                            header={
                                <span className="font-mono text-xs font-bold uppercase tracking-widest">
                                    RINGKASAN TAGIHAN AWAL
                                </span>
                            }
                        >
                            <div className="space-y-3 text-sm">
                                <div className="border-b-2 border-[#111111] pb-3">
                                    <div className="font-bold text-[#111111]">
                                        {selectedPlan.name} ({data.cycle === 'annual' ? 'Tahunan' : 'Bulanan'})
                                    </div>
                                    <div className="mt-0.5 font-mono text-xs text-[#111111]/75">
                                        Domain: {data.domain || '-'}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-[#111111]/80">Biaya Setup Awal</span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {formatRupiah(setupFee)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-[#111111]/80">
                                        Periode Pertama ({data.cycle === 'annual' ? '12 bln' : '1 bln'})
                                    </span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {formatRupiah(subscriptionFee)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
                                    <span className="text-[#111111]/80">PPN (11%)</span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {formatRupiah(tax)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-base font-bold">Total Tagihan</span>
                                    <span className="font-mono text-xl font-bold tabular-nums">
                                        {formatRupiah(total)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5">
                                <BrutalButton
                                    type="submit"
                                    variant="primary"
                                    size="lg"
                                    fullWidth
                                    disabled={processing}
                                >
                                    <span>{processing ? 'Memproses...' : 'Buat Invoice & Aktivasi'}</span>
                                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                                </BrutalButton>
                            </div>

                            <div className="mt-4 flex items-start gap-2 border-2 border-[#111111] bg-[#FDF8EE] p-3 text-xs font-medium text-[#111111]/85">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 stroke-[2.2]" />
                                <span>
                                    Setelah pembayaran terverifikasi via Webhook, instance &amp; License Key akan diprovisioning otomatis.
                                </span>
                            </div>
                        </BrutalCard>
                    </div>
                </div>
            </form>
        </BillingLayout>
    );
}
