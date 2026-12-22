import React, { useEffect, useMemo } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, CreditCard, Globe, ShieldCheck, ShoppingCart } from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
} from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';
import { clearPendingCheckout } from '../../../Utils/checkoutIntent';

const DURATION_LABELS = {
    1: '1 Bulan',
    3: '3 Bulan',
    6: '6 Bulan',
    12: '1 Tahun',
};

export default function Checkout({
    cart: propCart,
    paymentMethods = [],
    affiliateRef = '',
    ownReferralCode = '',
    selfReferralNotice = null,
}) {
    const { auth, cart: sharedCart } = usePage().props;
    const cart = propCart || sharedCart || { items: [], total_qty: 0, subtotal_amount: 0 };
    const items = cart.items || [];
    const initialMethodId = paymentMethods[0]?.id || '';

    const memberUser = auth?.member ?? auth?.user;

    const { data, setData, post, processing, errors } = useForm({
        client_name: memberUser?.name || '',
        billing_email: memberUser?.email || '',
        target_domain: '',
        payment_method_id: initialMethodId,
        auto_renew: false,
        referral_code: affiliateRef || '',
    });

    useEffect(() => {
        clearPendingCheckout();
    }, []);

    const selectedMethod = useMemo(
        () => paymentMethods.find((m) => m.id === data.payment_method_id) || null,
        [paymentMethods, data.payment_method_id]
    );

    const baseAmount = Number(cart.subtotal_amount || 0);

    const gatewayFee = useMemo(() => {
        if (!selectedMethod || selectedMethod.fee_bearer !== 'DONOR') return 0;
        const flat = Number(selectedMethod.fee_flat || 0);
        const pct = Number(selectedMethod.fee_percent || 0);
        return flat + Math.round(baseAmount * (pct / 100));
    }, [selectedMethod, baseAmount]);

    const total = baseAmount + gatewayFee;

    const isSelfReferral = Boolean(
        ownReferralCode &&
            data.referral_code.trim().toUpperCase() === ownReferralCode.toUpperCase()
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isSelfReferral) return;
        post('/billing/checkout', {
            onSuccess: () => clearPendingCheckout(),
        });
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
                    Lengkapi data klien, domain target, dan metode pembayaran untuk menerbitkan Invoice &amp; License Key dari keranjang Anda.
                </p>
            </div>

            {items.length === 0 ? (
                <BrutalCard shadow="lg" className="text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border-2 border-[#111111] bg-[#FDF8EE]">
                        <ShoppingCart className="h-7 w-7 stroke-[2.2]" />
                    </div>
                    <h2 className="text-lg font-bold text-[#111111]">
                        Keranjang Checkout Masih Kosong
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#111111]/75">
                        Tambahkan satu atau beberapa paket langganan dari katalog terlebih dahulu sebelum melanjutkan checkout.
                    </p>
                    <div className="mt-5">
                        <BrutalButton href="/" variant="primary" size="md">
                            Kembali ke Katalog Produk
                        </BrutalButton>
                    </div>
                </BrutalCard>
            ) : (
                <form
                    onSubmit={handleSubmit}
                    className="grid w-full grid-cols-1 gap-6 lg:grid-cols-12"
                >
                    {/* Kolom Kiri: Data Klien & Metode Pembayaran */}
                    <div className="space-y-6 lg:col-span-8">
                        {selfReferralNotice && (
                            <div className="border-2 border-[#111111] bg-[#F5D547]/40 p-3 text-xs font-bold text-[#111111]">
                                {selfReferralNotice}
                            </div>
                        )}
                        {errors.cart && (
                            <div className="border-2 border-[#111111] bg-[#F27D93] p-3 text-xs font-bold text-[#111111]">
                                {errors.cart}
                            </div>
                        )}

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

                            <div className="mt-4">
                                <BrutalInput
                                    label="Kode Affiliate / Referral (Opsional)"
                                    name="referral_code"
                                    value={data.referral_code}
                                    onChange={(e) =>
                                        setData('referral_code', e.target.value.toUpperCase())
                                    }
                                    placeholder="AFF-XXXXXX"
                                    helperText="Otomatis terisi jika Anda mengakses melalui link affiliate, atau masukkan manual."
                                    error={
                                        isSelfReferral
                                            ? 'Anda tidak dapat menggunakan link affiliate milik sendiri.'
                                            : errors.referral_code
                                    }
                                    inputClassName="font-mono uppercase"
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

                    {/* Kolom Kanan: Ringkasan Item Keranjang (Read-Only) & Total */}
                    <div className="lg:col-span-4">
                        <div className="lg:sticky lg:top-6">
                            <BrutalCard
                                shadow="lg"
                                header={
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs font-bold uppercase tracking-widest">
                                            RINGKASAN KERANJANG
                                        </span>
                                        <Link
                                            href="/cart"
                                            className="text-xs font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                                        >
                                            Ubah Keranjang
                                        </Link>
                                    </div>
                                }
                            >
                                <div className="space-y-3 text-sm">
                                    <div className="divide-y-2 divide-[#111111]/20 border-b-2 border-[#111111] pb-3">
                                        {items.map((item) => (
                                            <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="font-bold text-[#111111]">
                                                        {item.product_name}
                                                    </span>
                                                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums">
                                                        {formatRupiah(item.subtotal)}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#111111]/80">
                                                    <span className="border border-[#111111] bg-[#F5D547] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#111111]">
                                                        {DURATION_LABELS[item.duration_months] || `${item.duration_months} Bulan`}
                                                    </span>
                                                    <span className="font-mono">
                                                        Qty {item.qty} × {formatRupiah(item.unit_price)}
                                                    </span>
                                                </div>
                                                {item.setup_fee > 0 && (
                                                    <div className="mt-0.5 font-mono text-[11px] text-[#111111]/70">
                                                        Setup: {formatRupiah(item.setup_fee)} × {item.qty}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>

                                    <div className="font-mono text-xs text-[#111111]/75">
                                        Domain: {data.target_domain || '-'}
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span className="text-[#111111]/80">
                                            Subtotal ({cart.total_qty} item)
                                        </span>
                                        <span className="font-mono font-bold tabular-nums">
                                            {formatRupiah(baseAmount)}
                                        </span>
                                    </div>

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
                                        disabled={
                                            processing ||
                                            paymentMethods.length === 0 ||
                                            isSelfReferral
                                        }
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
                                        Setelah pembayaran terverifikasi via Webhook, seluruh langganan &amp; License Key akan aktif otomatis.
                                    </span>
                                </div>
                            </BrutalCard>
                        </div>
                    </div>
                </form>
            )}
        </GuestLayout>
    );
}
