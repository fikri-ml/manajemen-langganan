import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

// Modular Tab Components
import EmailTab from './Tabs/EmailTab';
import WhatsappTab from './Tabs/WhatsappTab';
import SiteTab from './Tabs/SiteTab';
import ColorTab from './Tabs/ColorTab';
import GoogleLoginTab from './Tabs/GoogleLoginTab';
import GtmTab from './Tabs/GtmTab';
import MetaPixelTab from './Tabs/MetaPixelTab';
import TiktokPixelTab from './Tabs/TiktokPixelTab';

// Tab configurations matching user's design reference
const tabs = [
    { id: 'color', label: 'Settings Color', icon: 'ki-outline ki-color-swatch' },
    { id: 'site', label: 'Site Setting', icon: 'ki-outline ki-geolocation' },
    { id: 'whatsapp', label: 'Whatsapp', icon: 'ki-outline ki-messages' },
    { id: 'email', label: 'Email', icon: 'ki-outline ki-sms' },
    { id: 'google', label: 'Login Google', icon: 'ki-outline ki-google' },
    { id: 'gtm', label: 'GTM', icon: 'ki-outline ki-price-tag' },
    { id: 'meta', label: 'Meta Pixel', icon: 'ki-outline ki-facebook' },
    { id: 'tiktok', label: 'TikTok Pixel', icon: 'ki-outline ki-video' },
];

const VALID_TAB_IDS = tabs.map((tab) => tab.id);

export default function Index({
    initialTab = 'email',
    emailSettings = {},
    whatsappSettings = {},
    siteSettings = {},
    colorSettings = {},
    googleSettings = {},
    gtmSettings = {},
    metaSettings = {},
    tiktokSettings = {},
    emailPresets = [],
    appName: propAppName,
}) {
    const { auth, flash, appName: sharedAppName } = usePage().props;
    const currentAppName = propAppName || sharedAppName || 'OpenDonasi';
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canEdit = isSuperAdmin
        || userPermissions.includes('web-settings.edit')
        || userPermissions.includes('web-settings.update')
        || userPermissions.includes('email-settings.edit')
        || userPermissions.includes('email-settings.update');

    // Helper to get active tab from URL query param, falling back to initialTab or 'email'
    const getInitialTab = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                return tabParam;
            }
        }
        return VALID_TAB_IDS.includes(initialTab) ? initialTab : 'email';
    };

    // Active Tab State initialized with URL query parameter
    const [activeTab, setActiveTab] = useState(getInitialTab);

    // Sync URL search params with active tab without page reload
    const updateUrlTab = (tabId) => {
        if (typeof window === 'undefined') return;

        const url = new URL(window.location.href);
        if (url.searchParams.get('tab') !== tabId) {
            url.searchParams.set('tab', tabId);
            const state = window.history.state;
            if (state && typeof state === 'object' && state.page && typeof state.page === 'object') {
                state.page.url = url.pathname + url.search;
            }
            window.history.replaceState(state, '', url.toString());
        }
    };

    // Handler when user clicks on a tab
    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        updateUrlTab(tabId);
    };

    // Keep URL synchronized on initial mount and when activeTab changes
    useEffect(() => {
        updateUrlTab(activeTab);
    }, [activeTab]);

    // Sync when initialTab prop updates (e.g. after Inertia visit or form submission)
    useEffect(() => {
        if (initialTab && VALID_TAB_IDS.includes(initialTab) && initialTab !== activeTab) {
            setActiveTab(initialTab);
        }
    }, [initialTab]);

    // Handle browser back and forward navigation
    useEffect(() => {
        const handlePopState = () => {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                setActiveTab(tabParam);
            } else if (!tabParam) {
                setActiveTab(initialTab || 'email');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [initialTab]);

    // Toastr Notifications from Session Flash
    useEffect(() => {
        if (!window.toastr) return;
        if (flash?.success) {
            window.toastr.success(flash.success);
        }
        if (flash?.error) {
            window.toastr.error(flash.error);
        }
    }, [flash]);

    return (
        <AdminLayout>
            <Head title="Web Settings" />

            {/* Page Header */}
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4 mb-6">
                <div>
                    <h1 className="text-gray-900 fw-bolder fs-2 mb-1">Web Settings</h1>
                    <ul className="breadcrumb breadcrumb-separatorless fw-semibold fs-7 my-1">
                        <li className="breadcrumb-item text-muted">Dashboard</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-muted">Settings</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-gray-900">Web Settings</li>
                    </ul>
                </div>
            </div>

            {/* Main Web Settings Container */}
            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
                {/* Header & Subtitle */}
                <div className="card-header border-0 pt-6 px-6 px-lg-8">
                    <div className="card-title m-0">
                        <div>
                            <h2 className="fs-3 fw-bolder text-gray-900 mb-1">Web Settings</h2>
                            <span className="text-muted fs-7">
                                Pengaturan konfigurasi website dan integrasi platform
                            </span>
                        </div>
                    </div>
                </div>

                <div className="card-body pt-2 px-6 px-lg-8">
                    {/* Horizontal Pill Tabs */}
                    <div className="d-flex align-items-center flex-wrap gap-2 pb-6 border-bottom border-gray-200 mb-6">
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleTabChange(tab.id)}
                                    className={`btn btn-sm d-flex align-items-center gap-2 px-4 py-2 rounded-2 fw-bold transition-all ${
                                        isActive
                                            ? 'btn-primary text-white shadow-sm'
                                            : 'btn-light text-gray-700 hover-elevate-up bg-light'
                                    }`}
                                >
                                    {tab.id === 'tiktok' ? (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3 15.68 6.34 6.34 0 0 0 9.35 22a6.34 6.34 0 0 0 6.33-6.32V8.6a8.28 8.28 0 0 0 4.84 1.55V6.71a4.87 4.87 0 0 1-.93-.02z"/>
                                        </svg>
                                    ) : (
                                        <i className={`${tab.icon} fs-4 ${isActive ? 'text-white' : 'text-gray-600'}`}></i>
                                    )}
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Modular Tab Panels */}
                    {activeTab === 'email' && (
                        <EmailTab
                            emailSettings={emailSettings}
                            emailPresets={emailPresets}
                            canEdit={canEdit}
                            currentAppName={currentAppName}
                            auth={auth}
                        />
                    )}

                    {activeTab === 'whatsapp' && (
                        <WhatsappTab
                            whatsappSettings={whatsappSettings}
                            canEdit={canEdit}
                            auth={auth}
                        />
                    )}

                    {activeTab === 'site' && (
                        <SiteTab
                            siteSettings={siteSettings}
                            canEdit={canEdit}
                            currentAppName={currentAppName}
                        />
                    )}

                    {activeTab === 'color' && (
                        <ColorTab colorSettings={colorSettings} canEdit={canEdit} />
                    )}

                    {activeTab === 'google' && (
                        <GoogleLoginTab googleSettings={googleSettings} canEdit={canEdit} />
                    )}

                    {activeTab === 'gtm' && (
                        <GtmTab gtmSettings={gtmSettings} canEdit={canEdit} />
                    )}

                    {activeTab === 'meta' && (
                        <MetaPixelTab metaSettings={metaSettings} canEdit={canEdit} />
                    )}

                    {activeTab === 'tiktok' && (
                        <TiktokPixelTab tiktokSettings={tiktokSettings} canEdit={canEdit} />
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
