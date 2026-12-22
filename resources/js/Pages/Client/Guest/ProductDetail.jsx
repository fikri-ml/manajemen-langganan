import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Layers,
    Server,
    ShieldCheck,
    ShoppingCart,
    Webhook,
} from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import ClientLoginModal from '../../../Components/Client/ClientLoginModal';
import { formatRupiah } from '../../../Utils/general';
import { savePendingCheckout } from '../../../Utils/checkoutIntent';

const CATEGORY_META = {
    'Paket Langganan': { bg: 'bg-[#F5D547]', Icon: Layers },
    'Add-On Lisensi': { bg: 'bg-[#FDF8EE]', Icon: ShieldCheck },
    'Modul / Fitur': { bg: 'bg-[#F79E38]', Icon: Webhook },
    'Setup & Infrastruktur': { bg: 'bg-[#7CE38B]', Icon: Server },
    Modul: { bg: 'bg-[#F79E38]', Icon: Webhook },
    Setup: { bg: 'bg-[#7CE38B]', Icon: Server },
};

export default function ProductDetail({ product }) {
    const meta = CATEGORY_META[product.category] || CATEGORY_META['Paket Langganan'];
    const IconComponent = meta.Icon;
    const setupFee = Number(product.setup_fee || 0);

    const durationOptions = useMemo(
        () => [
            {
                months: 1,
                label: '1 Bulan',
                suffix: '/ 1 bulan',
                price: Number(product.price_1_month || 0),
            },
            {
                months: 3,
                label: '3 Bulan',
                suffix: '/ 3 bulan',
                price: Number(product.price_3_months || 0),
            },
            {
                months: 6,
                label: '6 Bulan',
                suffix: '/ 6 bulan',
                price: Number(product.price_6_months || 0),
            },
            {
                months: 12,
                label: '1 Tahun',
                suffix: '/ 1 tahun',
                price: Number(product.price_12_months || 0),
            },
        ],
        [product]
    );

    const [selectedMonths, setSelectedMonths] = useState(() => {
        const firstPositive = durationOptions.find((opt) => opt.price > 0);
        return firstPositive ? firstPositive.months : 1;
    });

    const selectedDuration =
        durationOptions.find((opt) => opt.months === selectedMonths) || durationOptions[0];

    const { auth } = usePage().props;
    const isAuthenticated = Boolean(auth?.member ?? auth?.user);
    const [loginModalOpen, setLoginModalOpen] = useState(false);
    const [addingToCart, setAddingToCart] = useState(false);
    const [addedFeedback, setAddedFeedback] = useState(false);

    const checkoutHref = '/billing/checkout';

    const checkoutIntent = {
        productSlug: product.slug,
        productName: product.name,
        duration: selectedDuration.months,
        href: checkoutHref,
    };

    const handleAddToCart = () => {
        setAddingToCart(true);
        router.post(
            '/cart/items',
            {
                subscription_product_id: product.id,
                duration_months: selectedDuration.months,
                qty: 1,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setAddedFeedback(true);
                    setTimeout(() => setAddedFeedback(false), 1800);
                },
                onFinish: () => setAddingToCart(false),
            }
        );
    };

    const handleCheckout = () => {
        router.post(
            '/cart/items',
            {
                subscription_product_id: product.id,
                duration_months: selectedDuration.months,
                qty: 1,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (isAuthenticated) {
                        router.visit(checkoutHref);
                        return;
                    }
                    savePendingCheckout(checkoutIntent);
                    setLoginModalOpen(true);
                },
            }
        );
    };

    const descriptionParagraphs = useMemo(() => {
        if (!product.description) return [];
        return String(product.description)
            .split(/\r?\n\s*\r?\n|\r?\n/)
            .map((p) => p.trim())
            .filter(Boolean);
    }, [product.description]);

    const features = Array.isArray(product.features) ? product.features : [];

    return (
        <GuestLayout maxWidth="max-w-none" centered={false}>
            <Head title={product.name} />

            {/* Baris Atas: 2 Kolom Seimbang */}
            <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
                {/* Kolom Kiri: Kotak Preview Produk */}
                <div className="lg:col-span-5">
                    <div
                        className={`rounded-none flex h-full min-h-[260px] w-full items-center justify-center overflow-hidden border-2 border-[#111111] shadow-[4px_4px_0px_#111111] ${meta.bg}`}
                    >
                        {product.thumbnail ? (
                            <img
                                src={`/storage/${product.thumbnail}`}
                                alt={product.name}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="rounded-none flex h-24 w-24 items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] shadow-[4px_4px_0px_#111111]">
                                <IconComponent className="h-12 w-12 stroke-[2.1] text-[#111111]" />
                            </div>
                        )}
                    </div>
                </div>

                {/* Kolom Kanan: Judul Produk, Deskripsi Singkat, Harga, Durasi, Tombol Checkout */}
                <div className="flex flex-col justify-between lg:col-span-7">
                    <div>
                        <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#111111] sm:text-3xl">
                            {product.name}
                        </h1>

                        {product.short_description && (
                            <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#111111]/80">
                                {product.short_description}
                            </p>
                        )}

                        <div className="mt-4 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                            {formatRupiah(selectedDuration.price)}{' '}
                            <span className="font-sans text-sm font-medium text-[#111111]/75">
                                {selectedDuration.suffix}
                            </span>
                        </div>

                        {setupFee > 0 && (
                            <div className="mt-2 inline-block border-2 border-[#111111] bg-[#FDF8EE] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111111]">
                                Biaya Setup Awal: {formatRupiah(setupFee)}
                            </div>
                        )}

                        {/* Pilihan Durasi Langganan */}
                        <div className="mt-5">
                            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#111111]">
                                Pilih Durasi Langganan
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                {durationOptions.map((opt) => {
                                    const isSelected = opt.months === selectedDuration.months;
                                    return (
                                        <button
                                            key={opt.months}
                                            type="button"
                                            onClick={() => setSelectedMonths(opt.months)}
                                            className={`rounded-none flex min-h-[60px] cursor-pointer flex-col justify-center border-2 border-[#111111] px-3.5 py-2.5 text-left transition-all ${
                                                isSelected
                                                    ? 'bg-[#F5D547] shadow-[3px_3px_0px_#111111]'
                                                    : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                                            }`}
                                        >
                                            <div className="text-sm font-bold leading-tight text-[#111111]">
                                                {opt.label}
                                            </div>
                                            <div className="mt-1 font-mono text-xs font-bold tabular-nums text-[#111111]/85">
                                                {formatRupiah(opt.price)}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <button
                            type="button"
                            disabled={addingToCart}
                            onClick={handleAddToCart}
                            className="rounded-none inline-flex w-full cursor-pointer items-center justify-center gap-2 border-2 border-[#111111] bg-[#FFFFFF] px-5 py-3 text-sm font-bold text-[#111111] shadow-[4px_4px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#FDF8EE] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60"
                        >
                            <ShoppingCart className="h-4 w-4 stroke-[2.3]" />
                            <span>
                                {addedFeedback
                                    ? 'Masuk Keranjang ✓'
                                    : addingToCart
                                      ? 'Menambah...'
                                      : '+ Keranjang'}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={handleCheckout}
                            className="rounded-none inline-flex w-full cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-6 py-3 text-sm font-bold text-[#111111] shadow-[4px_4px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#f2cc26] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                        >
                            Checkout Sekarang
                        </button>
                    </div>
                </div>
            </div>

            {/* Baris Bawah: Penjelasan Produk Full Width */}
            <section className="rounded-none mt-8 w-full border-2 border-[#111111] bg-[#FFFFFF] p-6 shadow-[4px_4px_0px_#111111]">
                <h2 className="border-b-2 border-[#111111] pb-3 font-mono text-sm font-bold uppercase tracking-wider text-[#111111]">
                    Penjelasan Produk
                </h2>
                {descriptionParagraphs.length > 0 && (
                    <div className="mt-4 space-y-2.5 text-sm leading-relaxed font-medium text-[#111111]/85">
                        {descriptionParagraphs.map((paragraph, index) => (
                            <p key={index}>{paragraph}</p>
                        ))}
                    </div>
                )}
                {features.length > 0 && (
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm font-medium text-[#111111]/85">
                        {features.map((item, idx) => (
                            <li key={idx}>{item}</li>
                        ))}
                    </ul>
                )}
            </section>

            <ClientLoginModal
                open={loginModalOpen}
                onClose={() => setLoginModalOpen(false)}
                checkoutIntent={checkoutIntent}
            />
        </GuestLayout>
    );
}
