import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CreditCard,
    FileText,
    Globe,
    KeyRound,
    Webhook,
} from 'lucide-react';
import BillingLayout from '../../../Layouts/Client/BillingLayout';
import { BrutalBadge, BrutalButton, BrutalCard } from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';

const STATUS_META = {
    ACTIVE: {
        badgeText: '✓ Aktif',
        badgeVariant: 'success',
        licenseText: '✓ License Key Aktif • Domain Terikat',
        licenseVariant: 'success',
    },
    GRACE_PERIOD: {
        badgeText: '⚠ Masa Tenggang',
        badgeVariant: 'warning',
        licenseText: '⚠ License Key Aktif • Grace Period',
        licenseVariant: 'warning',
    },
    PENDING: {
        badgeText: '⟳ Menunggu Bayar',
        badgeVariant: 'primary',
        licenseText: '⟳ Menunggu Aktivasi',
        licenseVariant: 'neutral',
    },
    SUSPENDED: {
        badgeText: '✕ Suspended',
        badgeVariant: 'danger',
        licenseText: '✕ License Key Ditangguhkan',
        licenseVariant: 'danger',
    },
    EXPIRED: {
        badgeText: '✕ Kedaluwarsa',
        badgeVariant: 'danger',
        licenseText: '✕ Lisensi Kedaluwarsa',
        licenseVariant: 'danger',
    },
};

