import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import ClientLayout from '../ClientLayout';

export default function GuestLayout({ children, maxWidth = 'max-w-5xl', centered = true }) {
    const page = usePage();
    const currentPath =
        page.props.currentPath ??
        (page.url || '').split('?')[0].replace(/^\/+/, '');
    const isProductActive =
        currentPath === '' || currentPath === '/' || currentPath.startsWith('catalog');
    const isLoginActive = currentPath === 'client/login' || currentPath === 'billing/login';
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
                </nav>
            </header>

            <main className={`${containerAlignment} w-full flex-1 ${maxWidth} px-4 py-6 sm:px-6 sm:py-8`}>
                {children}
            </main>
        </ClientLayout>
    );
}
