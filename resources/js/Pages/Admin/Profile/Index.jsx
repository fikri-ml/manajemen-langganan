import React, { useState, useEffect } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import OverviewTab from './Tabs/OverviewTab';
import SettingsTab from './Tabs/SettingsTab';
import SecurityTab from './Tabs/SecurityTab';

const tabs = [
    { id: 'overview', label: 'Ringkasan Profil', icon: 'ki-outline ki-profile-user' },
    { id: 'settings', label: 'Edit Profil', icon: 'ki-outline ki-setting-2' },
    { id: 'security', label: 'Ganti Password', icon: 'ki-outline ki-key' },
];

const VALID_TAB_IDS = tabs.map((t) => t.id);

export default function Index({ profile = {}, initialTab = 'overview' }) {
    const { flash, errors = {} } = usePage().props;

    // Helper to get active tab from URL query param, falling back to initialTab
    const getInitialTab = () => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                return tabParam;
            }
        }
        return VALID_TAB_IDS.includes(initialTab) ? initialTab : 'overview';
    };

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

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        updateUrlTab(tabId);
    };

    useEffect(() => {
        updateUrlTab(activeTab);
    }, [activeTab]);

    useEffect(() => {
        if (initialTab && VALID_TAB_IDS.includes(initialTab) && initialTab !== activeTab) {
            setActiveTab(initialTab);
        }
    }, [initialTab]);

    // Auto-switch to tab containing validation errors
    useEffect(() => {
        if (errors?.current_password || errors?.password || errors?.password_confirmation) {
            setActiveTab('security');
        } else if (errors?.name || errors?.email || errors?.phone || errors?.avatar) {
            setActiveTab('settings');
        }
    }, [errors]);

    useEffect(() => {
        const handlePopState = () => {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam && VALID_TAB_IDS.includes(tabParam)) {
                setActiveTab(tabParam);
            } else if (!tabParam) {
                setActiveTab('overview');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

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

    const avatarSrc = profile.avatar || '/assets/media/avatars/300-2.jpg';

    return (
        <AdminLayout
            title="Profil Pengguna"
            breadcrumbs={[
                { label: 'Administrator', link: '/dns-admin' },
                { label: 'Profil Saya' },
            ]}
        >
            <Head title="Profil Akun - OpenDonasi Admin" />

            {/* Metronic Profile Header Card */}
            <div className="card mb-5 mb-xl-10">
                <div className="card-body pt-9 pb-0">
                    {/* Details */}
                    <div className="d-flex flex-wrap flex-sm-nowrap">
                        {/* Avatar */}
                        <div className="me-7 mb-4">
                            <div className="symbol symbol-100px symbol-lg-150px symbol-fixed position-relative">
                                <img
                                    src={avatarSrc}
                                    alt={profile.name}
                                    className="object-fit-cover rounded"
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = '/assets/media/avatars/300-2.jpg';
                                    }}
                                />
                                <div className="position-absolute translate-middle bottom-0 start-100 mb-6 bg-success rounded-circle border border-4 border-body h-20px w-20px"></div>
                            </div>
                        </div>

                        {/* Info */}
                        <div className="flex-grow-1">
                            {/* Title */}
                            <div className="d-flex justify-content-between align-items-start flex-wrap mb-2">
                                <div className="d-flex flex-column">
                                    <div className="d-flex align-items-center mb-2">
                                        <span className="text-gray-900 text-hover-primary fs-2 fw-bold me-2">
                                            {profile.name}
                                        </span>
                                        <i className="ki-outline ki-verify fs-1 text-primary me-2" title="Akun Terverifikasi"></i>
                                        <span className={`badge ${profile.is_superadmin ? 'badge-light-danger' : 'badge-light-primary'} fw-bold fs-7 px-3 py-1`}>
                                            {profile.is_superadmin ? 'Super Admin' : (profile.role || 'Administrator')}
                                        </span>
                                    </div>

                                    {/* Sub Meta Info */}
                                    <div className="d-flex flex-wrap fw-semibold fs-6 mb-4 pe-2 gap-4">
                                        <span className="d-flex align-items-center text-gray-600">
                                            <i className="ki-outline ki-profile-circle fs-4 text-primary me-1"></i>
                                            {profile.role || 'Administrator'}
                                        </span>
                                        <span className="d-flex align-items-center text-gray-600">
                                            <i className="ki-outline ki-sms fs-4 text-primary me-1"></i>
                                            {profile.email}
                                        </span>
                                        {profile.phone && (
                                            <span className="d-flex align-items-center text-gray-600">
                                                <i className="ki-outline ki-phone fs-4 text-success me-1"></i>
                                                {profile.phone}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Quick Switch to Edit */}
                                {activeTab !== 'settings' && (
                                    <div className="d-flex my-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-light-primary fw-bold"
                                            onClick={() => handleTabChange('settings')}
                                        >
                                            <i className="ki-outline ki-pencil fs-6 me-1"></i>
                                            Edit Profil
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Nav tabs (Metronic Line Tabs) */}
                    <ul className="nav nav-stretch nav-line-tabs nav-line-tabs-2x border-transparent fs-5 fw-bold">
                        {tabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <li className="nav-item mt-2" key={tab.id}>
                                    <button
                                        type="button"
                                        className={`nav-link text-active-primary ms-0 me-10 py-5 border-0 bg-transparent ${
                                            isActive ? 'active' : ''
                                        }`}
                                        onClick={() => handleTabChange(tab.id)}
                                    >
                                        <i className={`${tab.icon} fs-4 me-2 ${isActive ? 'text-primary' : 'text-gray-500'}`}></i>
                                        {tab.label}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>

            {/* Tab Contents */}
            {activeTab === 'overview' && (
                <OverviewTab profile={profile} onTabChange={handleTabChange} />
            )}

            {activeTab === 'settings' && (
                <SettingsTab profile={profile} onCancel={() => handleTabChange('overview')} />
            )}

            {activeTab === 'security' && (
                <SecurityTab />
            )}
        </AdminLayout>
    );
}
