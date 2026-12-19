import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';

export default function GatewaysTab({ providers = [], canEdit = false }) {
    const [editingProvider, setEditingProvider] = useState(null);
    const [showProviderModal, setShowProviderModal] = useState(false);

    const providerForm = useForm({
        id: '',
        name: '',
        driver_class: '',
        is_active: true,
        config: {},
    });

    const openEditProviderModal = (provider) => {
        setEditingProvider(provider);
        providerForm.clearErrors();
        providerForm.setData({
            id: provider.id || '',
            name: provider.name || '',
            driver_class: provider.driver_class || '',
            is_active: Boolean(provider.is_active),
            config: provider.config || {},
        });
        setShowProviderModal(true);
    };

    const handleProviderSubmit = (e) => {
        e.preventDefault();
        if (!editingProvider) return;

        providerForm.post(`/dns-admin/payments/providers/${editingProvider.id}`, {
            _method: 'put',
            onSuccess: () => {
                setShowProviderModal(false);
                providerForm.reset();
            },
        });
    };

    return (
        <div>
            <div className="mb-6">
                <h3 className="fw-bolder text-gray-900 fs-4 mb-1">Integrasi Gateway & Provider</h3>
                <p className="text-muted fs-7 mb-0">Kelola driver dan kredensial API Payment Gateway untuk transaksi online.</p>
            </div>

            <div className="row g-6">
                {providers.map((provider) => {
                    const config = provider.config || {};
                    const isSandbox = (config.mode || 'sandbox') === 'sandbox';
                    const provId = (provider.id || '').toUpperCase();

                    return (
                        <div key={provider.id} className="col-md-6 col-xl-4">
                            <div className="card border border-gray-200 shadow-none rounded-3 h-100">
                                <div className="card-header border-0 pt-5 pb-3">
                                    <div className="card-title d-flex align-items-center gap-3">
                                        <div className="symbol symbol-45px symbol-circle bg-light-primary text-primary d-flex align-items-center justify-content-center">
                                            <i className="ki-outline ki-technology-4 fs-2 text-primary"></i>
                                        </div>
                                        <div>
                                            <h4 className="fw-bolder text-gray-900 fs-5 mb-0">{provider.name}</h4>
                                            <span className="badge badge-light-primary font-monospace fw-bold fs-8 mt-1">{provider.id}</span>
                                        </div>
                                    </div>
                                    <div className="card-toolbar">
                                        {provider.is_active ? (
                                            <span className="badge badge-light-success text-success fw-bold fs-8 px-3 py-1 rounded-pill">Aktif</span>
                                        ) : (
                                            <span className="badge badge-light-secondary text-gray-600 fw-bold fs-8 px-3 py-1 rounded-pill">Non-aktif</span>
                                        )}
                                    </div>
                                </div>

                                <div className="card-body py-3">
                                    {provider.driver_class && (
                                        <div className="mb-3">
                                            <span className="fs-8 fw-bold text-muted text-uppercase d-block mb-1">Driver Class:</span>
                                            <span className="font-monospace fs-8 text-gray-800 text-break">{provider.driver_class}</span>
                                        </div>
                                    )}

                                    <div className="d-flex align-items-center justify-content-between mb-4 bg-light rounded-3 p-3">
                                        <span className="fs-8 fw-semibold text-gray-700">Mode Lingkungan</span>
                                        <span className={`badge ${isSandbox ? 'badge-light-warning text-warning' : 'badge-light-success text-success'} fw-bold fs-8`}>
                                            {isSandbox ? 'SANDBOX / DEV' : 'PRODUCTION / LIVE'}
                                        </span>
                                    </div>

                                    <div className="mb-4">
                                        <span className="fs-8 fw-bold text-muted text-uppercase d-block mb-2">Kanal Terhubung:</span>
                                        <span className="badge badge-light-primary text-primary fw-bold fs-7">
                                            {provider.payment_methods_count || 0} Metode Pembayaran
                                        </span>
                                    </div>

                                    <div className="bg-light-subtle rounded-3 p-3 border border-gray-200 fs-8 font-monospace mb-4">
                                        {provId === 'TRIPAY' && (
                                            <>
                                                <div className="text-truncate">Merchant Code: <strong>{config.merchant_code || 'Belum diisi'}</strong></div>
                                                <div className="text-truncate">API Key: <strong>{config.api_key ? '••••••••' + config.api_key.slice(-4) : 'Belum diisi'}</strong></div>
                                            </>
                                        )}
                                        {provId === 'DOKU' && (
                                            <>
                                                <div className="text-truncate">Mall ID / Client ID: <strong>{config.mall_id || config.client_id || 'Belum diisi'}</strong></div>
                                                <div className="text-truncate">Shared Key: <strong>{config.shared_key ? '••••••••' + config.shared_key.slice(-4) : 'Belum diisi'}</strong></div>
                                            </>
                                        )}
                                        {provId === 'MOOTA' && (
                                            <>
                                                <div className="text-truncate">API Token: <strong>{config.api_token ? '••••••••' + config.api_token.slice(-4) : 'Belum diisi'}</strong></div>
                                            </>
                                        )}
                                        {provId === 'CASH_OFFLINE' && (
                                            <div className="text-gray-700">Internal Kasir offline langsung Lunas.</div>
                                        )}
                                        {!['TRIPAY', 'DOKU', 'MOOTA', 'CASH_OFFLINE'].includes(provId) && (
                                            <>
                                                <div className="text-truncate">API Key: <strong>{config.api_key || config.server_key ? '••••••••' + (config.api_key || config.server_key).slice(-4) : 'Belum diisi'}</strong></div>
                                                <div className="text-truncate">Client/Merchant: <strong>{config.client_key || config.merchant_id || 'Belum diisi'}</strong></div>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="card-footer bg-light-subtle border-top py-3 px-5 d-flex justify-content-end align-items-center">
                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-4 py-2"
                                            onClick={() => openEditProviderModal(provider)}
                                        >
                                            <span>Konfigurasi Gateway</span>
                                            <i className="ki-outline ki-setting-2 fs-5"></i>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* MODAL EDIT PROVIDER CONFIGURATION */}
            {showProviderModal && editingProvider && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    Konfigurasi Gateway: {editingProvider.name}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle cursor-pointer" onClick={() => setShowProviderModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            <form onSubmit={handleProviderSubmit}>
                                <div className="modal-body px-6 py-5">
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 required">Kode / ID Provider</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid font-monospace text-uppercase ${providerForm.errors.id ? 'is-invalid' : ''}`}
                                                placeholder="e.g. MIDTRANS, FLIP, TRIPAY"
                                                value={providerForm.data.id}
                                                onChange={(e) => providerForm.setData('id', e.target.value.toUpperCase())}
                                                disabled={Boolean(editingProvider)}
                                                required
                                            />
                                            {providerForm.errors.id && (
                                                <div className="invalid-feedback">{providerForm.errors.id}</div>
                                            )}
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 required">Nama Provider Gateway</label>
                                            <input
                                                type="text"
                                                className={`form-control form-control-solid ${providerForm.errors.name ? 'is-invalid' : ''}`}
                                                placeholder="e.g. Midtrans Gateway"
                                                value={providerForm.data.name}
                                                onChange={(e) => providerForm.setData('name', e.target.value)}
                                                required
                                            />
                                            {providerForm.errors.name && (
                                                <div className="invalid-feedback">{providerForm.errors.name}</div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mb-4">
                                        <label className="form-label fw-bold text-gray-800">Driver Class (Opsional)</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-solid font-monospace"
                                            placeholder="App\Services\Payments\Drivers\TripayDriver"
                                            value={providerForm.data.driver_class || ''}
                                            onChange={(e) => providerForm.setData('driver_class', e.target.value)}
                                        />
                                        <div className="form-text text-muted">Class driver Laravel untuk menangani integrasi transaksi.</div>
                                    </div>

                                    {/* TRIPAY CONFIG FIELDS */}
                                    {(editingProvider?.id || providerForm.data.id || '').toUpperCase() === 'TRIPAY' && (
                                        <>
                                            <div className="row g-4 mb-4">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Merchant Code</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="DEV-T12345"
                                                        value={providerForm.data.config?.merchant_code || ''}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, merchant_code: e.target.value })}
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Mode Lingkungan</label>
                                                    <select
                                                        className="form-select form-select-solid"
                                                        value={providerForm.data.config?.mode || 'sandbox'}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, mode: e.target.value })}
                                                    >
                                                        <option value="sandbox">Sandbox / Testing</option>
                                                        <option value="production">Production / Live</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">API Key</label>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-solid font-monospace"
                                                    placeholder="DEV-xxxxx..."
                                                    value={providerForm.data.config?.api_key || ''}
                                                    onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, api_key: e.target.value })}
                                                />
                                            </div>
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">Private Key</label>
                                                <input
                                                    type="password"
                                                    className="form-control form-control-solid font-monospace"
                                                    placeholder="Private Key Tripay..."
                                                    value={providerForm.data.config?.private_key || ''}
                                                    onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, private_key: e.target.value })}
                                                />
                                            </div>
                                        </>
                                    )}

                                    {/* DOKU CONFIG FIELDS */}
                                    {(editingProvider?.id || providerForm.data.id || '').toUpperCase() === 'DOKU' && (
                                        <>
                                            <div className="row g-4 mb-4">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Mall ID / Client ID</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="DOKU Mall ID..."
                                                        value={providerForm.data.config?.mall_id || providerForm.data.config?.client_id || ''}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, mall_id: e.target.value, client_id: e.target.value })}
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Mode Lingkungan</label>
                                                    <select
                                                        className="form-select form-select-solid"
                                                        value={providerForm.data.config?.mode || 'sandbox'}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, mode: e.target.value })}
                                                    >
                                                        <option value="sandbox">Sandbox / Testing</option>
                                                        <option value="production">Production / Live</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">Shared Key / Secret Key</label>
                                                <input
                                                    type="password"
                                                    className="form-control form-control-solid font-monospace"
                                                    placeholder="DOKU Shared Key..."
                                                    value={providerForm.data.config?.shared_key || ''}
                                                    onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, shared_key: e.target.value })}
                                                />
                                            </div>
                                        </>
                                    )}

                                    {/* MOOTA CONFIG FIELDS */}
                                    {(editingProvider?.id || providerForm.data.id || '').toUpperCase() === 'MOOTA' && (
                                        <>
                                            <div className="mb-4">
                                                <label className="form-label fw-bold text-gray-800">Moota API Personal Access Token</label>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-solid font-monospace"
                                                    placeholder="Token API Moota..."
                                                    value={providerForm.data.config?.api_token || ''}
                                                    onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, api_token: e.target.value })}
                                                />
                                            </div>
                                        </>
                                    )}

                                    {/* GENERIC / CUSTOM PROVIDER CONFIG FIELDS */}
                                    {!['TRIPAY', 'DOKU', 'MOOTA', 'CASH_OFFLINE'].includes((editingProvider?.id || providerForm.data.id || '').toUpperCase()) && (editingProvider?.id || providerForm.data.id) && (
                                        <>
                                            <div className="row g-4 mb-4">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Server Key / API Key</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="API Key / Server Key..."
                                                        value={providerForm.data.config?.api_key || providerForm.data.config?.server_key || ''}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, api_key: e.target.value, server_key: e.target.value })}
                                                    />
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Client Key / Merchant ID</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="Client Key / Merchant ID..."
                                                        value={providerForm.data.config?.client_key || providerForm.data.config?.merchant_id || ''}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, client_key: e.target.value, merchant_id: e.target.value })}
                                                    />
                                                </div>
                                            </div>
                                            <div className="row g-4 mb-4">
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Mode Lingkungan</label>
                                                    <select
                                                        className="form-select form-select-solid"
                                                        value={providerForm.data.config?.mode || 'sandbox'}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, mode: e.target.value })}
                                                    >
                                                        <option value="sandbox">Sandbox / Testing</option>
                                                        <option value="production">Production / Live</option>
                                                    </select>
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Secret Key / Private Key (Opsional)</label>
                                                    <input
                                                        type="password"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="Secret Key..."
                                                        value={providerForm.data.config?.secret_key || providerForm.data.config?.private_key || ''}
                                                        onChange={(e) => providerForm.setData('config', { ...providerForm.data.config, secret_key: e.target.value, private_key: e.target.value })}
                                                    />
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    <div className="form-check form-switch form-check-custom form-check-solid form-check-success pt-4 border-top">
                                        <input
                                            className="form-check-input h-25px w-45px cursor-pointer"
                                            type="checkbox"
                                            id="provider_active_toggle"
                                            checked={Boolean(providerForm.data.is_active)}
                                            onChange={(e) => providerForm.setData('is_active', e.target.checked)}
                                        />
                                        <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="provider_active_toggle">
                                            Aktifkan Driver Payment Provider Ini
                                        </label>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-end border-top py-3 px-6">
                                    <button type="button" className="btn btn-light btn-sm fw-bold px-4 py-2 me-2" onClick={() => setShowProviderModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-4 py-2" disabled={providerForm.processing}>
                                        {providerForm.processing ? 'Memproses...' : 'Simpan Konfigurasi'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
