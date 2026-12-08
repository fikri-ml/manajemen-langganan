import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    Copy,
    CreditCard,
    Download,
    FileText,
    Globe,
    KeyRound,
    Mail,
    Receipt,
    RefreshCw,
    ShieldAlert,
    Webhook,
    XCircle,
} from 'lucide-react';
import BillingLayout from '../../Layouts/BillingLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
    BrutalInput,
    BrutalModal,
} from '../../Components/Brutal';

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

export default function Portal({ client, subscription, invoices }) {
    const [statusMode, setStatusMode] = useState(client.status || 'past_due');
    const [copiedKey, setCopiedKey] = useState(false);

    // Interactive state for footer modals
    const [billingEmail, setBillingEmail] = useState(client.billing_email);
    const [emailDraft, setEmailDraft] = useState(client.billing_email);
    const [emailModalOpen, setEmailModalOpen] = useState(false);

    const [paymentMethodId, setPaymentMethodId] = useState(subscription.payment_method_id);
    const [paymentMethodLabel, setPaymentMethodLabel] = useState(subscription.payment_method_label);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [exportOptions, setExportOptions] = useState({
        invoices: true,
        webhookConfig: true,
        dbSnapshot: false,
    });
    const [cancelRequested, setCancelRequested] = useState(false);

    const [receiptInvoice, setReceiptInvoice] = useState(null);

    const statusMeta = STATUS_META[statusMode] ?? STATUS_META.active;

    const handleCopyLicense = () => {
        if (navigator?.clipboard) {
            navigator.clipboard.writeText(subscription.license_key);
        }
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 1800);
    };

    const handleSaveEmail = (e) => {
        e.preventDefault();
        if (!emailDraft.trim()) return;
        setBillingEmail(emailDraft.trim());
        setEmailModalOpen(false);
    };

    const handleSavePaymentMethod = (method) => {
        setPaymentMethodId(method.id);
        setPaymentMethodLabel(method.label);
        setPaymentModalOpen(false);
    };

    const handleConfirmCancel = () => {
        setCancelRequested(true);
        setStatusMode('suspended');
        setCancelModalOpen(false);
    };

    return (
        <BillingLayout maxWidth="max-w-4xl">
            <Head title="Portal Klien" />

            {/* Simulasi Status Langganan (Demo Switcher) */}
            <div className="mb-5 flex flex-col gap-2 border-2 border-[#111111] bg-[#FFFFFF] px-4 py-2.5 shadow-[3px_3px_0px_#111111] sm:flex-row sm:items-center sm:justify-between">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                    Simulasi Status Langganan:
                </span>
                <div className="flex flex-wrap gap-2">
                    {[
                        { key: 'active', label: '✓ Aktif', activeBg: 'bg-[#7CE38B]' },
                        { key: 'past_due', label: '⚠ Masa Tenggang', activeBg: 'bg-[#F79E38]' },
                        { key: 'suspended', label: '✕ Suspended', activeBg: 'bg-[#F27D93]' },
                    ].map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            onClick={() => setStatusMode(opt.key)}
                            className={`rounded-none cursor-pointer border-2 border-[#111111] px-2.5 py-1 text-xs font-bold ${
                                statusMode === opt.key
                                    ? `${opt.activeBg} shadow-[2px_2px_0px_#111111]`
                                    : 'bg-[#FDF8EE] hover:bg-[#FFFFFF]'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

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
                                {billingEmail}
                            </p>
                        </div>
                    </div>

                    <div className="self-start sm:self-center">
                        <BrutalBadge variant={statusMeta.badgeVariant} className="px-3 py-1.5 text-xs sm:text-sm">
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

            {/* Kartu Utama: Status Langganan & Lisensi Website */}
            <BrutalCard className="mb-6" shadow="lg">
                {/* Baris atas: label kiri & kode lisensi kanan */}
                <div className="flex flex-col gap-2 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                        LANGGANAN &amp; LISENSI
                    </span>

                    <div className="flex items-center gap-2">
                        <span className="rounded-none inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FDF8EE] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111111]">
                            <KeyRound className="h-3.5 w-3.5 stroke-[2.2]" />
                            {subscription.license_key}
                        </span>
                        <button
                            type="button"
                            onClick={handleCopyLicense}
                            className="rounded-none inline-flex cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#FFFFFF] px-2 py-1 text-xs font-bold hover:bg-[#F5D547]"
                            title="Salin License Key"
                        >
                            {copiedKey ? (
                                <>
                                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                    <span>Disalin</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="h-3.5 w-3.5 stroke-[2.2]" />
                                    <span>Salin</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Domain Website Klien & Status Lisensi */}
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#111111]/70">
                            <Globe className="h-4 w-4 stroke-[2.2] text-[#111111]" />
                            <span>Website Klien (Domain Terdaftar)</span>
                        </div>
                        <h2 className="mt-1 font-mono text-xl font-bold tracking-tight text-[#111111] sm:text-2xl">
                            {subscription.domain}
                        </h2>
                    </div>

                    <div className="flex flex-col items-start gap-2 sm:items-end">
                        <BrutalBadge variant={statusMeta.licenseVariant}>
                            {statusMeta.licenseText}
                        </BrutalBadge>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#111111]/75 tabular-nums">
                            <Webhook className="h-3.5 w-3.5 stroke-[2.2]" />
                            Webhook Sync: {subscription.webhook_sync.status} • {subscription.webhook_sync.last_synced_at}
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
                            Metode bayar aktif: <strong className="font-bold">{paymentMethodLabel}</strong>
                        </span>
                        <span className="tabular-nums">
                            Jatuh tempo siklus: <strong>{subscription.next_billing_date}</strong>
                        </span>
                    </div>
                </div>

                {/* Blok Peringatan Dinamis (Masa Tenggang / Suspended) */}
                {statusMode === 'past_due' && (
                    <div
                        role="alert"
                        className="rounded-none mt-5 border-2 border-[#111111] bg-[#F79E38] p-4 text-[#111111]"
                    >
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 stroke-[2.4]" />
                            <div className="text-xs leading-relaxed sm:text-sm">
                                <p className="font-bold uppercase tracking-wide tabular-nums">
                                    Peringatan Masa Tenggang (Grace Period: {subscription.grace_period.remaining_days} Hari Tersisa)
                                </p>
                                <p className="mt-1 font-medium tabular-nums">
                                    {subscription.grace_period.message}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {statusMode === 'suspended' && (
                    <div
                        role="alert"
                        className="rounded-none mt-5 border-2 border-[#111111] bg-[#F27D93] p-4 text-[#111111]"
                    >
                        <div className="flex items-start gap-3">
                            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 stroke-[2.4]" />
                            <div className="text-xs leading-relaxed sm:text-sm">
                                <p className="font-bold uppercase tracking-wide">
                                    Langganan &amp; Lisensi Ditangguhkan (Suspended)
                                </p>
                                <p className="mt-1 font-medium">
                                    {cancelRequested
                                        ? 'Permintaan berhenti langganan telah diproses. Lisensi domain dinonaktifkan dan data arsip Anda siap diunduh.'
                                        : 'Masa tenggang telah berakhir. Akses panel admin website klien dan sinkronisasi Webhook Sync dihentikan sementara hingga tagihan dilunasi.'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tombol Aksi Utama Lebar Penuh */}
                <div className="mt-5">
                    {statusMode === 'active' ? (
                        <BrutalButton
                            href="/billing/checkout"
                            variant="primary"
                            size="lg"
                            fullWidth
                        >
                            Kelola / Perpanjang Langganan
                        </BrutalButton>
                    ) : (
                        <BrutalButton
                            href={`/billing/status/${subscription.pending_invoice}`}
                            variant="primary"
                            size="lg"
                            fullWidth
                        >
                            Bayar Tagihan Sekarang ({subscription.pending_invoice})
                        </BrutalButton>
                    )}
                </div>
            </BrutalCard>

            {/* Kartu Kedua: Riwayat Invoice & Transaksi */}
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
                                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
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
                                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#111111]/75 tabular-nums">
                                            <span>Tanggal: {inv.date}</span>
                                            <span>•</span>
                                            <span>{inv.payment_method}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-row items-center justify-between gap-3 border-t border-[#111111]/20 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                                    <span className="font-mono text-base font-bold tabular-nums text-[#111111]">
                                        {formatRupiah(inv.amount)}
                                    </span>
                                    {isPaid ? (
                                        <button
                                            type="button"
                                            onClick={() => setReceiptInvoice(inv)}
                                            className="rounded-none inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#111111] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#111111] hover:bg-[#FDF8EE]"
                                        >
                                            <Download className="h-3.5 w-3.5 stroke-[2.2]" />
                                            Unduh Kuitansi
                                        </button>
                                    ) : (
                                        <Link
                                            href={`/billing/status/${inv.id}`}
                                            className="rounded-none inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#F5D547] px-3 py-1.5 text-xs font-bold shadow-[3px_3px_0px_#111111] hover:bg-[#f2cc26]"
                                        >
                                            <Receipt className="h-3.5 w-3.5 stroke-[2.2]" />
                                            Bayar Invoice
                                        </Link>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </BrutalCard>

            {/* Footer Aksi */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                    <BrutalButton
                        variant="secondary"
                        size="sm"
                        onClick={() => setPaymentModalOpen(true)}
                    >
                        <RefreshCw className="h-3.5 w-3.5 stroke-[2.2]" />
                        Ganti metode pembayaran
                    </BrutalButton>
                    <BrutalButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setEmailDraft(billingEmail);
                            setEmailModalOpen(true);
                        }}
                    >
                        <Mail className="h-3.5 w-3.5 stroke-[2.2]" />
                        Ganti email billing
                    </BrutalButton>
                </div>

                <BrutalButton
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelModalOpen(true)}
                >
                    <XCircle className="h-3.5 w-3.5 stroke-[2.2]" />
                    Berhenti langganan
                </BrutalButton>
            </div>

            {/* Modal Ganti Metode Pembayaran */}
            <BrutalModal
                open={paymentModalOpen}
                onClose={() => setPaymentModalOpen(false)}
                title="Ganti Metode Pembayaran"
                headerBg="bg-[#F5D547]"
            >
                <p className="mb-4 text-sm font-medium text-[#111111]/85">
                    Pilih metode pembayaran utama untuk siklus tagihan berikutnya pada domain{' '}
                    <span className="font-mono font-bold">{subscription.domain}</span>.
                </p>
                <div className="space-y-3">
                    {subscription.available_payment_methods.map((method) => {
                        const selected = paymentMethodId === method.id;
                        return (
                            <button
                                key={method.id}
                                type="button"
                                onClick={() => handleSavePaymentMethod(method)}
                                className={`rounded-none w-full cursor-pointer border-2 border-[#111111] p-4 text-left transition-colors ${
                                    selected
                                        ? 'bg-[#7CE38B] shadow-[3px_3px_0px_#111111]'
                                        : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-bold text-[#111111]">
                                        {method.label}
                                    </span>
                                    {selected && (
                                        <BrutalBadge variant="dark">Aktif</BrutalBadge>
                                    )}
                                </div>
                                <p className="mt-1 text-xs font-medium text-[#111111]/80">
                                    {method.description}
                                </p>
                            </button>
                        );
                    })}
                </div>
            </BrutalModal>

            {/* Modal Ganti Email Billing */}
            <BrutalModal
                open={emailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                title="Ganti Email Billing"
                headerBg="bg-[#FDF8EE]"
            >
                <form onSubmit={handleSaveEmail} className="space-y-4">
                    <BrutalInput
                        label="Email Billing Perusahaan"
                        name="billing_email"
                        type="email"
                        value={emailDraft}
                        onChange={(e) => setEmailDraft(e.target.value)}
                        placeholder="finance@perusahaan.co.id"
                        helperText="Seluruh invoice, kuitansi, dan notifikasi Grace Period akan dikirim ke alamat ini."
                        required
                    />
                    <div className="flex justify-end gap-3 pt-2">
                        <BrutalButton
                            variant="secondary"
                            onClick={() => setEmailModalOpen(false)}
                        >
                            Batal
                        </BrutalButton>
                        <BrutalButton type="submit" variant="primary">
                            Simpan Email Billing
                        </BrutalButton>
                    </div>
                </form>
            </BrutalModal>

            {/* Modal Berhenti Langganan + Opsi Export Data */}
            <BrutalModal
                open={cancelModalOpen}
                onClose={() => setCancelModalOpen(false)}
                title="Konfirmasi Berhenti Langganan"
                headerBg="bg-[#F27D93]"
            >
                <div className="space-y-4">
                    <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3.5 text-xs leading-relaxed sm:text-sm">
                        <p className="font-bold text-[#111111]">
                            Dampak Penghentian Langganan:
                        </p>
                        <p className="mt-1 font-medium text-[#111111]/85">
                            License Key <span className="font-mono font-bold">{subscription.license_key}</span> untuk domain{' '}
                            <span className="font-mono font-bold">{subscription.domain}</span> akan dicabut di akhir periode berjalan dan Webhook Sync akan berhenti.
                        </p>
                    </div>

                    <div>
                        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#111111]">
                            Opsi Export Data Sebelum Nonaktif:
                        </p>
                        <div className="space-y-2.5">
                            {[
                                {
                                    key: 'invoices',
                                    label: 'Export seluruh riwayat invoice & kuitansi (CSV + PDF)',
                                },
                                {
                                    key: 'webhookConfig',
                                    label: 'Export konfigurasi domain, SSL & Webhook Sync (JSON)',
                                },
                                {
                                    key: 'dbSnapshot',
                                    label: 'Unduh snapshot database website klien (.sql.gz)',
                                },
                            ].map((item) => (
                                <label
                                    key={item.key}
                                    className="flex cursor-pointer items-center gap-3 border-2 border-[#111111] bg-[#FFFFFF] p-3 text-xs font-bold sm:text-sm"
                                >
                                    <input
                                        type="checkbox"
                                        checked={exportOptions[item.key]}
                                        onChange={(e) =>
                                            setExportOptions((prev) => ({
                                                ...prev,
                                                [item.key]: e.target.checked,
                                            }))
                                        }
                                        className="rounded-none h-4 w-4 accent-[#111111]"
                                    />
                                    <span>{item.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                        <BrutalButton
                            variant="secondary"
                            onClick={() => setCancelModalOpen(false)}
                        >
                            Pertahankan Langganan
                        </BrutalButton>
                        <BrutalButton variant="danger" onClick={handleConfirmCancel}>
                            Konfirmasi Berhenti &amp; Export
                        </BrutalButton>
                    </div>
                </div>
            </BrutalModal>

            {/* Modal Pratinjau Kuitansi */}
            <BrutalModal
                open={Boolean(receiptInvoice)}
                onClose={() => setReceiptInvoice(null)}
                title="Kuitansi Pembayaran Resmi"
                headerBg="bg-[#7CE38B]"
            >
                {receiptInvoice && (
                    <div className="space-y-4">
                        <div className="border-2 border-[#111111] bg-[#FDF8EE] p-4 font-mono text-xs tabular-nums">
                            <div className="flex justify-between border-b border-[#111111]/30 pb-2">
                                <span>NO. INVOICE</span>
                                <span className="font-bold">{receiptInvoice.id}</span>
                            </div>
                            <div className="flex justify-between border-b border-[#111111]/30 py-2">
                                <span>KLIEN</span>
                                <span className="font-bold">{client.company_name}</span>
                            </div>
                            <div className="flex justify-between border-b border-[#111111]/30 py-2">
                                <span>TANGGAL LUNAS</span>
                                <span className="font-bold">{receiptInvoice.date}</span>
                            </div>
                            <div className="flex justify-between border-b border-[#111111]/30 py-2">
                                <span>METODE BAYAR</span>
                                <span className="font-bold">{receiptInvoice.payment_method}</span>
                            </div>
                            <div className="flex justify-between pt-2 text-sm font-bold">
                                <span>TOTAL DIBAYAR</span>
                                <span>{formatRupiah(receiptInvoice.amount)}</span>
                            </div>
                        </div>
                        <p className="text-xs font-medium text-[#111111]/80">
                            Deskripsi: {receiptInvoice.description}
                        </p>
                        <div className="flex justify-end gap-3">
                            <BrutalButton
                                variant="secondary"
                                onClick={() => setReceiptInvoice(null)}
                            >
                                Tutup
                            </BrutalButton>
                            <BrutalButton
                                variant="primary"
                                onClick={() => window.print()}
                            >
                                <Download className="h-4 w-4 stroke-[2.2]" />
                                Cetak / Simpan PDF
                            </BrutalButton>
                        </div>
                    </div>
                )}
            </BrutalModal>
        </BillingLayout>
    );
}
