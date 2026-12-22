import React, { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function Header() {
    const { auth } = usePage().props;
    const user = auth?.admin ?? auth?.user ?? { name: 'Admin', email: 'admin@subsengine.id' };

    const [currentMode, setCurrentMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('data-bs-theme-mode') || localStorage.getItem('data-bs-theme') || 'light';
        }
        return 'light';
    });

    useEffect(() => {
        if (typeof window !== 'undefined' && window.KTThemeMode) {
            try {
                window.KTThemeMode.init();
            } catch (err) {
                // ignore
            }
        }
    }, []);

    const handleThemeChange = (e, mode) => {
        e.preventDefault();
        setCurrentMode(mode);

        let resolvedTheme = mode;
        if (mode === 'system') {
            resolvedTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }

        document.documentElement.setAttribute('data-kt-theme-mode-switching', 'true');
        document.documentElement.setAttribute('data-bs-theme', resolvedTheme);

        setTimeout(() => {
            document.documentElement.removeAttribute('data-kt-theme-mode-switching');
        }, 300);

        localStorage.setItem('data-bs-theme', resolvedTheme);
        localStorage.setItem('data-bs-theme-mode', mode);

        if (typeof window !== 'undefined' && window.KTThemeMode) {
            try {
                window.KTThemeMode.setMode(resolvedTheme);
            } catch (err) {
                // fallback
            }
        }
    };

    useEffect(() => {
        if (currentMode !== 'system') return;

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = (e) => {
            const newResolvedTheme = e.matches ? 'dark' : 'light';
            document.documentElement.setAttribute('data-bs-theme', newResolvedTheme);
            localStorage.setItem('data-bs-theme', newResolvedTheme);
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [currentMode]);

    return (
        <div id="kt_app_header" className="app-header d-flex flex-column flex-stack">
            {/* Header main */}
            <div className="d-flex flex-stack flex-grow-1">
                {/* Logo & Toggles */}
                <div className="app-header-logo d-flex align-items-center ps-lg-12" id="kt_app_header_logo">
                    {/* Sidebar toggle */}
                    <div
                        id="kt_app_sidebar_toggle"
                        className="app-sidebar-toggle btn btn-sm btn-icon bg-body btn-color-gray-500 btn-active-color-primary w-30px h-30px ms-n2 me-4 d-none d-lg-flex"
                        data-kt-toggle="true"
                        data-kt-toggle-state="active"
                        data-kt-toggle-target="body"
                        data-kt-toggle-name="app-sidebar-minimize"
                    >
                        <i className="ki-outline ki-abstract-14 fs-3 mt-1"></i>
                    </div>

                    {/* Sidebar mobile toggle */}
                    <div
                        className="btn btn-icon btn-active-color-primary w-35px h-35px ms-3 me-2 d-flex d-lg-none"
                        id="kt_app_sidebar_mobile_toggle"
                    >
                        <i className="ki-outline ki-abstract-14 fs-2"></i>
                    </div>

                    {/* Logo */}
                    <Link href="/dns-admin" className="app-sidebar-logo d-flex align-items-center text-decoration-none gap-2">
                        <span className="badge badge-primary fw-bold fs-7 px-2 py-2">SE</span>
                        <span className="fw-bolder fs-5 text-gray-900 tracking-tight">SUBSENGINE // BILLING</span>
                    </Link>
                </div>

                {/* Navbar */}
                <div className="app-navbar flex-grow-1 justify-content-end" id="kt_app_header_navbar">
                    {/* Search bar */}
                    <div className="app-navbar-item d-flex align-items-stretch flex-lg-grow-1">
                        <div
                            id="kt_header_search"
                            className="header-search d-flex align-items-center w-lg-350px"
                            data-kt-search-keypress="true"
                            data-kt-search-min-length="2"
                            data-kt-search-enter="enter"
                            data-kt-search-layout="menu"
                            data-kt-search-responsive="true"
                            data-kt-menu-trigger="auto"
                            data-kt-menu-permanent="true"
                            data-kt-menu-placement="bottom-start"
                        >
                            <form className="d-none d-lg-block w-100 position-relative mb-5 mb-lg-0" autoComplete="off">
                                <i className="ki-outline ki-magnifier search-icon fs-2 text-gray-500 position-absolute top-50 translate-middle-y ms-5"></i>
                                <input
                                    type="text"
                                    className="search-input form-control border h-lg-45px ps-13"
                                    name="search"
                                    placeholder="Cari klien, domain, invoice, atau license key..."
                                />
                            </form>
                        </div>
                    </div>

                    {/* Notifications */}
                    <div className="app-navbar-item ms-2 ms-lg-6">
                        <div
                            className="btn btn-icon btn-custom btn-color-gray-600 btn-active-color-primary w-35px h-35px w-md-40px h-md-40px position-relative"
                            data-kt-menu-trigger="{default: 'click', lg: 'hover'}"
                            data-kt-menu-attach="parent"
                            data-kt-menu-placement="bottom-end"
                        >
                            <i className="ki-outline ki-notification-on fs-1"></i>
                            <span className="position-absolute top-0 start-100 translate-middle badge badge-circle badge-danger w-15px h-15px ms-n4 mt-3">
                                5
                            </span>
                        </div>

                        {/* Notifications Menu Dropdown */}
                        <div className="menu menu-sub menu-sub-dropdown menu-column w-350px w-lg-375px" data-kt-menu="true" id="kt_menu_notifications">
                            <div className="d-flex flex-column bgi-no-repeat rounded-top" style={{ backgroundImage: "url('/assets/media/misc/menu-header-bg.jpg')" }}>
                                <h3 className="text-white fw-semibold px-9 mt-10 mb-6">
                                    Notifikasi SUBSENGINE <span className="fs-8 opacity-75 ps-3">2 Baru</span>
                                </h3>
                            </div>
                            <div className="scroll-y mh-325px my-5 px-8">
                                <div className="d-flex flex-stack py-4 border-bottom">
                                    <div className="d-flex align-items-center me-2">
                                        <span className="symbol symbol-35px me-4">
                                            <span className="symbol-label bg-light-success">
                                                <i className="ki-outline ki-key text-success fs-2"></i>
                                            </span>
                                        </span>
                                        <div className="d-flex flex-column">
                                            <span className="text-gray-800 text-hover-primary fw-semibold fs-6">Perpanjangan Paket Pro Lunas</span>
                                            <span className="text-muted fs-7">PT Maju Karya Digital (app.majukarya.co.id)</span>
                                        </div>
                                    </div>
                                    <span className="badge badge-light fs-8">5 Mins</span>
                                </div>
                                <div className="d-flex flex-stack py-4">
                                    <div className="d-flex align-items-center me-2">
                                        <span className="symbol symbol-35px me-4">
                                            <span className="symbol-label bg-light-warning">
                                                <i className="ki-outline ki-information-5 text-warning fs-2"></i>
                                            </span>
                                        </span>
                                        <div className="d-flex flex-column">
                                            <span className="text-gray-800 text-hover-primary fw-semibold fs-6">Peringatan Grace Period</span>
                                            <span className="text-muted fs-7">3 klien mendekati batas perpanjangan</span>
                                        </div>
                                    </div>
                                    <span className="badge badge-light fs-8">1 Jam</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Theme Mode Switcher */}
                    <div className="app-navbar-item ms-2 ms-lg-6">
                        <a
                            href="#"
                            className="btn btn-icon btn-custom btn-color-gray-600 btn-active-color-primary w-35px h-35px w-md-40px h-md-40px"
                            data-kt-menu-trigger="{default: 'click', lg: 'hover'}"
                            data-kt-menu-attach="parent"
                            data-kt-menu-placement="bottom-end"
                        >
                            <i className="ki-outline ki-night-day theme-light-show fs-1"></i>
                            <i className="ki-outline ki-moon theme-dark-show fs-1"></i>
                        </a>

                        <div
                            className="menu menu-sub menu-sub-dropdown menu-column menu-rounded menu-title-gray-700 menu-icon-gray-500 menu-active-bg menu-state-color fw-semibold py-4 fs-base w-150px"
                            data-kt-menu="true"
                            data-kt-element="theme-mode-menu"
                        >
                            <div className="menu-item px-3 my-0">
                                <a
                                    href="#"
                                    className={`menu-link px-3 py-2 ${currentMode === 'light' ? 'active' : ''}`}
                                    data-kt-element="mode"
                                    data-kt-value="light"
                                    onClick={(e) => handleThemeChange(e, 'light')}
                                >
                                    <span className="menu-icon" data-kt-element="icon">
                                        <i className="ki-outline ki-night-day fs-2"></i>
                                    </span>
                                    <span className="menu-title">Light</span>
                                </a>
                            </div>
                            <div className="menu-item px-3 my-0">
                                <a
                                    href="#"
                                    className={`menu-link px-3 py-2 ${currentMode === 'dark' ? 'active' : ''}`}
                                    data-kt-element="mode"
                                    data-kt-value="dark"
                                    onClick={(e) => handleThemeChange(e, 'dark')}
                                >
                                    <span className="menu-icon" data-kt-element="icon">
                                        <i className="ki-outline ki-moon fs-2"></i>
                                    </span>
                                    <span className="menu-title">Dark</span>
                                </a>
                            </div>
                            <div className="menu-item px-3 my-0">
                                <a
                                    href="#"
                                    className={`menu-link px-3 py-2 ${currentMode === 'system' ? 'active' : ''}`}
                                    data-kt-element="mode"
                                    data-kt-value="system"
                                    onClick={(e) => handleThemeChange(e, 'system')}
                                >
                                    <span className="menu-icon" data-kt-element="icon">
                                        <i className="ki-outline ki-screen fs-2"></i>
                                    </span>
                                    <span className="menu-title">System</span>
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* User Profile Menu */}
                    <div className="app-navbar-item ms-2 ms-lg-6" id="kt_header_user_menu_toggle">
                        <div
                            className="cursor-pointer symbol symbol-circle symbol-30px symbol-lg-45px"
                            data-kt-menu-trigger="{default: 'click', lg: 'hover'}"
                            data-kt-menu-attach="parent"
                            data-kt-menu-placement="bottom-end"
                        >
                            <img
                                src={user.avatar ? (user.avatar.startsWith('http') || user.avatar.startsWith('/') ? user.avatar : `/storage/${user.avatar}`) : '/assets/media/avatars/300-2.jpg'}
                                alt="user"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = '/assets/media/avatars/300-2.jpg';
                                }}
                            />
                        </div>

                        <div
                            className="menu menu-sub menu-sub-dropdown menu-column menu-rounded menu-gray-800 menu-state-bg menu-state-color fw-semibold py-4 fs-6 w-275px"
                            data-kt-menu="true"
                        >
                            <div className="menu-item px-3">
                                <div className="menu-content d-flex align-items-center px-3">
                                    <div className="symbol symbol-50px me-5">
                                        <img
                                            alt="Logo"
                                            src={user.avatar ? (user.avatar.startsWith('http') || user.avatar.startsWith('/') ? user.avatar : `/storage/${user.avatar}`) : '/assets/media/avatars/300-2.jpg'}
                                            onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = '/assets/media/avatars/300-2.jpg';
                                            }}
                                        />
                                    </div>
                                    <div className="d-flex flex-column">
                                        <div className="fw-bold fs-5 text-gray-900">
                                            {user.name}
                                        </div>
                                        <div className="d-flex align-items-center my-1">
                                            <span className="badge badge-light-success fw-bold fs-8 px-2 py-1">
                                                {user.is_superadmin ? 'Super Admin' : (user.role || 'Admin')}
                                            </span>
                                        </div>
                                        <a href="#" className="fw-semibold text-muted text-hover-primary fs-7" onClick={(e) => e.preventDefault()}>
                                            {user.email}
                                        </a>
                                    </div>
                                </div>
                            </div>

                            <div className="separator my-2"></div>

                            <div className="menu-item px-5">
                                <Link href="/dns-admin/profile?tab=overview" className="menu-link px-5">
                                    <i className="ki-outline ki-profile-user fs-5 me-2 text-primary"></i>
                                    Lihat Profil
                                </Link>
                            </div>
                            <div className="menu-item px-5">
                                <Link href="/dns-admin/profile?tab=settings" className="menu-link px-5">
                                    <i className="ki-outline ki-setting-2 fs-5 me-2 text-success"></i>
                                    Edit Profil
                                </Link>
                            </div>
                            <div className="menu-item px-5">
                                <Link href="/dns-admin/profile?tab=security" className="menu-link px-5">
                                    <i className="ki-outline ki-key fs-5 me-2 text-warning"></i>
                                    Ganti Password
                                </Link>
                            </div>

                            <div className="separator my-2"></div>

                            <div className="menu-item px-5">
                                <Link href="/dns-admin/settings" className="menu-link px-5">
                                    <i className="ki-outline ki-setting-2 fs-5 me-2 text-info"></i>
                                    Pengaturan Sistem
                                </Link>
                            </div>
                            <div className="separator my-2"></div>
                            <div className="menu-item px-5">
                                <Link href="/dns-admin/logout" method="post" as="button" className="menu-link px-5 text-danger w-100 border-0 bg-transparent text-start">
                                    <i className="ki-outline ki-exit-right fs-5 me-2 text-danger"></i>
                                    Sign Out
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Action / Logout */}
                    <div className="app-navbar-item ms-2 ms-lg-6 me-lg-6">
                        <Link
                            href="/dns-admin/logout"
                            method="post"
                            as="button"
                            className="btn btn-icon btn-custom btn-color-gray-600 btn-active-color-primary w-35px h-35px w-md-40px h-md-40px"
                            title="Sign Out"
                        >
                            <i className="ki-outline ki-exit-right fs-1"></i>
                        </Link>
                    </div>
                </div>
            </div>
            <div className="app-header-separator"></div>
        </div>
    );
}