export default function Portal({ client, subscription, invoices = [] }) {
    const [renewing, setRenewing] = useState(false);

    const statusKey = subscription?.status || client?.status || 'PENDING';
    const statusMeta = STATUS_META[statusKey] ?? STATUS_META.PENDING;

    const handleRenew = () => {
        if (!subscription?.id) return;
        setRenewing(true);
        router.post(
            `/billing/portal/renew/${subscription.id}`,
            {},
            {
                onFinish: () => setRenewing(false),
            }
        );
    };

    return (
        <BillingLayout maxWidth="max-w-4xl">
            <Head title="Portal Klien" />

            {/* Header Profil Klien */}
            <section className="mb-6 border-b-2 border-[#111111] pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3.5">
                        <div className="rounded-none flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#111111] bg-[#F5D547] text-lg font-bold tracking-tight text-[#111111] shadow-[3px_3px_0px_#111111]">
                            {client?.initials || 'CL'}
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold tracking-tight text-[#111111] sm:text-2xl">
                                {client?.company_name}
                            </h1>
                            <p className="mt-0.5 font-mono text-xs font-medium text-[#111111]/80 sm:text-sm">
                                {client?.billing_email}
                            </p>
                        </div>
                    </div>

                    <div className="self-start sm:self-center">
                        <BrutalBadge
                            variant={statusMeta.badgeVariant}
                            className="px-3 py-1.5 text-xs sm:text-sm"
                        >
                            {statusMeta.badgeText}
                        </BrutalBadge>
                    </div>
                </div>

                {subscription && (
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                        <BrutalBadge variant="neutral" tabular className="px-3 py-1.5">
                            {subscription.plan_name} • {formatRupiah(subscription.amount)} / {subscription.duration_months} bln
                        </BrutalBadge>
                        {subscription.expires_at && (
                            <BrutalBadge variant="neutral" tabular className="px-3 py-1.5">
                                Aktif sampai {subscription.expires_at}
                            </BrutalBadge>
                        )}
                    </div>
                )}
            </section>

            {/* Kartu Utama: Ringkasan Status Langganan & Lisensi Website */}
            {!subscription ? (
                <BrutalCard className="mb-6" shadow="lg">
                    <div className="space-y-4 text-center">
                        <h2 className="text-lg font-bold text-[#111111]">
                            Belum Ada Langganan Aktif
                        </h2>
                        <p className="text-sm font-medium text-[#111111]/75">
                            Pilih paket langganan website di katalog untuk menerbitkan License Key dan mengikat domain Anda.
                        </p>
                        <div className="mx-auto max-w-xs">
                            <BrutalButton href="/" variant="primary" size="lg" fullWidth>
                                Checkout
                            </BrutalButton>
                        </div>
                    </div>
                </BrutalCard>
            ) : (
                <BrutalCard className="mb-6" shadow="lg">
                    {/* Baris atas: label kiri & kode lisensi kanan */}
                    <div className="flex flex-col gap-2 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                            LANGGANAN &amp; LISENSI
                        </span>

                        <span className="rounded-none inline-flex items-center gap-1.5 self-start border-2 border-[#111111] bg-[#FDF8EE] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111111] sm:self-auto">
                            <KeyRound className="h-3.5 w-3.5 stroke-[2.2]" />
                            {subscription.license_key}
                        </span>
                    </div>

                    {/* Domain Website Klien & Status Lisensi */}
                    <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                                <Globe className="h-4 w-4 stroke-[2.2] text-[#111111]" />
                                <span>Website Klien (Domain Terikat)</span>
                            </div>
                            <h2 className="mt-1 font-mono text-xl font-bold tracking-tight text-[#111111] sm:text-2xl">
                                {subscription.domain}
                            </h2>
                        </div>

                        <div className="flex flex-col items-start gap-2 sm:items-end">
                            <BrutalBadge variant={statusMeta.licenseVariant}>
                                {statusMeta.licenseText}
                            </BrutalBadge>
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums text-[#111111]/75">
                                <Webhook className="h-3.5 w-3.5 stroke-[2.2]" />
                                {subscription.last_verified_at
                                    ? `Verifikasi terakhir: ${subscription.last_verified_at}`
                                    : 'API Verify: /api/v1/license/verify'}
                            </span>
                        </div>
                    </div>

                    {/* Rincian Tagihan Berikutnya */}
                    <div className="mt-5 border-2 border-[#111111] bg-[#FDF8EE] p-4">
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                            <span className="text-sm font-bold text-[#111111]">
                                Biaya perpanjangan ({subscription.duration_months} bulan)
                            </span>
                            <span className="font-mono text-lg font-bold tabular-nums text-[#111111]">
                                {formatRupiah(subscription.amount)}
                            </span>
                        </div>
                        <div className="mt-2 flex flex-col gap-1 border-t border-[#111111]/25 pt-2 text-xs font-medium text-[#111111]/85 sm:flex-row sm:items-center sm:justify-between">
                            <span className="inline-flex items-center gap-1.5">
                                <CreditCard className="h-3.5 w-3.5 stroke-[2.2]" />
                                Metode bayar:{' '}
                                <strong className="font-bold">
                                    {subscription.payment_method_label}
                                </strong>
                            </span>
                            <span className="tabular-nums">
                                Jatuh tempo:{' '}
                                <strong>{subscription.expires_at || 'Menunggu Aktivasi'}</strong>
                            </span>
                        </div>
                    </div>

                    {/* Blok Peringatan Masa Tenggang */}
                    {subscription.status === 'GRACE_PERIOD' && (
                        <div
                            role="alert"
                            className="rounded-none mt-5 border-2 border-[#111111] bg-[#F79E38] p-4 text-[#111111]"
                        >
                            <div className="flex items-start gap-3">
                                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 stroke-[2.4]" />
                                <div className="text-xs leading-relaxed sm:text-sm">
                                    <p className="font-bold uppercase tracking-wide tabular-nums">
                                        Peringatan Masa Tenggang (Grace Period:{' '}
                                        {subscription.remaining_grace_days} Hari Tersisa)
                                    </p>
                                    <p className="mt-1 font-medium tabular-nums">
                                        Masa aktif langganan telah berakhir. Batas akhir Grace Period hingga{' '}
                                        <strong>{subscription.grace_ends_at}</strong>. Segera klik Perpanjang agar lisensi domain{' '}
                                        <span className="font-mono font-bold">{subscription.domain}</span> tidak ditangguhkan otomatis.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* HANYA 2 Tombol Aksi Utama: Checkout & Perpanjang */}
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <BrutalButton
                            href="/"
                            variant="primary"
                            size="lg"
                            fullWidth
                        >
                            Checkout
                        </BrutalButton>
                        <BrutalButton
                            variant="success"
                            size="lg"
                            fullWidth
                            onClick={handleRenew}
                            disabled={renewing}
                        >
                            {renewing ? 'Membuat Tagihan...' : 'Perpanjang'}
                        </BrutalButton>
                    </div>
                </BrutalCard>
            )}

            {/* Kartu Kedua: Riwayat Invoice (Read-Only) */}
            <BrutalCard
                shadow="lg"
                padding="p-0"
                header={
                    <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111] sm:text-sm">
                            RIWAYAT INVOICE
                        </span>
                        <BrutalBadge variant="neutral" tabular>
                            {invoices.length} Transaksi
                        </BrutalBadge>
                    </div>
                }
            >
                <div className="divide-y-2 divide-[#111111]">
                    {invoices.length === 0 ? (
                        <div className="p-6 text-center text-sm font-medium text-[#111111]/70">
                            Belum ada riwayat transaksi.
                        </div>
                    ) : (
                        invoices.map((inv) => {
                            const isPaid = inv.status === 'PAID';
                            return (
                                <div
                                    key={inv.id}
                                    className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div
                                            className={`rounded-none flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#111111] ${
                                                isPaid ? 'bg-[#FDF8EE]' : 'bg-[#F27D93]/35'
                                            }`}
                                        >
                                            <FileText className="h-5 w-5 stroke-[2.2] text-[#111111]" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    href={`/billing/status/${inv.id}`}
                                                    className="font-mono text-sm font-bold tabular-nums text-[#111111] underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                                                >
                                                    {inv.id}
                                                </Link>
                                                <BrutalBadge variant={isPaid ? 'success' : 'danger'}>
                                                    {inv.status_label}
                                                </BrutalBadge>
                                            </div>
                                            <p className="mt-1 text-sm font-bold text-[#111111]">
                                                {inv.description}
                                            </p>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tabular-nums text-[#111111]/75">
                                                <span>Tanggal: {inv.date}</span>
                                                <span>•</span>
                                                <span>{inv.payment_method}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-[#111111]/20 pt-2 sm:border-t-0 sm:pt-0 sm:text-right">
                                        <span className="font-mono text-base font-bold tabular-nums text-[#111111]">
                                            {formatRupiah(inv.amount)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </BrutalCard>
        </BillingLayout>
    );
}
