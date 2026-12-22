import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Layers,
    Server,
    ShieldCheck,
    Webhook,
} from 'lucide-react';
import GuestLayout from '../../../Layouts/Client/GuestLayout';
import { formatRupiah } from '../../../Utils/general';

const CATEGORY_META = {
    'Paket Langganan': { bg: 'bg-[#F5D547]', Icon: Layers },
    'Add-On Lisensi': { bg: 'bg-[#FDF8EE]', Icon: ShieldCheck },
    'Modul / Fitur': { bg: 'bg-[#F79E38]', Icon: Webhook },
    'Setup & Infrastruktur': { bg: 'bg-[#7CE38B]', Icon: Server },
    Modul: { bg: 'bg-[#F79E38]', Icon: Webhook },
    Setup: { bg: 'bg-[#7CE38B]', Icon: Server },
};

function getDisplayPrice(product) {
    const monthly = Number(product.price_1_month || 0);
    const annual = Number(product.price_12_months || 0);
    const setupFee = Number(product.setup_fee || 0);

    if (monthly > 0) {
        return { amount: monthly, suffix: '/ bulan' };
    }
    if (annual > 0) {
        return { amount: annual, suffix: '/ tahun' };
    }
    return { amount: setupFee, suffix: 'sekali bayar' };
}

export default function Catalog({ products = [] }) {
    return (
        <GuestLayout maxWidth="max-w-none" centered={false}>
            <Head title="Product" />

            <section aria-label="Daftar Katalog Produk" className="w-full space-y-3">
                {products.length === 0 ? (
                    <div className="rounded-none border-2 border-[#111111] bg-[#FFFFFF] p-6 text-center shadow-[4px_4px_0px_#111111]">
                        <p className="text-sm font-bold text-[#111111]">
                            Belum ada produk langganan aktif saat ini.
                        </p>
                    </div>
                ) : (
                    products.map((product) => {
                        const meta = CATEGORY_META[product.category] || CATEGORY_META['Paket Langganan'];
                        const IconComponent = meta.Icon;
                        const { amount, suffix } = getDisplayPrice(product);

                        return (
                            <article
                                key={product.id}
                                className="rounded-none flex w-full flex-col gap-3.5 border-2 border-[#111111] bg-[#FFFFFF] p-3.5 shadow-[4px_4px_0px_#111111] sm:flex-row sm:items-center sm:justify-between sm:p-4"
                            >
                                {/* Kiri: Thumbnail Kotak + Judul + Deskripsi Singkat */}
                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                    <div
                                        className={`rounded-none flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border-2 border-[#111111] shadow-[2px_2px_0px_#111111] sm:h-[72px] sm:w-[72px] ${meta.bg}`}
                                    >
                                        {product.thumbnail ? (
                                            <img
                                                src={`/storage/${product.thumbnail}`}
                                                alt={product.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <IconComponent className="h-7 w-7 stroke-[2.2] text-[#111111]" />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-base font-bold leading-snug tracking-tight text-[#111111] sm:text-lg">
                                            <Link
                                                href={`/catalog/${product.slug}`}
                                                className="hover:underline"
                                            >
                                                {product.name}
                                            </Link>
                                        </h2>

                                        <p className="mt-0.5 line-clamp-1 text-xs font-medium text-[#111111]/75 sm:text-sm">
                                            {product.short_description}
                                        </p>

                                        <div className="mt-1 font-mono text-xs font-bold tabular-nums text-[#111111] sm:text-sm">
                                            {formatRupiah(amount)}{' '}
                                            <span className="font-sans font-medium text-[#111111]/70">
                                                {suffix}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Kanan: Tombol Kuning Lihat Detail */}
                                <div className="shrink-0 sm:pl-3">
                                    <Link
                                        href={`/catalog/${product.slug}`}
                                        className="rounded-none inline-flex w-full items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-4 py-2 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#f2cc26] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:w-auto sm:text-sm"
                                    >
                                        Lihat Detail
                                    </Link>
                                </div>
                            </article>
                        );
                    })
                )}
            </section>
        </GuestLayout>
    );
}
