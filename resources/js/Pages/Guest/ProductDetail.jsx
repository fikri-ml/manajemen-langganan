import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Database,
    Globe,
    Layers,
    Server,
    ShieldCheck,
    Webhook,
} from 'lucide-react';
import GuestLayout from '../../Layouts/GuestLayout';
import { formatRupiah, getProductBySlug } from '../../data/catalogProducts';

const PRODUCT_ICONS = {
    layers: Layers,
    globe: Globe,
    shield: ShieldCheck,
    webhook: Webhook,
    server: Server,
    database: Database,
};

const DURATION_DEFINITIONS = [
    { id: '1_month', label: '1 Bulan', months: 1, suffix: '/ 1 bulan', checkoutCycle: 'monthly' },
    { id: '3_months', label: '3 Bulan', months: 3, suffix: '/ 3 bulan', checkoutCycle: 'monthly' },
    { id: '6_months', label: '6 Bulan', months: 6, suffix: '/ 6 bulan', checkoutCycle: 'monthly' },
    { id: '1_year', label: '1 Tahun', months: 12, suffix: '/ 1 tahun', checkoutCycle: 'annual' },
];

export default function ProductDetail({ slug }) {
    const product = getProductBySlug(slug);
    const IconComponent = PRODUCT_ICONS[product.icon_key] || Layers;

    const [selectedDurationId, setSelectedDurationId] = useState(
        product.billing_type === 'monthly' ? '1_month' : '1_year'
    );

    const durationOptions = useMemo(() => {
        const baseMonthly =
            product.billing_type === 'monthly'
                ? product.price
                : Math.round(product.price / 10);

        return DURATION_DEFINITIONS.map((opt) => {
            let price = baseMonthly * opt.months;
            if (opt.id === '1_year') {
                price =
                    product.billing_type === 'monthly'
                        ? baseMonthly * 10
                        : product.price;
            }
            return { ...opt, price };
        });
    }, [product.billing_type, product.price]);

    const selectedDuration =
        durationOptions.find((opt) => opt.id === selectedDurationId) ||
        durationOptions[0];

    const checkoutHref = `/billing/checkout?product=${encodeURIComponent(
        product.slug
    )}&duration=${encodeURIComponent(selectedDuration.id)}&cycle=${encodeURIComponent(
        selectedDuration.checkoutCycle
    )}`;

    return (
        <GuestLayout maxWidth="max-w-none" centered={false}>
            <Head title={product.name} />

            {/* Baris Atas: 2 Kolom Seimbang */}
            <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
                {/* Kolom Kiri: Kotak Preview Produk */}
                <div className="lg:col-span-5">
                    <div
                        className={`rounded-none flex h-full min-h-[260px] w-full items-center justify-center border-2 border-[#111111] shadow-[4px_4px_0px_#111111] ${product.accent_bg}`}
                    >
                        <div className="rounded-none flex h-24 w-24 items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] shadow-[4px_4px_0px_#111111]">
                            <IconComponent className="h-12 w-12 stroke-[2.1] text-[#111111]" />
                        </div>
                    </div>
                </div>

                {/* Kolom Kanan: Judul Produk, Deskripsi Singkat, Harga, Durasi, Tombol Checkout */}
                <div className="flex flex-col justify-between lg:col-span-7">
                    <div>
                        <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#111111] sm:text-3xl">
                            {product.name}
                        </h1>

                        <p className="mt-2.5 text-sm leading-relaxed font-medium text-[#111111]/80">
                            {product.short_description}
                        </p>

                        <div className="mt-4 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                            {formatRupiah(selectedDuration.price)}{' '}
                            <span className="font-sans text-sm font-medium text-[#111111]/75">
                                {selectedDuration.suffix}
                            </span>
                        </div>

                        {/* Pilihan Durasi Langganan */}
                        <div className="mt-5">
                            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#111111]">
                                Pilih Durasi Langganan
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                                {durationOptions.map((opt) => {
                                    const isSelected = opt.id === selectedDuration.id;
                                    return (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => setSelectedDurationId(opt.id)}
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

                    <div className="mt-5">
                        <Link
                            href={checkoutHref}
                            className="rounded-none inline-flex w-full items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-6 py-3 text-sm font-bold text-[#111111] shadow-[4px_4px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#f2cc26] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                        >
                            Checkout
                        </Link>
                    </div>
                </div>
            </div>

            {/* Baris Bawah: Penjelasan Produk Full Width */}
            <section className="rounded-none mt-8 w-full border-2 border-[#111111] bg-[#FFFFFF] p-6 shadow-[4px_4px_0px_#111111]">
                <h2 className="border-b-2 border-[#111111] pb-3 font-mono text-sm font-bold uppercase tracking-wider text-[#111111]">
                    Penjelasan Produk
                </h2>
                <div className="mt-4 space-y-2.5 text-sm leading-relaxed font-medium text-[#111111]/85">
                    {product.full_description.map((paragraph, index) => (
                        <p key={index}>{paragraph}</p>
                    ))}
                </div>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm font-medium text-[#111111]/85">
                    {product.highlights.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </section>
        </GuestLayout>
    );
}
