import React from 'react';
import { Link } from '@inertiajs/react';

export default function Breadcrumb({ title, breadcrumbs = [], actions = null }) {
    return (
        <div id="kt_app_toolbar" className="app-toolbar py-3 py-lg-6 bg-body mb-4 border-bottom">
            <div id="kt_app_toolbar_container" className="app-container container-fluid d-flex flex-stack px-4 px-lg-8">
                {/* Title & Breadcrumbs */}
                <div className="page-title d-flex flex-column justify-content-center flex-wrap me-3">
                    <h1 className="page-heading d-flex text-gray-900 fw-bold fs-3 flex-column justify-content-center my-0">
                        {title}
                    </h1>

                    {breadcrumbs.length > 0 && (
                        <ul className="breadcrumb breadcrumb-separatorless fw-semibold fs-7 my-0 pt-1">
                            <li className="breadcrumb-item text-muted">
                                <Link href="/dns-admin" className="text-muted text-hover-primary text-decoration-none">
                                    Home
                                </Link>
                            </li>

                            {breadcrumbs.map((crumb, index) => (
                                <React.Fragment key={index}>
                                    <li className="breadcrumb-item">
                                        <span className="bullet bg-gray-400 w-5px h-2px mx-2"></span>
                                    </li>
                                    <li className="breadcrumb-item text-muted">
                                        {crumb.link ? (
                                            <Link href={crumb.link} className="text-muted text-hover-primary text-decoration-none">
                                                {crumb.label}
                                            </Link>
                                        ) : (
                                            <span className="text-gray-800">{crumb.label}</span>
                                        )}
                                    </li>
                                </React.Fragment>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Actions area if present */}
                {actions && <div className="d-flex align-items-center gap-2 gap-lg-3">{actions}</div>}
            </div>
        </div>
    );
}
