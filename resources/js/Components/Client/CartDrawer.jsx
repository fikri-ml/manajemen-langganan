import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2, X } from 'lucide-react';
import { BrutalBadge, BrutalButton } from './Brutal';
import ClientLoginModal from './ClientLoginModal';
import { formatRupiah } from '../../Utils/general';
import { savePendingCheckout } from '../../Utils/checkoutIntent';

const DURATION_LABELS = {
    1: '1 Bulan',
    3: '3 Bulan',
    6: '6 Bulan',
    12: '1 Tahun',
};

export default function CartDrawer({ open, onClose }) {
    const { auth, cart } = usePage().props;
    const isAuthenticated = Boolean(auth?.member ?? auth?.user);
    const [loginModalOpen, setLoginModalOpen] = useState(false);
    const [busyItemId, setBusyItemId] = useState(null);

    const items = cart?.items || [];
    const totalQty = cart?.total_qty || 0;
    const subtotalAmount = Number(cart?.subtotal_amount || 0);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    const handleUpdateQty = (item, nextQty) => {
        if (nextQty < 1) return;
        setBusyItemId(item.id);
        router.patch(
            `/cart/items/${item.id}`,
            { qty: nextQty },
            { preserveScroll: true, onFinish: () => setBusyItemId(null) }
        );
    };

    const handleUpdateDuration = (item, nextDuration) => {
        setBusyItemId(item.id);
        router.patch(
            `/cart/items/${item.id}`,
            { duration_months: Number(nextDuration) },
            { preserveScroll: true, onFinish: () => setBusyItemId(null) }
        );
    };

    const handleRemoveItem = (item) => {
        setBusyItemId(item.id);
        router.delete(`/cart/items/${item.id}`, {
            preserveScroll: true,
            onFinish: () => setBusyItemId(null),
        });
    };

    const handleProceedCheckout = () => {
        if (isAuthenticated) {
            onClose?.();
            router.visit('/billing/checkout');
            return;
        }

        savePendingCheckout({
            productSlug: items[0]?.product_slug || '',
            productName:
                items.length > 1
                    ? `${items.length} Paket di Keranjang`
                    : items[0]?.product_name || 'Keranjang Belanja',
            duration: items[0]?.duration_months || 1,
            href: '/billing/checkout',
        });
        setLoginModalOpen(true);
    };

    return (
        <>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-[#111111]/65"
                    role="dialog"
                    aria-modal="true"
                    onClick={onClose}
                >
                    <aside
                        className="flex h-full w-full max-w-md flex-col border-l-2 border-[#111111] bg-[#FFFFFF] shadow-[-6px_0px_0px_#111111]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b-2 border-[#111111] bg-[#F5D547] px-5 py-3.5">
                            <div className="flex items-center gap-2">
                                <ShoppingCart className="h-5 w-5 stroke-[2.4] text-[#111111]" />
                                <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-[#111111]">
                                    Keranjang ({totalQty})
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup keranjang"
                                className="rounded-none flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#FDF8EE]"
                            >
                                <X className="h-4 w-4 stroke-[2.5]" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="flex-1 space-y-3 overflow-y-auto p-4">
                            {items.length === 0 ? (
                                <div className="border-2 border-[#111111] bg-[#FDF8EE] p-6 text-center">
                                    <p className="text-sm font-bold text-[#111111]">
                                        Keranjang Anda masih kosong.
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-[#111111]/75">
                                        Pilih produk atau paket langganan dari katalog untuk memulai.
                                    </p>
                                    <Link
                                        href="/"
                                        onClick={onClose}
                                        className="rounded-none mt-4 inline-flex items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-4 py-2 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111]"
                                    >
                                        Lihat Katalog
                                    </Link>
                                </div>
                            ) : (
                                items.map((item) => {
                                    const isBusy = busyItemId === item.id;
                                    return (
                                        <div
                                            key={item.id}
                                            className="border-2 border-[#111111] bg-[#FFFFFF] p-3.5 shadow-[3px_3px_0px_#111111]"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <div className="text-sm font-bold leading-snug text-[#111111]">
                                                        {item.product_name}
                                                    </div>
                                                    {item.setup_fee > 0 && (
                                                        <div className="mt-0.5 font-mono text-[11px] font-medium text-[#111111]/75">
                                                            + Setup {formatRupiah(item.setup_fee)} / item
                                                        </div>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleRemoveItem(item)}
                                                    aria-label="Hapus item"
                                                    className="rounded-none flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#F27D93] disabled:opacity-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5 stroke-[2.2]" />
                                                </button>
                                            </div>

                                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                                <select
                                                    value={item.duration_months}
                                                    disabled={isBusy}
                                                    onChange={(e) =>
                                                        handleUpdateDuration(item, e.target.value)
                                                    }
                                                    className="rounded-none border-2 border-[#111111] bg-[#FDF8EE] px-2 py-1 text-xs font-bold text-[#111111]"
                                                >
                                                    {[1, 3, 6, 12].map((m) => (
                                                        <option key={m} value={m}>
                                                            {DURATION_LABELS[m]}
                                                        </option>
                                                    ))}
                                                </select>

                                                <div className="inline-flex items-center border-2 border-[#111111]">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy || item.qty <= 1}
                                                        onClick={() =>
                                                            handleUpdateQty(item, item.qty - 1)
                                                        }
                                                        className="flex h-7 w-7 cursor-pointer items-center justify-center bg-[#FFFFFF] hover:bg-[#FDF8EE] disabled:opacity-40"
                                                    >
                                                        <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                                                    </button>
                                                    <span className="min-w-[2rem] border-x-2 border-[#111111] bg-[#FDF8EE] px-2 text-center font-mono text-xs font-bold tabular-nums">
                                                        {item.qty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() =>
                                                            handleUpdateQty(item, item.qty + 1)
                                                        }
                                                        className="flex h-7 w-7 cursor-pointer items-center justify-center bg-[#FFFFFF] hover:bg-[#FDF8EE] disabled:opacity-40"
                                                    >
                                                        <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="mt-2.5 flex items-center justify-between border-t border-[#111111]/20 pt-2 text-xs">
                                                <span className="font-mono text-[#111111]/75">
                                                    {formatRupiah(item.unit_price)} × {item.qty}
                                                </span>
                                                <span className="font-mono font-bold tabular-nums text-[#111111]">
                                                    {formatRupiah(item.subtotal)}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Footer */}
                        {items.length > 0 && (
                            <div className="border-t-2 border-[#111111] bg-[#FDF8EE] p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold uppercase tracking-wider text-[#111111]/80">
                                        Total Keranjang
                                    </span>
                                    <span className="font-mono text-lg font-bold tabular-nums text-[#111111]">
                                        {formatRupiah(subtotalAmount)}
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <BrutalButton
                                        type="button"
                                        variant="primary"
                                        size="lg"
                                        fullWidth
                                        onClick={handleProceedCheckout}
                                    >
                                        <span>Lanjut ke Checkout</span>
                                        <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                                    </BrutalButton>
                                    <div className="flex items-center justify-between pt-1 text-xs">
                                        <Link
                                            href="/cart"
                                            onClick={onClose}
                                            className="font-bold underline decoration-2 underline-offset-2 hover:text-[#111111]/70"
                                        >
                                            Buka Halaman Keranjang
                                        </Link>
                                        <BrutalBadge variant="neutral">
                                            {items.length} JENIS ITEM
                                        </BrutalBadge>
                                    </div>
                                </div>
                            </div>
                        )}
                    </aside>
                </div>
            )}

            <ClientLoginModal
                open={loginModalOpen}
                onClose={() => setLoginModalOpen(false)}
                checkoutIntent={{
                    productName:
                        items.length > 1
                            ? `${items.length} Paket di Keranjang`
                            : items[0]?.product_name || 'Keranjang Belanja',
                    duration: items[0]?.duration_months || 1,
                    href: '/billing/checkout',
                }}
            />
        </>
    );
}
