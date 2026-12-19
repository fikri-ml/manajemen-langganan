import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

// Modular Tab Components (matching WebSettings pattern)
import ProfileTab from './Tabs/ProfileTab';
import LegalTab from './Tabs/LegalTab';
import ContactTab from './Tabs/ContactTab';
import OfficialsTab from './Tabs/OfficialsTab';
import PoliciesTab from './Tabs/PoliciesTab';

const tabs = [
    { id: 'profile', label: 'Profil Platform', icon: 'ki-outline ki-home-2' },
    { id: 'legal', label: 'Legalitas Perusahaan', icon: 'ki-outline ki-shield-tick' },
    { id: 'contact', label: 'Kontak & Support', icon: 'ki-outline ki-geolocation' },
    { id: 'officials', label: 'Manajemen & Stempel', icon: 'ki-outline ki-user-square' },
    { id: 'policies', label: 'Kebijakan Layanan', icon: 'ki-outline ki-document' },
];

const VALID_TAB_IDS = tabs.map((tab) => tab.id);

export default function Settings({
    initialTab = 'profile',
    organizationSettings = {},
    canEdit: propCanEdit,
}) {
    const { auth, flash } = usePage().props;
    const isSuperAdmin = auth?.user?.is_superadmin ?? false;
    const userPermissions = auth?.user?.permission_names || [];

    const canEdit = propCanEdit ?? (
        isSuperAdmin
        || userPermissions.includes('settings.edit')
        || userPermissions.includes('settings.update')
        || userPermissions.includes('web-settings.edit')
    );

    // Helper to get active tab from URL query param, falling back to initialTab or 'profile'
    const getInitialTab = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                return tabParam;
            }
        }
        return VALID_TAB_IDS.includes(initialTab) ? initialTab : 'profile';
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
                setActiveTab(initialTab || 'profile');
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
            <Head title="Identitas & Branding Platform" />

            {/* Page Header */}
            <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-4 mb-6">
                <div>
                    <h1 className="text-gray-900 fw-bolder fs-2 mb-1">Identitas &amp; Branding Platform</h1>
                    <ul className="breadcrumb breadcrumb-separatorless fw-semibold fs-7 my-1">
                        <li className="breadcrumb-item text-muted">Dashboard</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-muted">Settings</li>
                        <li className="breadcrumb-item">
                            <span className="bullet bg-gray-300 w-5px h-2px"></span>
                        </li>
                        <li className="breadcrumb-item text-gray-900">Identitas Platform</li>
                    </ul>
                </div>
            </div>

            {/* Main Organization Settings Container */}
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
                    {activeTab === 'profile' && (
                        <ProfileTab
                            organizationSettings={organizationSettings}
                            canEdit={canEdit}
                        />
                    )}

                    {activeTab === 'legal' && (
                        <LegalTab
                            organizationSettings={organizationSettings}
                            canEdit={canEdit}
                        />
                    )}

                    {activeTab === 'contact' && (
                        <ContactTab
                            organizationSettings={organizationSettings}
                            canEdit={canEdit}
                        />
                    )}

                    {activeTab === 'officials' && (
                        <OfficialsTab
                            organizationSettings={organizationSettings}
                            canEdit={canEdit}
                        />
                    )}

                    {activeTab === 'policies' && (
                        <PoliciesTab
                            organizationSettings={organizationSettings}
                            canEdit={canEdit}
                        />
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
