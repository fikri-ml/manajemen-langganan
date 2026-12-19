import React, { useMemo } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowRight, CreditCard, Globe, ShieldCheck } from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';

const DURATION_OPTIONS = [
    { months: 1, label: '1 Bulan', field: 'price_1_month' },
    { months: 3, label: '3 Bulan', field: 'price_3_months' },
    { months: 6, label: '6 Bulan', field: 'price_6_months' },
    { months: 12, label: '1 Tahun', field: 'price_12_months' },
];

export default function Checkout({
    product,
    selectedDuration = 1,
    paymentMethods = [],
}) {
    const initialMethodId = paymentMethods[0]?.id || '';

    const { data, setData, post, processing, errors } = useForm({
        subscription_product_id: product?.id || '',
        duration_months: Number(selectedDuration) || 1,
        client_name: '',
        billing_email: '',
        target_domain: '',
        payment_method_id: initialMethodId,
        auto_renew: false,
    });

    const durationMeta = useMemo(
        () =>
            DURATION_OPTIONS.find((d) => d.months === Number(data.duration_months)) ||
            DURATION_OPTIONS[0],
        [data.duration_months]
    );

    const selectedMethod = useMemo(
        () => paymentMethods.find((m) => m.id === data.payment_method_id) || null,
        [paymentMethods, data.payment_method_id]
    );

    const planAmount = Number(product?.[durationMeta.field] || 0);
    const setupFee = Number(product?.setup_fee || 0);
    const baseAmount = planAmount + setupFee;

    const gatewayFee = useMemo(() => {
        if (!selectedMethod || selectedMethod.fee_bearer !== 'DONOR') return 0;
        const flat = Number(selectedMethod.fee_flat || 0);
        const pct = Number(selectedMethod.fee_percent || 0);
        return flat + Math.round(baseAmount * (pct / 100));
    }, [selectedMethod, baseAmount]);

    const total = baseAmount + gatewayFee;

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/billing/checkout');
    };

    return (
        <GuestLayout maxWidth="max-w-none" centered={false}>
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
                    Lengkapi data klien, domain target, dan metode pembayaran untuk menerbitkan Invoice &amp; License Key.
                </p>
            </div>

            <form
                onSubmit={handleSubmit}
                className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12"
            >
                {/* Kolom Kiri: Data Klien & Metode Pembayaran */}
                <div className="space-y-6 lg:col-span-8">
                    {/* 1. Data Klien & Domain Website Target */}
                    <BrutalCard shadow="lg">
                        <div className="mb-4 flex items-center gap-2 border-b-2 border-[#111111] pb-3">
                            <Globe className="h-5 w-5 stroke-[2.2]" />
                            <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                                1. Data Klien &amp; Domain Target
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <BrutalInput
                                label="Nama Klien / Perusahaan"
                                name="client_name"
                                value={data.client_name}
                                onChange={(e) => setData('client_name', e.target.value)}
                                placeholder="PT Maju Karya Digital"
                                error={errors.client_name}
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
                                name="target_domain"
                                prefix="https://"
                                value={data.target_domain}
                                onChange={(e) => setData('target_domain', e.target.value)}
                                placeholder="app.majukarya.co.id"
                                helperText="License Key akan diikat secara eksklusif ke domain ini untuk validasi & Webhook Sync."
                                error={errors.target_domain}
                                inputClassName="font-mono"
                                required
                            />
                        </div>

                        <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-xs font-bold text-[#111111]">
                            <input
                                type="checkbox"
                                checked={Boolean(data.auto_renew)}
                                onChange={(e) => setData('auto_renew', e.target.checked)}
                                className="h-4 w-4 accent-[#111111]"
                            />
                            <span>Aktifkan perpanjangan otomatis (Auto-Renew) saat jatuh tempo</span>
                        </label>
                    </BrutalCard>

                    {/* 2. Metode Pembayaran */}
                    <BrutalCard shadow="lg">
                        <div className="mb-4 flex items-center gap-2 border-b-2 border-[#111111] pb-3">
                            <CreditCard className="h-5 w-5 stroke-[2.2]" />
                            <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                                2. Metode Pembayaran
                            </h2>
                        </div>

                        {errors.payment_method_id && (
                            <p className="mb-3 inline-block border border-[#111111] bg-[#F27D93] px-2 py-1 text-xs font-bold text-[#111111]">
                                {errors.payment_method_id}
                            </p>
                        )}

                        {paymentMethods.length === 0 ? (
                            <div className="border-2 border-[#111111] bg-[#FDF8EE] p-4 text-xs font-bold text-[#111111]">
                                Belum ada metode pembayaran aktif di sistem.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {paymentMethods.map((method) => {
                                    const selected = data.payment_method_id === method.id;
                                    const feeFlat = Number(method.fee_flat || 0);
                                    const feePct = Number(method.fee_percent || 0);
                                    return (
                                        <label
                                            key={method.id}
                                            className={`rounded-none flex cursor-pointer items-start gap-3 border-2 border-[#111111] p-4 transition-colors ${
                                                selected
                                                    ? 'bg-[#7CE38B] shadow-[3px_3px_0px_#111111]'
                                                    : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="payment_method_id"
                                                value={method.id}
                                                checked={selected}
                                                onChange={() =>
                                                    setData('payment_method_id', method.id)
                                                }
                                                className="mt-1 h-4 w-4 accent-[#111111]"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-sm font-bold text-[#111111]">
                                                        {method.name}
                                                    </span>
                                                    <span className="border border-[#111111] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-bold">
                                                        {method.category?.name || method.payment_provider_id}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs font-medium text-[#111111]/85">
                                                    Provider: {method.provider?.name || method.payment_provider_id}
                                                    {(feeFlat > 0 || feePct > 0) && method.fee_bearer === 'DONOR'
                                                        ? ` • Biaya Admin: ${feeFlat > 0 ? formatRupiah(feeFlat) : ''}${feeFlat > 0 && feePct > 0 ? ' + ' : ''}${feePct > 0 ? `${feePct}%` : ''}`
                                                        : ' • Bebas Biaya Admin'}
                                                </p>
                                            </div>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </BrutalCard>
                </div>

                {/* Kolom Kanan: Ringkasan Tagihan Awal */}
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
                                        {product?.name}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span className="rounded-none border border-[#111111] bg-[#F5D547] px-2 py-0.5 font-mono font-bold tabular-nums text-[#111111]">
                                            Durasi: {durationMeta.label}
                                        </span>
                                        <Link
                                            href={`/catalog/${product?.slug}`}
                                            className="font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                                        >
                                            Ubah Produk / Durasi
                                        </Link>
                                    </div>
                                    <div className="mt-2 font-mono text-xs text-[#111111]/75">
                                        Domain: {data.target_domain || '-'}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <span className="text-[#111111]/80">
                                        Harga Paket ({durationMeta.label})
                                    </span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {formatRupiah(planAmount)}
                                    </span>
                                </div>

                                {setupFee > 0 && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-[#111111]/80">Biaya Setup Awal</span>
                                        <span className="font-mono font-bold tabular-nums">
                                            {formatRupiah(setupFee)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
                                    <span className="text-[#111111]/80">Biaya Layanan</span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {formatRupiah(gatewayFee)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-base font-bold">
                                        Total Tagihan
                                    </span>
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
                                    disabled={processing || paymentMethods.length === 0}
                                >
                                    <span>
                                        {processing
                                            ? 'Memproses...'
                                            : 'Buat Invoice & Aktivasi'}
                                    </span>
                                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                                </BrutalButton>
                            </div>

                            <div className="mt-4 flex items-start gap-2 border-2 border-[#111111] bg-[#FDF8EE] p-3 text-xs font-medium text-[#111111]/85">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 stroke-[2.2]" />
                                <span>
                                    Setelah pembayaran terverifikasi via Webhook, langganan &amp; License Key akan aktif otomatis.
                                </span>
                            </div>
                        </BrutalCard>
                    </div>
                </div>
            </form>
        </GuestLayout>
    );
}
