import React, { useEffect, useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Copy,
    KeyRound,
    Loader2,
    Play,
    RotateCcw,
    Terminal,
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

const DEFAULT_ORDER = {
    invoice: 'INV-2026-0891',
    company_name: 'PT Maju Karya Digital',
    billing_email: 'billing@majukarya.co.id',
    domain: 'app.majukarya.co.id',
    plan_name: 'Paket Pro',
    cycle_label: 'Tahunan',
    payment_method_label: 'Auto-debit Xendit • Kartu/E-Wallet',
    total_amount: 5000000,
    license_key: 'LIC-MKD-2026-8841',
    webhook_endpoint: 'https://app.majukarya.co.id/api/billing/webhook',
    created_at: '08 Des 2026, 13:50 WIB',
};

export default function Status({ invoice = 'INV-2026-0891' }) {
    const order = useMemo(() => {
        try {
            const raw = window.sessionStorage.getItem('billing_demo_order');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.invoice === invoice) {
                    return parsed;
                }
            }
        } catch {
            // Ignore storage restrictions
        }

        return {
            ...DEFAULT_ORDER,
            invoice: invoice || DEFAULT_ORDER.invoice,
        };
    }, [invoice]);

    const stages = useMemo(
        () => [
            {
                step: 1,
                title: '1. Verifikasi Pembayaran Webhook',
                description:
                    'Menerima callback payment.succeeded dari gateway pembayaran & validasi signature HMAC.',
                meta: 'Webhook Event: invoice.paid',
            },
            {
                step: 2,
                title: '2. Provisioning Instance & Database',
                description:
                    'Menyiapkan container aplikasi terisolasi, skema database klien, dan worker antrean.',
                meta: 'Region: ap-southeast-1 (Jakarta)',
            },
            {
                step: 3,
                title: '3. Konfigurasi Domain & SSL',
                description:
                    'Binding DNS domain target, verifikasi CNAME, dan penerbitan sertifikat SSL TLS 1.3.',
                meta: `Target: ${order.domain}`,
            },
            {
                step: 4,
                title: '4. Penerbitan License Key & Kredensial',
                description:
                    'Mengikat License Key ke domain terdaftar dan sinkronisasi status aktif via Webhook Sync.',
                meta: `License: ${order.license_key}`,
            },
        ],
        [order.domain, order.license_key]
    );

    // 1..4 = current active stage; 5 = all 4 stages completed
    const [completedUpTo, setCompletedUpTo] = useState(2);
    const [autoRun, setAutoRun] = useState(true);
    const [copiedLicense, setCopiedLicense] = useState(false);

    useEffect(() => {
        if (!autoRun || completedUpTo >= 4) return;
        const timer = setTimeout(() => {
            setCompletedUpTo((prev) => Math.min(prev + 1, 4));
        }, 1800);
        return () => clearTimeout(timer);
    }, [autoRun, completedUpTo]);

    const isAllDone = completedUpTo >= 4;

    const handleCopyLicense = () => {
        if (navigator?.clipboard) {
            navigator.clipboard.writeText(order.license_key);
        }
        setCopiedLicense(true);
        setTimeout(() => setCopiedLicense(false), 1800);
    };

    return (
        <BillingLayout maxWidth="max-w-4xl">
            <Head title={`Status Aktivasi ${order.invoice}`} />

            {/* Ringkasan Invoice */}
            <BrutalCard className="mb-6" shadow="lg">
                <div className="flex flex-col gap-3 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]/70">
                            STATUS AKTIVASI OTOMATIS
                        </span>
                        <h1 className="mt-1 font-mono text-xl font-bold tabular-nums text-[#111111] sm:text-2xl">
                            {order.invoice}
                        </h1>
                    </div>
                    <BrutalBadge
                        variant={isAllDone ? 'success' : 'warning'}
                        className="self-start px-3 py-1.5 text-xs sm:self-center sm:text-sm"
                    >
                        {isAllDone ? '✓ Aktivasi Selesai & Terikat' : '⟳ Provisioning Berjalan'}
                    </BrutalBadge>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 md:grid-cols-4">
                    <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3">
                        <div className="font-bold uppercase text-[#111111]/70">Klien</div>
                        <div className="mt-1 font-bold text-[#111111]">{order.company_name}</div>
                    </div>
                    <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3">
                        <div className="font-bold uppercase text-[#111111]/70">Domain Target</div>
                        <div className="mt-1 font-mono font-bold text-[#111111]">{order.domain}</div>
                    </div>
                    <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3">
                        <div className="font-bold uppercase text-[#111111]/70">Paket &amp; Siklus</div>
                        <div className="mt-1 font-bold text-[#111111]">
                            {order.plan_name} • {order.cycle_label}
                        </div>
                    </div>
                    <div className="border-2 border-[#111111] bg-[#FDF8EE] p-3">
                        <div className="font-bold uppercase text-[#111111]/70">Total Tagihan</div>
                        <div className="mt-1 font-mono font-bold tabular-nums text-[#111111]">
                            {formatRupiah(order.total_amount)}
                        </div>
                    </div>
                </div>
            </BrutalCard>

            {/* Kontrol Simulasi Pipeline */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-2 border-[#111111] bg-[#FFFFFF] px-4 py-3 shadow-[3px_3px_0px_#111111]">
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                    Simulasi Progres Webhook ({Math.min(completedUpTo, 4)}/4 Tahap)
                </span>
                <div className="flex flex-wrap gap-2">
                    <BrutalButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setAutoRun(false);
                            setCompletedUpTo((prev) => Math.min(prev + 1, 4));
                        }}
                        disabled={isAllDone}
                    >
                        <Play className="h-3.5 w-3.5 stroke-[2.2]" />
                        Tahap Berikutnya
                    </BrutalButton>
                    <BrutalButton
                        variant="success"
                        size="sm"
                        onClick={() => {
                            setAutoRun(false);
                            setCompletedUpTo(4);
                        }}
                        disabled={isAllDone}
                    >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                        Selesaikan Semua
                    </BrutalButton>
                    <BrutalButton
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setCompletedUpTo(1);
                            setAutoRun(true);
                        }}
                    >
                        <RotateCcw className="h-3.5 w-3.5 stroke-[2.2]" />
                        Ulangi Simulasi
                    </BrutalButton>
                </div>
            </div>

            {/* 4 Tahap Progres Otomatis */}
            <BrutalCard
                className="mb-6"
                shadow="lg"
                padding="p-0"
                header={
                    <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase tracking-widest sm:text-sm">
                            PIPELINE PROVISIONING &amp; LISENSI
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums">
                            {Math.round((Math.min(completedUpTo, 4) / 4) * 100)}%
                        </span>
                    </div>
                }
            >
                <div className="divide-y-2 divide-[#111111]">
                    {stages.map((stage) => {
                        const isDone = stage.step <= completedUpTo;
                        const isCurrent = !isAllDone && stage.step === completedUpTo + 1;

                        let rowBg = 'bg-[#FFFFFF]';
                        let iconBoxBg = 'bg-[#FDF8EE]';
                        let badgeVariant = 'neutral';
                        let badgeLabel = 'Menunggu';

                        if (isDone) {
                            rowBg = 'bg-[#7CE38B]/20';
                            iconBoxBg = 'bg-[#7CE38B]';
                            badgeVariant = 'success';
                            badgeLabel = '✓ Selesai';
                        } else if (isCurrent) {
                            rowBg = 'bg-[#F5D547]/25';
                            iconBoxBg = 'bg-[#F5D547]';
                            badgeVariant = 'primary';
                            badgeLabel = '⟳ Memproses';
                        }

                        return (
                            <div
                                key={stage.step}
                                className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${rowBg}`}
                            >
                                <div className="flex items-start gap-3.5">
                                    <div
                                        className={`rounded-none flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#111111] font-mono text-sm font-bold tabular-nums ${iconBoxBg}`}
                                    >
                                        {isDone ? (
                                            <Check className="h-5 w-5 stroke-[2.5]" />
                                        ) : isCurrent ? (
                                            <Loader2 className="h-5 w-5 animate-spin stroke-[2.4]" />
                                        ) : (
                                            stage.step
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-[#111111] sm:text-base">
                                            {stage.title}
                                        </h3>
                                        <p className="mt-0.5 text-xs font-medium text-[#111111]/80 sm:text-sm">
                                            {stage.description}
                                        </p>
                                        <span className="mt-1.5 inline-block border border-[#111111] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-bold">
                                            {stage.meta}
                                        </span>
                                    </div>
                                </div>

                                <div className="self-start sm:self-center">
                                    <BrutalBadge variant={badgeVariant}>{badgeLabel}</BrutalBadge>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </BrutalCard>

            {/* Kartu Kredensial & License Key saat Semua Tahap Selesai */}
            {isAllDone && (
                <BrutalCard
                    className="mb-6"
                    shadow="lg"
                    header={
                        <div className="flex items-center justify-between bg-[#7CE38B] -mx-5 -my-3.5 px-5 py-3.5 sm:-mx-6 sm:px-6">
                            <span className="font-mono text-xs font-bold uppercase tracking-widest sm:text-sm">
                                ✓ LISENSI &amp; KREDENSIAL SIAP DIGUNAKAN
                            </span>
                            <BrutalBadge variant="dark">ACTIVE</BrutalBadge>
                        </div>
                    }
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="border-2 border-[#111111] bg-[#FDF8EE] p-4">
                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#111111]/75">
                                <KeyRound className="h-4 w-4 stroke-[2.2]" />
                                <span>License Key Terbit</span>
                            </div>
                            <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="font-mono text-base font-bold tabular-nums text-[#111111]">
                                    {order.license_key}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyLicense}
                                    className="rounded-none inline-flex cursor-pointer items-center gap-1 border-2 border-[#111111] bg-[#FFFFFF] px-2.5 py-1 text-xs font-bold hover:bg-[#F5D547]"
                                >
                                    {copiedLicense ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                                    <span>{copiedLicense ? 'Disalin' : 'Salin'}</span>
                                </button>
                            </div>
                        </div>

                        <div className="border-2 border-[#111111] bg-[#FDF8EE] p-4">
                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#111111]/75">
                                <Webhook className="h-4 w-4 stroke-[2.2]" />
                                <span>Webhook Sync Endpoint</span>
                            </div>
                            <div className="mt-2 break-all font-mono text-xs font-bold text-[#111111]">
                                {order.webhook_endpoint}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5">
                        <BrutalButton href="/billing/portal" variant="primary" size="lg" fullWidth>
                            <ArrowLeft className="h-4 w-4 stroke-[2.5]" />
                            Masuk ke Portal Klien
                        </BrutalButton>
                    </div>
                </BrutalCard>
            )}

            {/* Log Event Webhook */}
            <div className="rounded-none border-2 border-[#111111] bg-[#111111] p-4 text-[#FDF8EE] shadow-[4px_4px_0px_#111111]">
                <div className="mb-2.5 flex items-center gap-2 border-b border-[#FDF8EE]/25 pb-2 font-mono text-xs font-bold uppercase tracking-wider text-[#F5D547]">
                    <Terminal className="h-4 w-4 stroke-[2.2]" />
                    <span>Webhook Sync &amp; Provisioning Log</span>
                </div>
                <div className="space-y-1 font-mono text-xs tabular-nums">
                    <p>[13:50:02] INFO  invoice.created id={order.invoice} method=&quot;{order.payment_method_label}&quot;</p>
                    {completedUpTo >= 1 && (
                        <p className="text-[#7CE38B]">
                            [13:50:08] OK    webhook.payment.verified signature=hmac-sha256 status=paid
                        </p>
                    )}
                    {completedUpTo >= 2 && (
                        <p className="text-[#7CE38B]">
                            [13:50:15] OK    provision.instance ready region=ap-southeast-1 db=isolated
                        </p>
                    )}
                    {completedUpTo >= 3 && (
                        <p className="text-[#7CE38B]">
                            [13:50:22] OK    dns.ssl.bound domain={order.domain} tls=1.3
                        </p>
                    )}
                    {completedUpTo >= 4 && (
                        <p className="text-[#F5D547]">
                            [13:50:29] DONE  license.issued key={order.license_key} webhook_sync=active
                        </p>
                    )}
                </div>
            </div>
        </BillingLayout>
    );
}
