import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

// Modular Tab Components (matching Organization/Settings pattern)
import ChannelsTab from './Tabs/ChannelsTab';
import CategoriesTab from './Tabs/CategoriesTab';
import BanksTab from './Tabs/BanksTab';
import GatewaysTab from './Tabs/GatewaysTab';
import WebhooksTab from './Tabs/WebhooksTab';

const tabs = [
    { id: 'routing', label: 'Kanal Pembayaran', icon: 'ki-outline ki-credit-cart', countKey: 'methods' },
    { id: 'categories', label: 'Kategori Pembayaran', icon: 'ki-outline ki-category', countKey: 'categories' },
    { id: 'banks', label: 'Master Bank', icon: 'ki-outline ki-bank', countKey: 'banks' },
    { id: 'gateways', label: 'Gateway', icon: 'ki-outline ki-setting-2', countKey: 'providers' },
    { id: 'webhooks', label: 'Callback URLs', icon: 'ki-outline ki-code' },
];

const VALID_TAB_IDS = tabs.map((tab) => tab.id);

export default function PaymentsIndex({
    initialTab = 'routing',
    categories = [],
    providers = [],
    methods = [],
    banks = [],
    webhookUrls = {},
    canEdit: propCanEdit,
    canCreate: propCanCreate,
    canDelete: propCanDelete,
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canEdit = propCanEdit ?? (
        isSuperAdmin
        || userPermissions.includes('payments.edit')
        || userPermissions.includes('payments.update')
    );
    const canCreate = propCanCreate ?? (
        isSuperAdmin
        || userPermissions.includes('payments.create')
    );
    const canDelete = propCanDelete ?? (
        isSuperAdmin
        || userPermissions.includes('payments.delete')
    );

    const counts = {
        methods: methods.length,
        categories: categories.length,
        banks: banks.length,
        providers: providers.length,
    };

    // Helper to get active tab from URL query param, falling back to initialTab or 'routing'
    const getInitialTab = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                return tabParam;
            }
        }
        return VALID_TAB_IDS.includes(initialTab) ? initialTab : 'routing';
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

    // Sync when initialTab prop updates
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
                setActiveTab(initialTab || 'routing');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [initialTab]);

    // Toastr Notifications from Session Flash
    useEffect(() => {
        if (typeof window !== 'undefined' && window.toastr) {
            if (flash?.success) {
                window.toastr.success(flash.success);
            }
            if (flash?.error) {
                window.toastr.error(flash.error);
            }
        }
    }, [flash]);

    return (
        <AdminLayout>
            <Head title="Sistem Pembayaran & Gateway - OpenDonasi Admin" />

            {/* Page Header */}
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4 mb-6">
                <div>
                    <h1 className="text-gray-900 fw-bolder fs-2 mb-1">Sistem Pembayaran & Gateway</h1>
                    <ul className="breadcrumb breadcrumb-separatorless fw-semibold fs-7 my-1">
                        <li className="breadcrumb-item text-muted">Dashboard</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-muted">Keuangan</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-gray-900">Pembayaran & Gateway</li>
                    </ul>
                </div>
            </div>

            {/* Main Payments Management Container */}
            <div className="card shadow-sm border border-gray-200 rounded-4 mb-8">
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
                                    className={`btn btn-sm d-flex align-items-center gap-2 px-4 py-2 rounded-2 fw-bold transition-all ${isActive
                                        ? 'btn-primary text-white shadow-sm'
                                        : 'btn-light text-gray-700 hover-elevate-up bg-light'
                                        }`}
                                >
                                    <i className={`${tab.icon} fs-4 ${isActive ? 'text-white' : 'text-gray-600'}`}></i>
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Modular Tab Panels */}
                    {activeTab === 'routing' && (
                        <ChannelsTab
                            categories={categories}
                            providers={providers}
                            methods={methods}
                            banks={banks}
                            canCreate={canCreate}
                            canEdit={canEdit}
                            canDelete={canDelete}
                        />
                    )}

                    {activeTab === 'categories' && (
                        <CategoriesTab
                            categories={categories}
                            canCreate={canCreate}
                            canEdit={canEdit}
                            canDelete={canDelete}
                        />
                    )}

                    {activeTab === 'banks' && (
                        <BanksTab
                            banks={banks}
                            canCreate={canCreate}
                            canEdit={canEdit}
                            canDelete={canDelete}
                        />
                    )}

                    {activeTab === 'gateways' && (
                        <GatewaysTab
                            providers={providers}
                            canEdit={canEdit}
                        />
                    )}

                    {activeTab === 'webhooks' && (
                        <WebhooksTab
                            webhookUrls={webhookUrls}
                        />
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
