import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import {
    BrutalBadge,
    BrutalButton,
    BrutalCard,
} from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';

const STATUS_BADGE_MAP = {
    PAID: { variant: 'lime', label: 'PAID' },
    PENDING: { variant: 'amber', label: 'PENDING' },
    CANCELLED: { variant: 'red', label: 'CANCELLED' },
    EXPIRED: { variant: 'red', label: 'EXPIRED' },
    FAILED: { variant: 'red', label: 'FAILED' },
};

export default function Status({ order }) {
    const [copiedKey, setCopiedKey] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const paymentStatus = String(order?.payment_status || 'PENDING').toUpperCase();
    const isPaid = paymentStatus === 'PAID';
    const isPending = paymentStatus === 'PENDING';
    const statusBadge = STATUS_BADGE_MAP[paymentStatus] || {
        variant: 'neutral',
        label: paymentStatus,
    };

    const items = Array.isArray(order?.items) ? order.items : [];
    const instructions = order?.payment_instructions || null;

    const handleCopyKey = (keyText) => {
        if (!keyText) return;
        navigator.clipboard.writeText(keyText);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
    };

    const handleRefreshStatus = () => {
        setIsRefreshing(true);
        router.reload({
            only: ['order'],
            onFinish: () => setIsRefreshing(false),
        });
    };

    return (
        <GuestLayout>
            <Head title={`Status Invoice ${order?.invoice || ''}`} />

            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <BrutalCard className="p-6 md:p-8 bg-white">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b-2 border-[#111111] pb-5">
                        <div>
                            <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#6B7280] mb-1">
                                Invoice Pembayaran
                            </div>
                            <h1 className="font-mono text-2xl md:text-3xl font-black text-[#111111] tracking-tight break-all">
                                {order?.invoice}
                            </h1>
                            {order?.created_at && (
                                <p className="font-mono text-xs text-[#6B7280] mt-1">
                                    Dibuat pada {order.created_at}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <BrutalBadge variant={statusBadge.variant}>
                                {statusBadge.label}
                            </BrutalBadge>
                            {isPending && (
                                <BrutalButton
                                    type="button"
                                    variant="secondary"
                                    onClick={handleRefreshStatus}
                                    disabled={isRefreshing}
                                >
                                    {isRefreshing ? 'Memeriksa...' : 'Cek Status'}
                                </BrutalButton>
                            )}
                        </div>
                    </div>

                    {/* Client & Billing Metadata */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
                        <div>
                            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                Klien / Tenant
                            </div>
                            <div className="font-bold text-[#111111] mt-1">
                                {order?.company_name || '-'}
                            </div>
                            <div className="font-mono text-xs text-[#4B5563]">
                                {order?.billing_email || '-'}
                            </div>
                        </div>

                        <div>
                            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                Target Domain
                            </div>
                            <div className="font-mono text-sm font-bold text-[#111111] mt-1 break-all">
                                {order?.domain || '-'}
                            </div>
                        </div>

                        <div>
                            <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                Metode Pembayaran
                            </div>
                            <div className="font-bold text-[#111111] mt-1">
                                {order?.payment_method_label || '-'}
                            </div>
                            {order?.provider_reference && (
                                <div className="font-mono text-xs text-[#4B5563] mt-0.5 break-all">
                                    Ref: {order.provider_reference}
                                </div>
                            )}
                        </div>

                        {order?.paid_at && (
                            <div>
                                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                    Tanggal Lunas
                                </div>
                                <div className="font-mono text-sm font-bold text-[#111111] mt-1">
                                    {order.paid_at}
                                </div>
                            </div>
                        )}

                        {order?.referral_code_used && (
                            <div>
                                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                    Kode Affiliate
                                </div>
                                <div className="font-mono text-sm font-bold text-[#111111] mt-1">
                                    {order.referral_code_used}
                                </div>
                            </div>
                        )}
                    </div>
                </BrutalCard>

                {/* Pending Payment Instructions */}
                {isPending && instructions && (
                    <BrutalCard className="p-6 bg-[#FEFCE8]">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b-2 border-[#111111] pb-4 mb-4">
                            <div>
                                <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#854D0E]">
                                    Menunggu Pembayaran
                                </div>
                                <h2 className="text-lg font-black text-[#111111] mt-0.5">
                                    {instructions.title || order?.payment_method_label || 'Instruksi Pembayaran'}
                                </h2>
                            </div>
                            <div className="font-mono text-xl font-black text-[#111111]">
                                {formatRupiah(order?.total_amount || 0)}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                            {instructions.account_number && (
                                <div className="bg-white border-2 border-[#111111] p-3">
                                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                        Nomor Rekening / VA
                                    </div>
                                    <div className="font-mono text-base font-black text-[#111111] mt-1">
                                        {instructions.account_number}
                                    </div>
                                </div>
                            )}
                            {instructions.account_holder && (
                                <div className="bg-white border-2 border-[#111111] p-3">
                                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                                        Atas Nama
                                    </div>
                                    <div className="font-bold text-base text-[#111111] mt-1">
                                        {instructions.account_holder}
                                    </div>
                                </div>
                            )}
                        </div>

                        {instructions.note && (
                            <p className="mt-4 text-sm font-medium text-[#111111] bg-white border-2 border-[#111111] p-3">
                                {instructions.note}
                            </p>
                        )}
                    </BrutalCard>
                )}

                {/* Paid License Key */}
                {isPaid && (
                    <BrutalCard className="p-6 bg-[#ECFCCB]">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#3F6212]">
                                    Pembayaran Lunas • Langganan {order?.subscription_status || 'ACTIVE'}
                                </div>
                                <h2 className="text-lg font-black text-[#111111] mt-0.5">
                                    Lisensi Aktif
                                </h2>
                                {order?.expires_at && (
                                    <p className="font-mono text-xs text-[#3F6212] mt-1">
                                        Berlaku hingga{' '}
                                        {new Date(order.expires_at).toLocaleDateString('id-ID', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </p>
                                )}
                            </div>

                            {order?.license_key && (
                                <div className="flex items-center gap-2 bg-white border-2 border-[#111111] px-3 py-2">
                                    <code className="font-mono text-sm font-black text-[#111111] select-all">
                                        {order.license_key}
                                    </code>
                                    <BrutalButton
                                        type="button"
                                        variant="secondary"
                                        onClick={() => handleCopyKey(order.license_key)}
                                    >
                                        {copiedKey ? 'Tersalin' : 'Salin'}
                                    </BrutalButton>
                                </div>
                            )}
                        </div>
                    </BrutalCard>
                )}

                {/* Cancelled / Expired / Failed Notice */}
                {!isPending && !isPaid && (
                    <BrutalCard className="p-6 bg-[#FEE2E2]">
                        <div className="font-mono text-xs font-bold uppercase tracking-widest text-[#991B1B]">
                            Status Invoice: {paymentStatus}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#111111]">
                            {order?.cancel_reason
                                ? `Alasan: ${order.cancel_reason}`
                                : 'Invoice ini tidak lagi aktif untuk pembayaran.'}
                        </p>
                    </BrutalCard>
                )}

                {/* Item & Total Summary */}
                <BrutalCard className="p-6 bg-white">
                    <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#6B7280] mb-4">
                        Ringkasan Item
                    </h2>

                    <div className="divide-y-2 divide-[#111111] border-t-2 border-b-2 border-[#111111]">
                        {items.length > 0 ? (
                            items.map((item) => (
                                <div
                                    key={item.id}
                                    className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                                >
                                    <div>
                                        <div className="font-bold text-[#111111]">
                                            {item.product_name}
                                        </div>
                                        <div className="font-mono text-xs text-[#6B7280]">
                                            Durasi {item.duration_months} Bulan • Qty {item.qty}
                                        </div>
                                    </div>
                                    <div className="font-mono font-bold text-[#111111]">
                                        {formatRupiah(item.subtotal)}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <div className="font-bold text-[#111111]">
                                        {order?.plan_name || 'Paket Langganan'}
                                    </div>
                                    <div className="font-mono text-xs text-[#6B7280]">
                                        Durasi {order?.cycle_label || '-'}
                                    </div>
                                </div>
                                <div className="font-mono font-bold text-[#111111]">
                                    {formatRupiah(order?.total_amount || 0)}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="pt-4 flex items-center justify-between">
                        <span className="font-mono text-sm font-bold uppercase tracking-wider text-[#111111]">
                            Total Pembayaran
                        </span>
                        <span className="font-mono text-2xl font-black text-[#111111]">
                            {formatRupiah(order?.total_amount || 0)}
                        </span>
                    </div>
                </BrutalCard>

                {/* Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Link
                        href="/billing/portal"
                        className="inline-flex items-center justify-center border-2 border-[#111111] bg-[#111111] text-white font-mono text-xs font-bold uppercase tracking-wider px-5 py-3 shadow-[4px_4px_0px_#000000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all rounded-none"
                    >
                        Kembali ke Portal Klien
                    </Link>

                    <Link
                        href="/"
                        className="inline-flex items-center justify-center border-2 border-[#111111] bg-white text-[#111111] font-mono text-xs font-bold uppercase tracking-wider px-5 py-3 shadow-[4px_4px_0px_#000000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all rounded-none"
                    >
                        Kembali ke Katalog
                    </Link>
                </div>
            </div>
        </GuestLayout>
    );
}
