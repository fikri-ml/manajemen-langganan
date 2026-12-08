import React from 'react';
import { Head } from '@inertiajs/react';
import {
    AlertTriangle,
    CreditCard,
    FileText,
    Globe,
    KeyRound,
    Webhook,
} from 'lucide-react';
import BillingLayout from '../../Layouts/BillingLayout';
import { BrutalBadge, BrutalButton, BrutalCard } from '../../Components/Brutal';

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

const STATUS_META = {
    active: {
        badgeText: '✓ Aktif',
        badgeVariant: 'success',
        licenseText: '✓ License Key Aktif • Domain Terikat',
        licenseVariant: 'success',
    },
    past_due: {
        badgeText: '⚠ Masa Tenggang',
        badgeVariant: 'warning',
        licenseText: '⚠ License Key Aktif • Grace Period',
        licenseVariant: 'warning',
    },
    suspended: {
        badgeText: '✕ Suspended',
        badgeVariant: 'danger',
        licenseText: '✕ License Key Ditangguhkan',
        licenseVariant: 'danger',
    },
};

const DUMMY_CLIENT = {
    initials: 'MK',
    company_name: 'PT Maju Karya Digital',
    billing_email: 'billing@majukarya.co.id',
    status: 'past_due',
    plan_badge: 'Paket Pro • Rp 500.000/bln',
    valid_until: 'Aktif sampai 7 Januari 2027',
};

const DUMMY_SUBSCRIPTION = {
    license_key: 'LIC-MKD-2026-8841',
    domain: 'app.majukarya.co.id',
    license_status_label: 'License Key Aktif • Domain Terikat',
    next_billing_amount: 'Rp 5.000.000/tahun',
    next_billing_date: '15 Desember 2026',
    payment_method_label: 'Auto-debit Xendit • Kartu/E-Wallet',
    grace_period: {
        remaining_days: 3,
        deadline: '11 Desember 2026',
        message:
            'Tagihan perpanjangan INV-2026-0891 melewati tanggal jatuh tempo. Anda berada dalam Grace Period selama 3 hari hingga 11 Desember 2026. Jika melewati batas waktu, validasi License Key dan akses panel admin app.majukarya.co.id akan ditangguhkan otomatis.',
    },
    webhook_sync: {
        status: 'Terhubung',
        last_synced_at: '08 Des 2026, 13:40 WIB',
    },
    pending_invoice: 'INV-2026-0891',
};

const DUMMY_INVOICES = [
    {
        id: 'INV-2026-0891',
        date: '01 Des 2026',
        description: 'Perpanjangan Paket Pro Tahunan (app.majukarya.co.id)',
        amount: 5000000,
        status: 'unpaid',
        status_label: 'Belum Dibayar',
        payment_method: 'Auto-debit Xendit • Kartu/E-Wallet',
    },
    {
        id: 'INV-2026-0614',
        date: '15 Sep 2026',
        description: 'Add-on Dedicated Webhook Sync & Multi-Region Backup',
        amount: 750000,
        status: 'paid',
        status_label: 'Lunas',
        payment_method: 'Invoice Otomatis VA/QRIS',
    },
    {
        id: 'INV-2026-0209',
        date: '07 Jan 2026',
        description: 'Langganan Paket Pro Tahunan • Siklus 2026',
        amount: 5000000,
        status: 'paid',
        status_label: 'Lunas',
        payment_method: 'Auto-debit Xendit • Kartu/E-Wallet',
    },
    {
        id: 'INV-2026-0102',
        date: '05 Jan 2026',
        description: 'Biaya Setup Awal, Konfigurasi Domain & SSL Wildcard',
        amount: 1500000,
        status: 'paid',
        status_label: 'Lunas',
        payment_method: 'Invoice Otomatis VA/QRIS',
    },
];

