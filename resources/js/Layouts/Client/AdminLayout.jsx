import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import ClientLayout from '../ClientLayout';
import { BrutalBadge } from '../../Components/Client/Brutal';

const ADMIN_NAV_ITEMS = [
    {
        label: 'List Produk',
        href: '/admin/products',
        match: (path) => path.startsWith('admin/products'),
    },
    {
        label: 'Portal Klien',
        href: '/billing/portal',
        match: (path) => path === 'billing/portal',
    },
];

export default function AdminLayout({ children, maxWidth = 'max-w-5xl' }) {
    const page = usePage();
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
                        href="/admin/products"
                        className="inline-flex items-center gap-3 self-start"
                    >
                        <span className="rounded-none flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#F5D547] shadow-[2px_2px_0px_#111111]">
                            <ShieldCheck className="h-5 w-5 stroke-[2.4] text-[#111111]" />
                        </span>
                        <span className="font-mono text-sm font-bold tracking-tight text-[#111111] sm:text-base">
                            SUBSENGINE // ADMIN
                        </span>
                        <BrutalBadge variant="dark" className="px-2 py-0.5 text-[10px]">
                            ADMIN
                        </BrutalBadge>
                    </Link>

                    <nav
                        aria-label="Navigasi Area Admin"
                        className="flex flex-wrap items-center gap-2"
                    >
                        {ADMIN_NAV_ITEMS.map((item) => {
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
                        SUBSENGINE // ADMIN
                    </span>
                    <span>
                        Panel Internal Pengelolaan Katalog Produk &amp; Item Layanan
                    </span>
                </div>
            </footer>
        </ClientLayout>
    );
}
