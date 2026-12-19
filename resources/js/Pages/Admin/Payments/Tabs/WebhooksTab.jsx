import React from 'react';
import { copyToClipboard } from '@/Utils/general';
import { getProviderBadge } from '../utils/paymentHelpers';

export default function WebhooksTab({ webhookUrls = {} }) {
    return (
        <div className="card border border-gray-200 shadow-none rounded-3">
            <div className="card-header border-0 pt-6 px-6 px-lg-8">
                <div className="card-title m-0 d-flex align-items-center gap-3">
                    <div className="symbol symbol-35px bg-primary rounded d-flex align-items-center justify-content-center text-white">
                        <i className="ki-outline ki-code text-white fs-3"></i>
                    </div>
                    <div>
                        <h3 className="fw-bolder text-gray-900 fs-5 mb-0">URL Callback Webhook Payment Gateway</h3>
                        <span className="text-muted fs-8">URL webhook resmi untuk penerimaan notifikasi status pembayaran lunas secara real-time</span>
                    </div>
                </div>
            </div>
            <div className="card-body pt-2 px-6 px-lg-8">
                <p className="text-muted fs-7 mb-6">
                    Salin URL Webhook berikut dan pasang di Dashboard Vendor Payment Gateway Anda (Tripay, DOKU, Moota, dll) agar notifikasi pembayaran lunas diterima secara otomatis oleh OpenDonasi.
                </p>

                <div className="d-flex flex-column gap-4">
                    {Object.entries(webhookUrls).map(([providerKey, urlStr]) => (
                        <div key={providerKey} className="border border-gray-300 rounded-3 p-4 bg-light">
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                                <div className="d-flex align-items-center gap-2">
                                    <span className="fw-bold text-gray-900 fs-6">{providerKey} Webhook Endpoint</span>
                                    {getProviderBadge(providerKey)}
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-outline btn-outline-primary btn-sm fw-bold d-flex align-items-center gap-2 px-3 py-1.5"
                                    onClick={() => copyToClipboard(urlStr, providerKey)}
                                >
                                    <i className="ki-outline ki-copy fs-6"></i>
                                    <span>Salin URL</span>
                                </button>
                            </div>
                            <div className="input-group input-group-solid">
                                <span className="input-group-text bg-white border-0 text-success fw-bold">POST</span>
                                <input
                                    type="text"
                                    className="form-control font-monospace bg-white border-0 text-gray-800 fs-7"
                                    value={urlStr}
                                    readOnly
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