export default function Portal() {
    const client = DUMMY_CLIENT;
    const subscription = DUMMY_SUBSCRIPTION;
    const invoices = DUMMY_INVOICES;
    const statusMeta = STATUS_META[client.status] ?? STATUS_META.active;

    return (
        <BillingLayout maxWidth="max-w-4xl">
            <Head title="Portal Klien" />

            {/* Header Profil Klien */}
            <section className="mb-6 border-b-2 border-[#111111] pb-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3.5">
                        <div className="rounded-none flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#111111] bg-[#F5D547] text-lg font-bold tracking-tight text-[#111111] shadow-[3px_3px_0px_#111111]">
                            {client.initials}
                        </div>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold tracking-tight text-[#111111] sm:text-2xl">
                                {client.company_name}
                            </h1>
                            <p className="mt-0.5 font-mono text-xs font-medium text-[#111111]/80 sm:text-sm">
                                {client.billing_email}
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

                {/* Dua badge kotak di bawah nama */}
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <BrutalBadge variant="neutral" tabular className="px-3 py-1.5">
                        {client.plan_badge}
                    </BrutalBadge>
                    <BrutalBadge variant="neutral" tabular className="px-3 py-1.5">
                        {client.valid_until}
                    </BrutalBadge>
                </div>
            </section>

            {/* Kartu Utama: Ringkasan Status Langganan & Lisensi Website */}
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
                            <span>Website Klien (Domain Aktif)</span>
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
                            Webhook Sync: {subscription.webhook_sync.status} •{' '}
                            {subscription.webhook_sync.last_synced_at}
                        </span>
                    </div>
                </div>

                {/* Rincian Tagihan Berikutnya */}
                <div className="mt-5 border-2 border-[#111111] bg-[#FDF8EE] p-4">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-sm font-bold text-[#111111]">
                            Tagihan berikutnya
                        </span>
                        <span className="font-mono text-lg font-bold tabular-nums text-[#111111]">
                            {subscription.next_billing_amount}
                        </span>
                    </div>
                    <div className="mt-2 flex flex-col gap-1 border-t border-[#111111]/25 pt-2 text-xs font-medium text-[#111111]/85 sm:flex-row sm:items-center sm:justify-between">
                        <span className="inline-flex items-center gap-1.5">
                            <CreditCard className="h-3.5 w-3.5 stroke-[2.2]" />
                            Metode bayar aktif:{' '}
                            <strong className="font-bold">
                                {subscription.payment_method_label}
                            </strong>
                        </span>
                        <span className="tabular-nums">
                            Jatuh tempo siklus:{' '}
                            <strong>{subscription.next_billing_date}</strong>
                        </span>
                    </div>
                </div>

                {/* Blok Peringatan Masa Tenggang */}
                {client.status === 'past_due' && (
                    <div
                        role="alert"
                        className="rounded-none mt-5 border-2 border-[#111111] bg-[#F79E38] p-4 text-[#111111]"
                    >
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 stroke-[2.4]" />
                            <div className="text-xs leading-relaxed sm:text-sm">
                                <p className="font-bold uppercase tracking-wide tabular-nums">
                                    Peringatan Masa Tenggang (Grace Period:{' '}
                                    {subscription.grace_period.remaining_days} Hari Tersisa)
                                </p>
                                <p className="mt-1 font-medium tabular-nums">
                                    {subscription.grace_period.message}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* HANYA 2 Tombol Aksi Utama: Checkout & Perpanjang */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <BrutalButton
                        href="/billing/checkout"
                        variant="primary"
                        size="lg"
                        fullWidth
                    >
                        Checkout
                    </BrutalButton>
                    <BrutalButton
                        href={`/billing/status/${subscription.pending_invoice}`}
                        variant="success"
                        size="lg"
                        fullWidth
                    >
                        Perpanjang
                    </BrutalButton>
                </div>
            </BrutalCard>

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
                    {invoices.map((inv) => {
                        const isPaid = inv.status === 'paid';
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
                                            <span className="font-mono text-sm font-bold tabular-nums text-[#111111]">
                                                {inv.id}
                                            </span>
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
                    })}
                </div>
            </BrutalCard>
        </BillingLayout>
    );
}
