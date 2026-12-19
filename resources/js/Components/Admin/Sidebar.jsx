import React from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function Sidebar() {
    const { url, props } = usePage();
    const dynamicMenus = props.auth?.menus || [];

    const getMenuUrl = (item) => {
        if (!item.route) return '#';
        if (item.route.startsWith('/')) return item.route;

        const routeMap = {
            'admin.dashboard': '/dns-admin',
            'admin.products.index': '/dns-admin/products',
            'admin.subscriptions.index': '/dns-admin/subscriptions',
            'admin.licenses.index': '/dns-admin/licenses',
            'admin.transactions.index': '/dns-admin/transactions',
            'admin.payments.index': '/dns-admin/payments',
            'admin.users.index': '/dns-admin/users',
            'admin.roles.index': '/dns-admin/roles',
            'admin.menus.index': '/dns-admin/menus',
            'admin.web-settings.index': '/dns-admin/web-settings',
            'admin.settings': '/dns-admin/settings',
        };

        if (routeMap[item.route]) return routeMap[item.route];
        if (typeof route === 'function') {
            try {
                return route(item.route);
            } catch (e) {
                // fallback if Ziggy route not found
            }
        }

        const cleanRoute = item.route.replace(/^admin\./, '').replace(/\.index$/, '');
        return `/dns-admin/${cleanRoute}`;
    };

    const isPathActive = (targetUrl) => {
        if (!targetUrl || targetUrl === '#') return false;
        if (targetUrl === '/dns-admin') return url === '/dns-admin';
        return url === targetUrl || url.startsWith(targetUrl + '/');
    };

    const isAccordionActive = (menu) => {
        const parentUrl = getMenuUrl(menu);
        if (isPathActive(parentUrl)) return true;
        if (menu.children && menu.children.length > 0) {
            return menu.children.some((child) => isPathActive(getMenuUrl(child)));
        }
        return false;
    };

    const formatIconClass = (iconStr) => {
        if (!iconStr) return 'ki-outline ki-element-11';
        if (iconStr.startsWith('ki-')) return iconStr;
        return `ki-outline ki-${iconStr}`;
    };

    return (
        <div
            id="kt_app_sidebar"
            className="app-sidebar flex-column"
            data-kt-drawer="true"
            data-kt-drawer-name="app-sidebar"
            data-kt-drawer-activate="{default: true, lg: false}"
            data-kt-drawer-overlay="true"
            data-kt-drawer-width="250px"
            data-kt-drawer-direction="start"
            data-kt-drawer-toggle="#kt_app_sidebar_mobile_toggle"
        >
            <div className="app-sidebar-wrapper">
                <div
                    id="kt_app_sidebar_wrapper"
                    className="hover-scroll-y my-5 my-lg-2 mx-4"
                    data-kt-scroll="true"
                    data-kt-scroll-activate="{default: false, lg: true}"
                    data-kt-scroll-height="auto"
                    data-kt-scroll-dependencies="#kt_app_header"
                    data-kt-scroll-wrappers="#kt_app_sidebar_wrapper"
                    data-kt-scroll-offset="5px"
                >
                    <div
                        id="kt_app_sidebar_menu"
                        data-kt-menu="true"
                        data-kt-menu-expand="false"
                        className="app-sidebar-menu-primary menu menu-column menu-rounded menu-sub-indention menu-state-bullet-primary px-3 mb-5"
                    >
                        {dynamicMenus.length > 0 ? (
                            dynamicMenus.map((menu) => {
                                const menuUrl = getMenuUrl(menu);
                                const hasChildren = menu.children && menu.children.length > 0;
                                const isActive = isAccordionActive(menu);

                                if (hasChildren) {
                                    return (
                                        <div
                                            key={menu.id}
                                            data-kt-menu-trigger="click"
                                            className={`menu-item menu-accordion ${isActive ? 'here show' : ''}`}
                                        >
                                            <span className="menu-link">
                                                <span className="menu-icon">
                                                    <i className={`${formatIconClass(menu.icon)} fs-2`}></i>
                                                </span>
                                                <span className="menu-title">{menu.name}</span>
                                                <span className="menu-arrow"></span>
                                            </span>
                                            <div className="menu-sub menu-sub-accordion">
                                                {menu.children.map((child) => {
                                                    const childUrl = getMenuUrl(child);
                                                    const isChildActive = isPathActive(childUrl);
                                                    return (
                                                        <div className="menu-item" key={child.id}>
                                                            <Link href={childUrl} className={`menu-link ${isChildActive ? 'active' : ''}`}>
                                                                <span className="menu-bullet">
                                                                    <span className="bullet bullet-dot"></span>
                                                                </span>
                                                                <span className="menu-title">{child.name}</span>
                                                            </Link>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <div key={menu.id} className={`menu-item ${isPathActive(menuUrl) ? 'here show' : ''}`}>
                                        <Link href={menuUrl} className={`menu-link ${isPathActive(menuUrl) ? 'active' : ''}`}>
                                            <span className="menu-icon">
                                                <i className={`${formatIconClass(menu.icon)} fs-2`}></i>
                                            </span>
                                            <span className="menu-title">{menu.name}</span>
                                        </Link>
                                    </div>
                                );
                            })
                        ) : (
                            /* Fallback Static Menu if DB menus empty */
                            <>
                                <div className={`menu-item ${url === '/dns-admin' ? 'here show' : ''}`}>
                                    <Link href="/dns-admin" className={`menu-link ${url === '/dns-admin' ? 'active' : ''}`}>
                                        <span className="menu-icon">
                                            <i className="ki-outline ki-home-2 fs-2"></i>
                                        </span>
                                        <span className="menu-title">Dashboard Overview</span>
                                    </Link>
                                </div>
                                <div className="menu-item">
                                    <Link href="/dns-admin/roles" className="menu-link">
                                        <span className="menu-icon">
                                            <i className="ki-outline ki-shield-tick fs-2 text-primary"></i>
                                        </span>
                                        <span className="menu-title">Role & Otorisasi (RBAC)</span>
                                    </Link>
                                </div>
                                <div className="menu-item">
                                    <Link href="/dns-admin/users" className="menu-link">
                                        <span className="menu-icon">
                                            <i className="ki-outline ki-profile-user fs-2"></i>
                                        </span>
                                        <span className="menu-title">Kelola User Admin</span>
                                    </Link>
                                </div>
                                <div className="menu-item">
                                    <Link href="/dns-admin/menus" className="menu-link">
                                        <span className="menu-icon">
                                            <i className="ki-outline ki-category fs-2 text-warning"></i>
                                        </span>
                                        <span className="menu-title">Kelola Master Menu</span>
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
