import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import ClientLoginModal from '../../../Components/Client/ClientLoginModal';
import { BrutalBadge, BrutalButton, BrutalCard } from '../../../Components/Client/Brutal';
import { formatRupiah } from '../../../Utils/general';
import { savePendingCheckout } from '../../../Utils/checkoutIntent';

const DURATION_LABELS = {
    1: '1 Bulan',
    3: '3 Bulan',
    6: '6 Bulan',
    12: '1 Tahun',
};

export default function Cart({ cart: propCart }) {
    const { auth, cart: sharedCart } = usePage().props;
    const cart = propCart || sharedCart || { items: [], total_qty: 0, subtotal_amount: 0 };
    const items = cart.items || [];
    const isAuthenticated = Boolean(auth?.member ?? auth?.user);

    const [busyItemId, setBusyItemId] = useState(null);
    const [loginModalOpen, setLoginModalOpen] = useState(false);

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

    const handleRemove = (item) => {
        setBusyItemId(item.id);
        router.delete(`/cart/items/${item.id}`, {
            preserveScroll: true,
            onFinish: () => setBusyItemId(null),
        });
    };

    const handleClearCart = () => {
        router.delete('/cart', { preserveScroll: true });
    };

    const handleProceedCheckout = () => {
        if (isAuthenticated) {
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
        <GuestLayout maxWidth="max-w-none" centered={false}>
            <Head title="Keranjang Belanja" />

            <div className="mb-6 flex flex-col gap-3 border-b-2 border-[#111111] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <BrutalBadge variant="primary" className="mb-2">
                        KERANJANG LANGGANAN
                    </BrutalBadge>
                    <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
                        Keranjang Belanja ({cart.total_qty || 0} Item)
                    </h1>
                </div>

                {items.length > 0 && (
                    <BrutalButton type="button" variant="danger" size="sm" onClick={handleClearCart}>
                        <Trash2 className="h-4 w-4 stroke-[2.2]" />
                        <span>Kosongkan Keranjang</span>
                    </BrutalButton>
                )}
            </div>

            {items.length === 0 ? (
                <BrutalCard shadow="lg" className="text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border-2 border-[#111111] bg-[#FDF8EE]">
                        <ShoppingCart className="h-7 w-7 stroke-[2.2]" />
                    </div>
                    <h2 className="text-lg font-bold text-[#111111]">Keranjang Anda Masih Kosong</h2>
                    <p className="mt-1 text-sm font-medium text-[#111111]/75">
                        Tambahkan satu atau beberapa paket langganan dari katalog terlebih dahulu.
                    </p>
                    <div className="mt-5">
                        <BrutalButton href="/" variant="primary" size="md">
                            Jelajahi Katalog Produk
                        </BrutalButton>
                    </div>
                </BrutalCard>
            ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-8">
                        {items.map((item) => {
                            const isBusy = busyItemId === item.id;
                            return (
                                <BrutalCard key={item.id} shadow="md">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <BrutalBadge variant="neutral">
                                                    {item.product_category}
                                                </BrutalBadge>
                                            </div>
                                            <Link
                                                href={`/catalog/${item.product_slug}`}
                                                className="mt-1.5 block text-base font-bold text-[#111111] hover:underline sm:text-lg"
                                            >
                                                {item.product_name}
                                            </Link>
                                            <div className="mt-1 font-mono text-xs text-[#111111]/75">
                                                Harga Satuan: {formatRupiah(item.unit_price)}
                                                {item.setup_fee > 0
                                                    ? ` + Setup ${formatRupiah(item.setup_fee)}`
                                                    : ''}
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3">
                                            <select
                                                value={item.duration_months}
                                                disabled={isBusy}
                                                onChange={(e) =>
                                                    handleUpdateDuration(item, e.target.value)
                                                }
                                                className="rounded-none border-2 border-[#111111] bg-[#FDF8EE] px-3 py-1.5 text-xs font-bold text-[#111111]"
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
                                                    onClick={() => handleUpdateQty(item, item.qty - 1)}
                                                    className="flex h-8 w-8 cursor-pointer items-center justify-center bg-[#FFFFFF] hover:bg-[#FDF8EE] disabled:opacity-40"
                                                >
                                                    <Minus className="h-3.5 w-3.5 stroke-[2.5]" />
                                                </button>
                                                <span className="min-w-[2.5rem] border-x-2 border-[#111111] bg-[#FDF8EE] px-2 text-center font-mono text-xs font-bold tabular-nums">
                                                    {item.qty}
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() => handleUpdateQty(item, item.qty + 1)}
                                                    className="flex h-8 w-8 cursor-pointer items-center justify-center bg-[#FFFFFF] hover:bg-[#FDF8EE] disabled:opacity-40"
                                                >
                                                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                                                </button>
                                            </div>

                                            <div className="min-w-[7.5rem] text-right font-mono text-sm font-bold tabular-nums text-[#111111]">
                                                {formatRupiah(item.subtotal)}
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleRemove(item)}
                                                aria-label="Hapus item"
                                                className="rounded-none flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] hover:bg-[#F27D93] disabled:opacity-50"
                                            >
                                                <Trash2 className="h-4 w-4 stroke-[2.2]" />
                                            </button>
                                        </div>
                                    </div>
                                </BrutalCard>
                            );
                        })}
                    </div>

                    <div className="lg:col-span-4">
                        <BrutalCard
                            shadow="lg"
                            header={
                                <span className="font-mono text-xs font-bold uppercase tracking-widest">
                                    RINGKASAN KERANJANG
                                </span>
                            }
                        >
                            <div className="space-y-2.5 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-[#111111]/80">Jenis Paket</span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {items.length} item
                                    </span>
                                </div>
                                <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
                                    <span className="text-[#111111]/80">Total Kuantitas</span>
                                    <span className="font-mono font-bold tabular-nums">
                                        {cart.total_qty} lisensi
                                    </span>
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-base font-bold">Total Sementara</span>
                                    <span className="font-mono text-xl font-bold tabular-nums">
                                        {formatRupiah(cart.subtotal_amount)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5 space-y-2">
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
                                <BrutalButton href="/" variant="neutral" size="md" fullWidth>
                                    Tambah Paket Lain
                                </BrutalButton>
                            </div>
                        </BrutalCard>
                    </div>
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
        </GuestLayout>
    );
}
