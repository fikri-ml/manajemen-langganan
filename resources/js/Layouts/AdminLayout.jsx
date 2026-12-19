import React, { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import Header from '../Components/Admin/Header';
import Sidebar from '../Components/Admin/Sidebar';
import Footer from '../Components/Admin/Footer';

export default function AdminLayout({ children, title, breadcrumbs = [], actions = null }) {
    const { url } = usePage();

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setTimeout(() => {
                if (window.KTComponents?.init) {
                    window.KTComponents.init();
                }
                if (window.KTMenu?.init) {
                    window.KTMenu.init();
                }
                if (window.KTDrawer?.init) {
                    window.KTDrawer.init();
                }
                if (window.KTApp?.init) {
                    window.KTApp.init();
                }
            }, 50);
        }
    }, [url]);

    return (
        <div className="d-flex flex-column flex-root app-root" id="kt_app_root">
            <div className="app-page flex-column flex-column-fluid" id="kt_app_page">
                {/* Header */}
                <Header />

                {/* Wrapper */}
                <div className="app-wrapper flex-column flex-row-fluid" id="kt_app_wrapper">
                    {/* Sidebar */}
                    <Sidebar />

                    {/* Main Workspace */}
                    <div className="app-main flex-column flex-row-fluid" id="kt_app_main">
                        <div className="d-flex flex-column flex-column-fluid">
                            {/* Toolbar Header */}
                            {title && (
                                <div id="kt_app_toolbar" className="app-toolbar py-3 py-lg-6">
                                    <div id="kt_app_toolbar_container" className="app-container container-fluid d-flex flex-stack">
                                        <div className="page-title d-flex flex-column justify-content-center flex-wrap me-3">
                                            <h1 className="page-heading d-flex text-gray-900 fw-bold fs-3 flex-column justify-content-center my-0">
                                                {title}
                                            </h1>
                                            {breadcrumbs.length > 0 && (
                                                <ul className="breadcrumb breadcrumb-separatorless fw-semibold fs-7 my-0 pt-1">
                                                    <li className="breadcrumb-item text-muted">
                                                        <a href="/dns-admin" className="text-muted text-hover-primary text-decoration-none">Home</a>
                                                    </li>
                                                    {breadcrumbs.map((crumb, idx) => (
                                                        <React.Fragment key={idx}>
                                                            <li className="breadcrumb-item">
                                                                <span className="bullet bg-gray-400 w-5px h-2px mx-2"></span>
                                                            </li>
                                                            <li className="breadcrumb-item text-muted">
                                                                {crumb.link ? (
                                                                    <a href={crumb.link} className="text-muted text-hover-primary text-decoration-none">{crumb.label}</a>
                                                                ) : (
                                                                    <span className="text-gray-900">{crumb.label}</span>
                                                                )}
                                                            </li>
                                                        </React.Fragment>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>

                                        {actions && <div className="d-flex align-items-center gap-2 gap-lg-3">{actions}</div>}
                                    </div>
                                </div>
                            )}

                            {/* Content */}
                            <div id="kt_app_content" className="app-content flex-column-fluid pb-10">
                                <div id="kt_app_content_container" className="app-container container-fluid">
                                    {children}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <Footer />
                    </div>
                </div>
            </div>
        </div>
    );
}
