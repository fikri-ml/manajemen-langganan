import React, { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { ShoppingCart } from 'lucide-react';
import ClientLayout from '../ClientLayout';
import CartDrawer from '../../Components/Client/CartDrawer';

export default function GuestLayout({ children, maxWidth = 'max-w-5xl', centered = true }) {
    const page = usePage();
    const isAuthenticated = Boolean(page.props.auth?.member ?? page.props.auth?.user);
    const cartQty = page.props.cart?.total_qty || 0;
    const [cartOpen, setCartOpen] = useState(false);
    const currentPath =
        page.props.currentPath ??
        (page.url || '').split('?')[0].replace(/^\/+/, '');
    const isProductActive =
        currentPath === '' || currentPath === '/' || currentPath.startsWith('catalog');
    const isLoginActive = currentPath === 'client/login' || currentPath === 'billing/login';
    const isPortalActive = currentPath.startsWith('billing/portal');
    const containerAlignment = centered ? 'mx-auto' : '';

    return (
        <ClientLayout>
            <header className="border-b-2 border-[#111111] bg-[#FFFFFF]">
                <nav
                    aria-label="Navigasi Halaman Guest"
                    className={`${containerAlignment} flex w-full ${maxWidth} items-center gap-2.5 px-4 py-3 sm:px-6`}
                >
                    <Link
                        href="/"
                        className={`rounded-none inline-flex items-center justify-center border-2 border-[#111111] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm ${
                            isProductActive
                                ? 'bg-[#F5D547] hover:bg-[#f2cc26]'
                                : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                        }`}
                    >
                        Product
                    </Link>
                    {isAuthenticated ? (
                        <>
                            <Link
                                href="/billing/portal"
                                className={`rounded-none inline-flex items-center justify-center border-2 border-[#111111] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm ${
                                    isPortalActive
                                        ? 'bg-[#F5D547] hover:bg-[#f2cc26]'
                                        : 'bg-[#7CE38B] hover:bg-[#6bd87b]'
                                }`}
                            >
                                Portal Klien
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post('/billing/logout')}
                                className="rounded-none inline-flex cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#F27D93] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm"
                            >
                                Keluar
                            </button>
                        </>
                    ) : (
                        <Link
                            href="/client/login"
                            className={`rounded-none inline-flex items-center justify-center border-2 border-[#111111] px-4 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm ${
                                isLoginActive
                                    ? 'bg-[#F5D547] hover:bg-[#f2cc26]'
                                    : 'bg-[#FFFFFF] hover:bg-[#FDF8EE]'
                            }`}
                        >
                            Login
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className="rounded-none ml-auto inline-flex cursor-pointer items-center gap-1.5 border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#F5D547] hover:shadow-[2px_2px_0px_#111111] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:text-sm"
                    >
                        <ShoppingCart className="h-4 w-4 stroke-[2.3]" />
                        <span>Keranjang ({cartQty})</span>
                    </button>
                </nav>
            </header>

            <main className={`${containerAlignment} w-full flex-1 ${maxWidth} px-4 py-6 sm:px-6 sm:py-8`}>
                {children}
            </main>

            <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </ClientLayout>
    );
}
