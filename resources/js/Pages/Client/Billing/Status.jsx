import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Copy,
    KeyRound,
    Loader2,
    Terminal,
    Webhook,
} from 'lucide-react';
import BillingLayout from '../../../Layouts/Client/BillingLayout';
import { BrutalBadge, BrutalButton, BrutalCard } from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';

export default function Status({ order, canSimulatePayment = false }) {
    const [copiedLicense, setCopiedLicense] = useState(false);
    const [simulating, setSimulating] = useState(false);

    const isPaid = order.payment_status === 'PAID';
    const completedUpTo = isPaid ? 4 : 0;

    const stages = useMemo(
        () => [
            {
                step: 1,
                title: '1. Verifikasi Pembayaran Webhook',
                description:
                    'Menerima callback pembayaran lunas dari gateway & validasi transaksi.',
                meta: isPaid ? 'Webhook Event: invoice.paid' : 'Menunggu Pembayaran',
            },
            {
                step: 2,
                title: '2. Aktivasi Langganan Klien',
                description:
                    'Mengubah status langganan menjadi ACTIVE dan menghitung masa berlaku paket.',
                meta: order.expires_at
                    ? `Berlaku hingga: ${new Date(order.expires_at).toLocaleDateString('id-ID')}`
                    : 'Status: PENDING',
            },
            {
                step: 3,
                title: '3. Binding Domain Target',
                description:
                    'Mengikat domain target ke record lisensi agar hanya domain terdaftar yang valid.',
                meta: `Target: ${order.domain}`,
            },
            {
                step: 4,
                title: '4. Penerbitan License Key',
                description:
                    'Menerbitkan License Key unik untuk validasi endpoint /api/v1/license/verify.',
                meta: order.license_key ? `License: ${order.license_key}` : 'Menunggu Aktivasi',
            },
        ],
        [isPaid, order.domain, order.expires_at, order.license_key]
    );

    const handleCopyLicense = () => {
        if (!order.license_key) return;
        if (navigator?.clipboard) {
            navigator.clipboard.writeText(order.license_key);
        }
        setCopiedLicense(true);
        setTimeout(() => setCopiedLicense(false), 1800);
    };

    const handleSimulatePaid = () => {
        setSimulating(true);
        router.post(
            `/billing/status/${encodeURIComponent(order.invoice)}/simulate-paid`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSimulating(false),
            }
        );
    };

    return (
        <BillingLayout maxWidth="max-w-4xl">
            <Head title={`Status Invoice ${order.invoice}`} />

            {/* Ringkasan Invoice */}
            <BrutalCard className="mb-6" shadow="lg">
                <div className="flex flex-col gap-3 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]/70">
                            STATUS INVOICE &amp; AKTIVASI
                        </span>
                        <h1 className="mt-1 font-mono text-xl font-bold tabular-nums text-[#111111] sm:text-2xl">
                            {order.invoice}
                        </h1>
                    </div>
                    <BrutalBadge
                        variant={isPaid ? 'success' : 'warning'}
                        className="self-start px-3 py-1.5 text-xs sm:self-center sm:text-sm"
                    >
                        {isPaid ? '✓ Lunas & Teraktivasi' : '⟳ Menunggu Pembayaran'}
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

                {Array.isArray(order.items) && order.items.length > 0 && (
                    <div className="mt-4 border-t-2 border-[#111111] pt-3">
                        <div className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-[#111111]/75">
                            Rincian Item Invoice ({order.items.length})
                        </div>
                        <div className="space-y-1.5">
                            {order.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-2 border border-[#111111] bg-[#FDF8EE] px-3 py-2 text-xs"
                                >
                                    <div>
                                        <span className="font-bold text-[#111111]">
                                            {item.product_name}
                                        </span>{' '}
                                        <span className="font-mono text-[#111111]/75">
                                            ({item.duration_months} Bulan × {item.qty})
                                        </span>
                                        {item.license_key && (
                                            <span className="ml-2 border border-[#111111] bg-[#7CE38B] px-1.5 py-0.5 font-mono text-[11px] font-bold">
                                                {item.license_key}
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-mono font-bold tabular-nums text-[#111111]">
                                        {formatRupiah(item.subtotal)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </BrutalCard>

            {/* Instruksi Pembayaran & Simulasi Sandbox saat PENDING */}
            {!isPaid && (
                <BrutalCard className="mb-6" bg="bg-[#F5D547]/25" shadow="lg">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-[#111111]">
                                Instruksi Pembayaran ({order.payment_method_label})
                            </h2>
                            <p className="mt-1 text-xs font-medium text-[#111111]/85 sm:text-sm">
                                {order.payment_instructions?.note ||
                                    'Selesaikan pembayaran sesuai metode yang dipilih untuk mengaktifkan langganan dan License Key secara otomatis.'}
                            </p>
                            {order.payment_instructions?.account_number && (
                                <p className="mt-2 font-mono text-xs font-bold text-[#111111]">
                                    Rekening/VA: {order.payment_instructions.account_number}{' '}
                                    {order.payment_instructions.account_holder
                                        ? `(${order.payment_instructions.account_holder})`
                                        : ''}
                                </p>
                            )}
                        </div>

                        {canSimulatePayment && (
                            <BrutalButton
                                variant="success"
                                size="md"
                                onClick={handleSimulatePaid}
                                disabled={simulating}
                                className="shrink-0"
                            >
                                <CheckCircle2 className="h-4 w-4 stroke-[2.4]" />
                                {simulating ? 'Memproses...' : 'Simulasi Bayar Lunas'}
                            </BrutalButton>
                        )}
                    </div>
                </BrutalCard>
            )}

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
                            {isPaid ? '100%' : '25%'}
                        </span>
                    </div>
                }
            >
                <div className="divide-y-2 divide-[#111111]">
                    {stages.map((stage) => {
                        const isDone = stage.step <= completedUpTo;
                        const isCurrent = !isPaid && stage.step === 1;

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
                            badgeLabel = '⟳ Menunggu Bayar';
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

            {/* Kartu Kredensial & License Key saat PAID */}
            {isPaid && order.license_key && (
                <BrutalCard
                    className="mb-6"
                    shadow="lg"
                    header={
                        <div className="flex items-center justify-between bg-[#7CE38B] -mx-5 -my-3.5 px-5 py-3.5 sm:-mx-6 sm:px-6">
                            <span className="font-mono text-xs font-bold uppercase tracking-widest sm:text-sm">
                                ✓ LISENSI &amp; KREDENSIAL SIAP DIGUNAKAN
                            </span>
                            <BrutalBadge variant="dark">{order.subscription_status}</BrutalBadge>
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
                                <span>Endpoint Validasi Lisensi</span>
                            </div>
                            <div className="mt-2 break-all font-mono text-xs font-bold text-[#111111]">
                                POST /api/v1/license/verify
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
                    <p>
                        [{order.created_at}] INFO  invoice.created id={order.invoice} method=&quot;{order.payment_method_label}&quot;
                    </p>
                    {isPaid && (
                        <>
                            <p className="text-[#7CE38B]">
                                OK    payment.verified status=PAID
                            </p>
                            <p className="text-[#7CE38B]">
                                OK    subscription.activated domain={order.domain}
                            </p>
                            <p className="text-[#F5D547]">
                                DONE  license.issued key={order.license_key} status=ACTIVE
                            </p>
                        </>
                    )}
                </div>
            </div>
        </BillingLayout>
    );
}
