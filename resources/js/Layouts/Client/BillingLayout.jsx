import React, { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Layers, ShoppingCart } from 'lucide-react';
import ClientLayout from '../ClientLayout';
import CartDrawer from '../../Components/Client/CartDrawer';

const NAV_ITEMS = [
    {
        label: 'Portal Klien',
        href: '/billing/portal',
        match: (path) => path === 'billing/portal',
    },
    {
        label: 'Checkout',
        href: '/billing/checkout',
        match: (path) => path === 'billing/checkout',
    },
];

export default function BillingLayout({ children, maxWidth = 'max-w-4xl' }) {
    const page = usePage();
    const { auth, cart } = page.props;
    const cartQty = cart?.total_qty || 0;
    const [cartOpen, setCartOpen] = useState(false);
    const currentPath =
        page.props.currentPath ??
        (page.url || '').split('?')[0].replace(/^\/+/, '');

    return (
        <ClientLayout>
            <header className="border-b-2 border-[#111111] bg-[#FFFFFF]">
                <div
                    className={`mx-auto flex w-full ${maxWidth} flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6`}
                >
                    <Link
                        href="/billing/portal"
                        className="inline-flex items-center gap-3 self-start"
                    >
                        <span className="rounded-none flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#F5D547] shadow-[2px_2px_0px_#111111]">
                            <Layers className="h-5 w-5 stroke-[2.4] text-[#111111]" />
                        </span>
                        <span className="font-mono text-sm font-bold tracking-tight text-[#111111] sm:text-base">
                            SUBSENGINE // BILLING
                        </span>
                    </Link>

                    <nav
                        aria-label="Navigasi Portal Billing"
                        className="flex flex-wrap items-center gap-2"
                    >
                        {NAV_ITEMS.map((item) => {
                            const active = item.match(currentPath);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`rounded-none border-2 border-[#111111] px-3 py-1.5 text-xs font-bold tracking-tight transition-colors sm:px-3.5 sm:text-sm ${
                                        active
                                            ? 'bg-[#F5D547] text-[#111111] shadow-[3px_3px_0px_#111111]'
                                            : 'bg-[#FFFFFF] text-[#111111] hover:bg-[#FDF8EE]'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                        <button
                            type="button"
                            onClick={() => setCartOpen(true)}
                            className="rounded-none inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#111111] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold tracking-tight text-[#111111] transition-colors hover:bg-[#FDF8EE] sm:px-3.5 sm:text-sm"
                        >
                            <ShoppingCart className="h-4 w-4 stroke-[2.2]" />
                            <span>Keranjang ({cartQty})</span>
                        </button>
                        {(auth?.member ?? auth?.user) && (
                            <button
                                type="button"
                                onClick={() => router.post('/billing/logout')}
                                className="rounded-none cursor-pointer border-2 border-[#111111] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold tracking-tight text-[#111111] transition-colors hover:bg-[#F27D93] sm:px-3.5 sm:text-sm"
                            >
                                Keluar
                            </button>
                        )}
                    </nav>
                </div>
            </header>

            <main className={`mx-auto w-full flex-1 ${maxWidth} px-4 py-6 sm:px-6 sm:py-8`}>
                {children}
            </main>

            <footer className="border-t-2 border-[#111111] bg-[#FFFFFF]">
                <div
                    className={`mx-auto flex w-full ${maxWidth} flex-col gap-1 px-4 py-4 text-xs font-medium text-[#111111]/80 sm:flex-row sm:items-center sm:justify-between sm:px-6`}
                >
                    <span className="font-mono font-bold text-[#111111]">
                        SUBSENGINE // BILLING
                    </span>
                    <span>
                        Portal Manajemen Langganan &amp; Lisensi Website Klien • Webhook Sync Active
                    </span>
                </div>
            </footer>

            <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </ClientLayout>
    );
}
