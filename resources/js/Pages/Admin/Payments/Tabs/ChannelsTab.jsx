import React, { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import {
    formatRupiah,
    formatCurrencyInput,
    parseCurrencyInput,
} from '@/Utils/general';
import {
    INSTRUCTION_PRESETS,
    parseInstructionsData,
    getProviderBadge,
} from '../utils/paymentHelpers';

export default function ChannelsTab({
    categories = [],
    providers = [],
    methods = [],
    banks = [],
    canCreate = false,
    canEdit = false,
    canDelete = false,
}) {
    const [editingMethod, setEditingMethod] = useState(null);
    const [showMethodModal, setShowMethodModal] = useState(false);
    const [isBankDropdownOpen, setIsBankDropdownOpen] = useState(false);

    // Instruction builder states
    const [instructionMode, setInstructionMode] = useState('structured'); // 'structured' | 'plain'
    const [instructionChannels, setInstructionChannels] = useState([]);
    const [activeInstructionTab, setActiveInstructionTab] = useState(0);
    const [plainInstructions, setPlainInstructions] = useState('');

    const methodForm = useForm({
        id: '',
        payment_category_id: '',
        payment_provider_id: '',
        payment_bank_id: '',
        name: '',
        code: '',
        account_number: '',
        account_holder: '',
        instructions: '',
        fee_type: 'FREE',
        fee_flat: 0,
        fee_percent: 0,
        fee_bearer: 'DONOR',
        min_amount: 10000,
        max_amount: '',
        sort_order: 0,
        is_active: true,
    });

    const syncInstructionsToForm = (mode, channels, plain) => {
        if (mode === 'structured') {
            methodForm.setData('instructions', JSON.stringify(channels));
        } else {
            methodForm.setData('instructions', plain);
        }
    };

    const handleInstructionModeChange = (newMode) => {
        setInstructionMode(newMode);
        if (newMode === 'plain') {
            if (!plainInstructions && instructionChannels.length > 0) {
                const text = instructionChannels
                    .map((c) => {
                        const stepLines = (c.steps || []).map((s, idx) => `${idx + 1}. ${s}`).join('\n');
                        return `[${c.title}]\n${stepLines}`;
                    })
                    .join('\n\n');
                setPlainInstructions(text);
                methodForm.setData('instructions', text);
            } else {
                methodForm.setData('instructions', plainInstructions);
            }
        } else {
            if (instructionChannels.length === 0 && plainInstructions) {
                const lines = plainInstructions.split('\n').filter(Boolean);
                const converted = [{ title: 'Panduan Pembayaran', steps: lines }];
                setInstructionChannels(converted);
                methodForm.setData('instructions', JSON.stringify(converted));
            } else {
                methodForm.setData('instructions', JSON.stringify(instructionChannels));
            }
        }
    };

    const handleApplyInstructionPreset = (presetKey) => {
        const preset = INSTRUCTION_PRESETS[presetKey];
        if (preset) {
            setInstructionMode('structured');
            setInstructionChannels(JSON.parse(JSON.stringify(preset)));
            setActiveInstructionTab(0);
            methodForm.setData('instructions', JSON.stringify(preset));
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.info(`Template instruksi ${presetKey} berhasil dimuat.`);
            }
        }
    };

    const handleAddInstructionChannel = () => {
        const newChannels = [
            ...instructionChannels,
            {
                title: `Kanal Baru ${instructionChannels.length + 1}`,
                steps: ['Langkah 1 cara pembayaran...'],
            },
        ];
        setInstructionChannels(newChannels);
        setActiveInstructionTab(newChannels.length - 1);
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleRemoveInstructionChannel = (indexToRemove, e) => {
        if (e) e.stopPropagation();
        if (instructionChannels.length <= 1) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Minimal harus ada 1 kanal panduan pembayaran.');
            }
            return;
        }
        const newChannels = instructionChannels.filter((_, idx) => idx !== indexToRemove);
        setInstructionChannels(newChannels);
        setActiveInstructionTab((prev) => Math.min(prev, newChannels.length - 1));
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleUpdateChannelTitle = (index, newTitle) => {
        const newChannels = [...instructionChannels];
        newChannels[index] = { ...newChannels[index], title: newTitle };
        setInstructionChannels(newChannels);
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleAddStepToChannel = (channelIndex) => {
        const newChannels = [...instructionChannels];
        const currentSteps = newChannels[channelIndex]?.steps || [];
        newChannels[channelIndex] = {
            ...newChannels[channelIndex],
            steps: [...currentSteps, ''],
        };
        setInstructionChannels(newChannels);
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleRemoveStepFromChannel = (channelIndex, stepIndex) => {
        const newChannels = [...instructionChannels];
        const currentSteps = newChannels[channelIndex]?.steps || [];
        if (currentSteps.length <= 1) {
            if (typeof window !== 'undefined' && window.toastr) {
                window.toastr.warning('Minimal harus ada 1 langkah pembayaran.');
            }
            return;
        }
        newChannels[channelIndex] = {
            ...newChannels[channelIndex],
            steps: currentSteps.filter((_, idx) => idx !== stepIndex),
        };
        setInstructionChannels(newChannels);
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleUpdateStepInChannel = (channelIndex, stepIndex, text) => {
        const newChannels = [...instructionChannels];
        const currentSteps = [...(newChannels[channelIndex]?.steps || [])];
        currentSteps[stepIndex] = text;
        newChannels[channelIndex] = {
            ...newChannels[channelIndex],
            steps: currentSteps,
        };
        setInstructionChannels(newChannels);
        syncInstructionsToForm(instructionMode, newChannels, plainInstructions);
    };

    const handleInsertVariableToStep = (channelIndex, stepIndex, variableTag) => {
        const currentText = instructionChannels[channelIndex]?.steps[stepIndex] || '';
        const updatedText = currentText ? `${currentText} ${variableTag}` : variableTag;
        handleUpdateStepInChannel(channelIndex, stepIndex, updatedText);
    };

    const openCreateMethodModal = (categoryId = '') => {
        setEditingMethod(null);
        methodForm.clearErrors();
        methodForm.reset();

        const defaultBank = banks.length > 0 ? banks[0].id : '';
        const initialPreset = INSTRUCTION_PRESETS[defaultBank] || INSTRUCTION_PRESETS.BCA;
        const initialInst = JSON.stringify(initialPreset);

        const parsed = parseInstructionsData(initialInst);
        setInstructionMode(parsed.mode);
        setInstructionChannels(parsed.channels);
        setActiveInstructionTab(0);
        setPlainInstructions('');

        methodForm.setData({
            id: '',
            payment_category_id: categoryId || (categories.length > 0 ? categories[0].id : ''),
            payment_provider_id: providers.length > 0 ? providers[0].id : '',
            payment_bank_id: defaultBank,
            name: '',
            code: '',
            account_number: '',
            account_holder: '',
            instructions: initialInst,
            fee_type: 'FREE',
            fee_flat: 0,
            fee_percent: 0,
            fee_bearer: 'DONOR',
            min_amount: 10000,
            max_amount: '',
            sort_order: methods.length + 1,
            is_active: true,
        });
        setShowMethodModal(true);
    };

    const openEditMethodModal = (method) => {
        setEditingMethod(method);
        methodForm.clearErrors();

        const feeFlat = parseFloat(method.fee_flat || 0);
        const feePercent = parseFloat(method.fee_percent || 0);
        let feeType = 'FREE';
        if (feeFlat > 0) feeType = 'FLAT';
        else if (feePercent > 0) feeType = 'PERCENT';

        const parsed = parseInstructionsData(method.instructions || '');
        setInstructionMode(parsed.mode);
        setInstructionChannels(parsed.channels);
        setActiveInstructionTab(0);
        setPlainInstructions(parsed.plainText);

        methodForm.setData({
            id: method.id,
            payment_category_id: method.payment_category_id || '',
            payment_provider_id: method.payment_provider_id || '',
            payment_bank_id: method.payment_bank_id || '',
            name: method.name || '',
            code: method.code || '',
            account_number: method.account_number || '',
            account_holder: method.account_holder || '',
            instructions: method.instructions || '',
            fee_type: feeType,
            fee_flat: method.fee_flat || 0,
            fee_percent: method.fee_percent || 0,
            fee_bearer: method.fee_bearer || 'DONOR',
            min_amount: method.min_amount || 10000,
            max_amount: method.max_amount || '',
            sort_order: method.sort_order || 0,
            is_active: Boolean(method.is_active),
        });
        setShowMethodModal(true);
    };

    const handleMasterBankSelectInMethod = (bankId) => {
        methodForm.setData('payment_bank_id', bankId);
        if (bankId) {
            const selectedBank = banks.find((b) => b.id === bankId);
            if (selectedBank) {
                if (!methodForm.data.name || editingMethod === null) {
                    methodForm.setData('name', selectedBank.name);
                }
            }
            if (INSTRUCTION_PRESETS[bankId] && (!editingMethod || !editingMethod.instructions)) {
                handleApplyInstructionPreset(bankId);
            }
        }
    };

    const handleMethodSubmit = (e) => {
        e.preventDefault();

        // Ensure instructions payload is synchronized before submit
        if (instructionMode === 'structured') {
            methodForm.setData('instructions', JSON.stringify(instructionChannels));
        } else {
            methodForm.setData('instructions', plainInstructions);
        }

        if (editingMethod) {
            methodForm.post(`/dns-admin/payments/methods/${editingMethod.id}`, {
                _method: 'put',
                onSuccess: () => {
                    setShowMethodModal(false);
                    methodForm.reset();
                },
            });
        } else {
            methodForm.post('/dns-admin/payments/methods', {
                onSuccess: () => {
                    setShowMethodModal(false);
                    methodForm.reset();
                },
            });
        }
    };

    const toggleMethodStatus = (method) => {
        router.post(`/dns-admin/payments/methods/${method.id}`, {
            _method: 'put',
            payment_category_id: method.payment_category_id,
            payment_provider_id: method.payment_provider_id,
            payment_bank_id: method.payment_bank_id,
            name: method.name,
            code: method.code,
            is_active: !method.is_active,
        });
    };

    const promptDeleteMethod = (method) => {
        if (typeof window !== 'undefined' && window.Swal) {
            window.Swal.fire({
                title: 'Hapus Metode Pembayaran?',
                text: `Apakah Anda yakin ingin menghapus metode "${method.name}"? Data akan dihapus secara aman (soft delete) sehingga riwayat transaksi donasi tetap terjaga.`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Ya, Hapus!',
                cancelButtonText: 'Batal',
                customClass: {
                    confirmButton: 'btn btn-danger font-weight-bold px-6',
                    cancelButton: 'btn btn-light font-weight-bold px-6',
                },
            }).then((result) => {
                if (result.isConfirmed) {
                    router.delete(`/dns-admin/payments/methods/${method.id}`);
                }
            });
        } else {
            if (confirm(`Hapus metode "${method.name}"?`)) {
                router.delete(`/dns-admin/payments/methods/${method.id}`);
            }
        }
    };

    return (
        <div className="d-flex flex-column gap-6">
            {categories.map((category) => {
                const catMethods = category.payment_methods || [];
                return (
                    <div key={category.id} className="card border border-gray-200 shadow-none rounded-3">
                        <div className="card-header border-0 pt-5 pb-3 d-flex align-items-center justify-content-between">
                            <div className="d-flex align-items-center gap-3">
                                <div className="symbol symbol-40px symbol-circle bg-light-primary text-primary d-flex align-items-center justify-content-center">
                                    <i className="ki-outline ki-wallet fs-3 text-primary"></i>
                                </div>
                                <div>
                                    <div className="d-flex align-items-center gap-2">
                                        <h3 className="card-title fw-bolder text-gray-900 fs-5 mb-0">{category.name}</h3>
                                        <span className="badge badge-light-secondary font-monospace fs-9 text-uppercase px-2">{category.id}</span>
                                    </div>
                                    <span className="text-muted fs-8 fw-semibold">{category.description || 'Kategori transaksi pembayaran'}</span>
                                </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <span className="badge badge-light-primary fw-bold fs-8">
                                    {catMethods.length} Metode
                                </span>
                                {canCreate && (
                                    <button
                                        type="button"
                                        className="btn btn-icon btn-sm btn-light-primary rounded-circle"
                                        onClick={() => openCreateMethodModal(category.id)}
                                        title="Tambah Metode ke Kategori Ini"
                                    >
                                        <i className="ki-outline ki-plus fs-5"></i>
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="card-body p-0">
                            <div className="table-responsive">
                                <table className="table align-middle fs-7 gy-4 mb-0">
                                    <thead>
                                        <tr className="text-start text-muted fw-bolder fs-8 text-uppercase border-bottom border-gray-200 bg-light-subtle">
                                            <th className="ps-6 min-w-200px">METODE PEMBAYARAN</th>
                                            <th className="min-w-160px">ROUTING GATEWAY</th>
                                            <th className="min-w-160px">BIAYA ADMIN</th>
                                            <th className="min-w-120px">MIN. NOMINAL</th>
                                            <th className="min-w-100px">STATUS</th>
                                            <th className="pe-6 text-end min-w-120px">ACTIONS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {catMethods.length > 0 ? (
                                            catMethods.map((method) => {
                                                const providerCode = method.provider?.code || '';
                                                const logoPath = method.effective_icon || method.bank?.logo;

                                                return (
                                                    <tr key={method.id} className="border-bottom border-dashed border-gray-200 hover-bg-light transition-all">
                                                        <td className="ps-6">
                                                            <div className="d-flex align-items-center">
                                                                <div className="symbol symbol-40px symbol-2px me-3 border border-gray-200 bg-light d-flex align-items-center justify-content-center overflow-hidden">
                                                                    {logoPath ? (
                                                                        <img src={logoPath.startsWith('/') ? logoPath : '/storage/' + logoPath} alt={method.name} className="w-100 h-100 object-fit-cover" />
                                                                    ) : (
                                                                        <i className="ki-outline ki-credit-cart fs-3 text-primary"></i>
                                                                    )}
                                                                </div>
                                                                <div className="d-flex flex-column">
                                                                    <span className="fw-bold text-gray-900 fs-6 mb-1">{method.name}</span>
                                                                    {(method.account_number || method.account_holder) && (
                                                                        <span className="text-gray-700 fs-8 fw-semibold mb-1">
                                                                            <i className="ki-outline ki-wallet fs-9 me-1 text-primary"></i>
                                                                            {method.account_number && <span className="font-monospace text-dark me-2">{method.account_number}</span>}
                                                                            {method.account_holder && <span className="text-muted">a.n {method.account_holder}</span>}
                                                                        </span>
                                                                    )}
                                                                    <span className="text-muted fs-8 font-monospace">
                                                                        {method.bank ? `Master Bank: ${method.bank.name}` : `Kode: ${method.code}`}
                                                                    </span>
                                                                    {(() => {
                                                                        let pChannels = [];
                                                                        if (method.instructions) {
                                                                            try {
                                                                                const parsed = JSON.parse(method.instructions);
                                                                                if (Array.isArray(parsed)) pChannels = parsed;
                                                                            } catch (e) { }
                                                                        }
                                                                        if (pChannels.length > 0) {
                                                                            return (
                                                                                <div className="d-flex flex-wrap gap-1 mt-1">
                                                                                    {pChannels.slice(0, 3).map((pc, idx) => (
                                                                                        <span key={idx} className="badge badge-light-primary fs-9 px-2 py-0 fw-semibold" title={pc.title}>
                                                                                            <i className="ki-outline ki-document fs-9 me-1 text-primary"></i>{pc.title}
                                                                                        </span>
                                                                                    ))}
                                                                                    {pChannels.length > 3 && (
                                                                                        <span className="badge badge-light-secondary fs-9 px-1 py-0">+{pChannels.length - 3}</span>
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        }
                                                                        return null;
                                                                    })()}
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td>
                                                            {getProviderBadge(providerCode)}
                                                        </td>

                                                        <td>
                                                            <div className="d-flex flex-column fs-7">
                                                                {parseFloat(method.fee_flat) > 0 && (
                                                                    <span className="fw-semibold text-gray-800">Flat: {formatRupiah(method.fee_flat)}</span>
                                                                )}
                                                                {parseFloat(method.fee_percent) > 0 && (
                                                                    <span className="fw-semibold text-primary">{method.fee_percent}% per trx</span>
                                                                )}
                                                                {parseFloat(method.fee_flat) == 0 && parseFloat(method.fee_percent) == 0 && (
                                                                    <span className="badge badge-light-success text-success fs-9 w-fit">Gratis Admin</span>
                                                                )}
                                                                {(parseFloat(method.fee_flat) > 0 || parseFloat(method.fee_percent) > 0) && (
                                                                    <span className={`badge ${method.fee_bearer === 'ORGANIZATION' ? 'badge-light-warning text-warning' : 'badge-light-info text-info'} fs-9 w-fit mt-1`}>
                                                                        {method.fee_bearer === 'ORGANIZATION' ? 'Ditanggung Yayasan' : 'Dibebankan Donatur'}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>

                                                        <td>
                                                            <span className="fw-semibold text-gray-800">{formatRupiah(method.min_amount)}</span>
                                                        </td>

                                                        <td>
                                                            <div className="form-check form-switch form-check-custom form-check-solid form-check-success">
                                                                <input
                                                                    className="form-check-input h-20px w-35px cursor-pointer"
                                                                    type="checkbox"
                                                                    checked={Boolean(method.is_active)}
                                                                    onChange={() => toggleMethodStatus(method)}
                                                                    disabled={!canEdit}
                                                                />
                                                                <span className={`ms-2 fw-bold fs-8 ${method.is_active ? 'text-success' : 'text-muted'}`}>
                                                                    {method.is_active ? 'Aktif' : 'Non-aktif'}
                                                                </span>
                                                            </div>
                                                        </td>

                                                        <td className="pe-6 text-end">
                                                            <div className="d-flex align-items-center justify-content-end gap-1">
                                                                {canEdit && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEditMethodModal(method)}
                                                                        className="btn btn-icon btn-sm btn-active-light-info rounded-circle"
                                                                        title="Edit Method & Routing"
                                                                    >
                                                                        <i className="ki-outline ki-pencil fs-5 text-info"></i>
                                                                    </button>
                                                                )}
                                                                {canDelete && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => promptDeleteMethod(method)}
                                                                        className="btn btn-icon btn-sm btn-active-light-danger rounded-circle"
                                                                        title="Hapus Method"
                                                                    >
                                                                        <i className="ki-outline ki-trash fs-5 text-danger"></i>
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="text-center py-6 text-muted fs-7">
                                                    Belum ada metode pembayaran pada kategori ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                );
            })}

            {/* MODAL CREATE/EDIT PAYMENT METHOD & ROUTING */}
            {showMethodModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
                    <div className="modal-dialog modal-dialog-centered modal-lg">
                        <div className="modal-content rounded-4 border-0">
                            <div className="modal-header border-bottom py-4 px-6 d-flex align-items-center justify-content-between">
                                <h3 className="modal-title fw-bold text-gray-900">
                                    {editingMethod ? 'Edit Metode & Routing Pembayaran' : 'Tambah Metode Pembayaran Baru'}
                                </h3>
                                <div className="btn btn-sm btn-icon btn-active-color-primary rounded-circle cursor-pointer" onClick={() => setShowMethodModal(false)}>
                                    <i className="ki-outline ki-cross fs-1"></i>
                                </div>
                            </div>

                            <form onSubmit={handleMethodSubmit}>
                                <div className="modal-body px-6 py-5">
                                    {/* MASTER BANK CUSTOM DROPDOWN WITH LOGOS */}
                                    {(() => {
                                        const selectedBankObj = banks.find((b) => b.id === methodForm.data.payment_bank_id);
                                        const selectedBankLogoUrl = selectedBankObj?.logo ? (selectedBankObj.logo.startsWith('/') ? selectedBankObj.logo : '/storage/' + selectedBankObj.logo) : null;

                                        return (
                                            <div className="mb-4 bg-light-primary p-4 rounded-3 border border-primary border-opacity-25 position-relative">
                                                <label className="form-label fw-bold text-primary fs-6 mb-2 d-flex align-items-center justify-content-between">
                                                    <span><i className="ki-outline ki-bank me-1 text-primary"></i> Pilih Logo Bank</span>
                                                    {methodForm.data.payment_bank_id && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-link btn-color-danger p-0 fs-8 fw-semibold"
                                                            onClick={() => {
                                                                handleMasterBankSelectInMethod('');
                                                                setIsBankDropdownOpen(false);
                                                            }}
                                                        >
                                                            <i className="ki-outline ki-cross-circle fs-8 me-1"></i> Reset Logo
                                                        </button>
                                                    )}
                                                </label>

                                                {/* Custom Dropdown Trigger Button with Logo */}
                                                <div className="position-relative">
                                                    <button
                                                        type="button"
                                                        className="btn btn-solid btn-white w-100 d-flex align-items-center justify-content-between border border-gray-300 rounded-3 py-3 px-4 shadow-sm text-start"
                                                        onClick={() => setIsBankDropdownOpen(!isBankDropdownOpen)}
                                                    >
                                                        <div className="d-flex align-items-center gap-3 overflow-hidden">
                                                            {selectedBankObj ? (
                                                                <>
                                                                    <div className="w-30px h-30px d-flex align-items-center justify-content-center bg-light rounded-2 overflow-hidden flex-shrink-0 border border-gray-200">
                                                                        {selectedBankLogoUrl ? (
                                                                            <img src={selectedBankLogoUrl} alt={selectedBankObj.name} className="w-100 h-100 object-fit-contain p-1" />
                                                                        ) : (
                                                                            <i className="ki-outline ki-bank text-primary fs-5"></i>
                                                                        )}
                                                                    </div>
                                                                    <span className="fw-bolder text-gray-900 fs-6 text-truncate">
                                                                        {selectedBankObj.name}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <span className="text-gray-500 fw-semibold fs-6">
                                                                    -- Pilih Logo Bank --
                                                                </span>
                                                            )}
                                                        </div>
                                                        <i className={`ki-outline ${isBankDropdownOpen ? 'ki-up' : 'ki-down'} fs-4 text-gray-600 ms-2`}></i>
                                                    </button>

                                                    {/* Custom Dropdown Menu List with Bank Logos */}
                                                    {isBankDropdownOpen && (
                                                        <div
                                                            className="position-absolute start-0 end-0 mt-2 bg-white rounded-3 shadow-lg border border-gray-300 py-2 z-index-1055 overflow-auto"
                                                            style={{ maxHeight: '260px', zIndex: 1060 }}
                                                        >
                                                            <div
                                                                className={`px-4 py-3 cursor-pointer d-flex align-items-center gap-3 hover-bg-light ${!methodForm.data.payment_bank_id ? 'bg-light-primary text-primary fw-bold' : 'text-gray-700'}`}
                                                                onClick={() => {
                                                                    handleMasterBankSelectInMethod('');
                                                                    setIsBankDropdownOpen(false);
                                                                }}
                                                            >
                                                                <div className="w-25px h-25px d-flex align-items-center justify-content-center bg-light rounded-2 flex-shrink-0">
                                                                    <i className="ki-outline ki-cross text-muted fs-6"></i>
                                                                </div>
                                                                <span className="fs-7 font-monospace">-- Tanpa Logo Bank / Custom --</span>
                                                            </div>

                                                            <div className="separator my-1"></div>

                                                            {banks.map((b) => {
                                                                const isSelected = methodForm.data.payment_bank_id === b.id;
                                                                const logoUrl = b.logo ? (b.logo.startsWith('/') ? b.logo : '/storage/' + b.logo) : null;

                                                                return (
                                                                    <div
                                                                        key={b.id}
                                                                        className={`px-4 py-3 cursor-pointer d-flex align-items-center justify-content-between hover-bg-light ${isSelected ? 'bg-light-primary text-primary fw-bolder' : 'text-gray-800'
                                                                            }`}
                                                                        onClick={() => {
                                                                            handleMasterBankSelectInMethod(b.id);
                                                                            setIsBankDropdownOpen(false);
                                                                        }}
                                                                    >
                                                                        <div className="d-flex align-items-center gap-3 overflow-hidden">
                                                                            <div className="w-30px h-30px d-flex align-items-center justify-content-center bg-light rounded-2 overflow-hidden flex-shrink-0 border border-gray-200">
                                                                                {logoUrl ? (
                                                                                    <img src={logoUrl} alt={b.name} className="w-100 h-100 object-fit-contain p-1" />
                                                                                ) : (
                                                                                    <i className="ki-outline ki-bank text-muted fs-6"></i>
                                                                                )}
                                                                            </div>
                                                                            <span className="fs-6 font-monospace text-truncate">
                                                                                {b.name}
                                                                            </span>
                                                                        </div>
                                                                        {isSelected && (
                                                                            <i className="ki-outline ki-check fs-4 text-primary ms-2"></i>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>

                                                <span className="text-muted fs-8 mt-2 d-block">
                                                    Memilih bank akan otomatis memasang logo resmi bank tanpa perlu mengunggah file gambar kustom.
                                                </span>
                                            </div>
                                        );
                                    })()}

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 required">Kategori Pembayaran</label>
                                            <select
                                                className="form-select form-select-lg form-select-solid"
                                                value={methodForm.data.payment_category_id}
                                                onChange={(e) => methodForm.setData('payment_category_id', e.target.value)}
                                                required
                                            >
                                                <option value="">-- Pilih Kategori --</option>
                                                {categories.map((c) => (
                                                    <option key={c.id} value={c.id}>{c.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 required">Gateway Provider</label>
                                            <select
                                                className="form-select form-select-lg form-select-solid text-primary fw-bold"
                                                value={methodForm.data.payment_provider_id}
                                                onChange={(e) => methodForm.setData('payment_provider_id', e.target.value)}
                                                required
                                            >
                                                <option value="">-- Pilih Provider Gateway--</option>
                                                {providers.map((p) => (
                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800 required">Nama Metode Pembayaran</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-lg form-control-solid"
                                                placeholder="Contoh: BCA Virtual Account"
                                                value={methodForm.data.name}
                                                onChange={(e) => methodForm.setData('name', e.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Kode Unik / Code Slug</label>
                                            <input
                                                type="text"
                                                className="form-control form-control-lg form-control-solid font-monospace"
                                                placeholder="bca_va"
                                                value={methodForm.data.code}
                                                onChange={(e) => methodForm.setData('code', e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    {/* BIAYA ADMIN SECTION */}
                                    <div className="mb-4 bg-light p-4 rounded-3 border border-gray-200">
                                        <label className="form-label fw-bold text-gray-800 fs-6 mb-2">Biaya Admin</label>

                                        <div className="d-flex gap-2 mb-3">
                                            <button
                                                type="button"
                                                className={`btn btn-sm flex-grow-1 ${methodForm.data.fee_type === 'FREE' ? 'btn-primary fw-bold' : 'btn-light text-gray-700'}`}
                                                onClick={() => methodForm.setData({ ...methodForm.data, fee_type: 'FREE', fee_flat: 0, fee_percent: 0 })}
                                            >
                                                <i className="ki-outline ki-verify fs-6 me-1"></i> Gratis (Rp 0)
                                            </button>
                                            <button
                                                type="button"
                                                className={`btn btn-sm flex-grow-1 ${methodForm.data.fee_type === 'FLAT' ? 'btn-primary fw-bold' : 'btn-light text-gray-700'}`}
                                                onClick={() => methodForm.setData({ ...methodForm.data, fee_type: 'FLAT', fee_percent: 0 })}
                                            >
                                                <i className="ki-outline ki-dollar fs-6 me-1"></i> Nominal Tetap (Rp)
                                            </button>
                                            <button
                                                type="button"
                                                className={`btn btn-sm flex-grow-1 ${methodForm.data.fee_type === 'PERCENT' ? 'btn-primary fw-bold' : 'btn-light text-gray-700'}`}
                                                onClick={() => methodForm.setData({ ...methodForm.data, fee_type: 'PERCENT', fee_flat: 0 })}
                                            >
                                                <i className="ki-outline ki-percentage fs-6 me-1"></i> Persentase (%)
                                            </button>
                                        </div>

                                        {methodForm.data.fee_type === 'FLAT' && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold text-gray-700 fs-7">Nominal Biaya Admin Flat</label>
                                                <div className="input-group input-group-solid">
                                                    <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="4.250"
                                                        value={formatCurrencyInput(methodForm.data.fee_flat)}
                                                        onChange={(e) => methodForm.setData('fee_flat', parseCurrencyInput(e.target.value))}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {methodForm.data.fee_type === 'PERCENT' && (
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold text-gray-700 fs-7">Persentase Biaya Admin</label>
                                                <div className="input-group input-group-solid">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        className="form-control form-control-solid font-monospace"
                                                        placeholder="0.7"
                                                        value={methodForm.data.fee_percent}
                                                        onChange={(e) => methodForm.setData('fee_percent', e.target.value)}
                                                    />
                                                    <span className="input-group-text fw-bold text-gray-700">%</span>
                                                </div>
                                            </div>
                                        )}

                                        {methodForm.data.fee_type !== 'FREE' && (
                                            <div className="mt-3 pt-3 border-top border-gray-300">
                                                <label className="form-label fw-bold text-gray-800 fs-7 mb-2">Biaya Admin Dibebankan Kepada:</label>
                                                <div className="d-flex gap-5">
                                                    <label className="form-check form-check-custom form-check-solid cursor-pointer">
                                                        <input
                                                            className="form-check-input h-20px w-20px"
                                                            type="radio"
                                                            name="fee_bearer"
                                                            value="DONOR"
                                                            checked={methodForm.data.fee_bearer === 'DONOR'}
                                                            onChange={(e) => methodForm.setData('fee_bearer', e.target.value)}
                                                        />
                                                        <span className="form-check-label fw-semibold text-gray-800 fs-7 ms-2">
                                                            Donatur / Pembayar <span className="text-muted fs-8 d-block">(Ditambahkan ke total tagihan)</span>
                                                        </span>
                                                    </label>
                                                    <label className="form-check form-check-custom form-check-solid cursor-pointer">
                                                        <input
                                                            className="form-check-input h-20px w-20px"
                                                            type="radio"
                                                            name="fee_bearer"
                                                            value="ORGANIZATION"
                                                            checked={methodForm.data.fee_bearer === 'ORGANIZATION'}
                                                            onChange={(e) => methodForm.setData('fee_bearer', e.target.value)}
                                                        />
                                                        <span className="form-check-label fw-semibold text-gray-800 fs-7 ms-2">
                                                            Yayasan / Admin <span className="text-muted fs-8 d-block">(Dipotong dari hasil donasi)</span>
                                                        </span>
                                                    </label>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* CONDITIONAL TRANSFER BANK ACCOUNT INPUT */}
                                    {(() => {
                                        const selectedCat = categories.find((c) => c.id === methodForm.data.payment_category_id);
                                        const isTransferCategory = selectedCat
                                            ? (selectedCat.id === 'BANK_TRANSFER' || selectedCat.id.includes('TRANSFER') || selectedCat.name.toLowerCase().includes('transfer') || selectedCat.name.toLowerCase().includes('bank'))
                                            : false;

                                        if (!isTransferCategory) return null;

                                        return (
                                            <div className="row g-4 mb-4 p-4 bg-light-info rounded-3 border border-info border-opacity-25">
                                                <div className="col-12 mb-1">
                                                    <span className="fw-bold text-info fs-7 d-flex align-items-center">
                                                        <i className="ki-outline ki-bank me-1 text-info"></i> Detail Rekening Bank Penerima (Transfer Direct)
                                                    </span>
                                                </div>
                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Nomor Rekening Bank</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-lg form-control-solid font-monospace"
                                                        placeholder="Contoh: 1234567890"
                                                        value={methodForm.data.account_number}
                                                        onChange={(e) => methodForm.setData('account_number', e.target.value)}
                                                    />
                                                </div>

                                                <div className="col-md-6">
                                                    <label className="form-label fw-bold text-gray-800">Nama Pemilik Rekening (a.n)</label>
                                                    <input
                                                        type="text"
                                                        className="form-control form-control-lg form-control-solid"
                                                        placeholder="Contoh: Yayasan OpenDonasi"
                                                        value={methodForm.data.account_holder}
                                                        onChange={(e) => methodForm.setData('account_holder', e.target.value)}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {/* MIN & MAX DONATION AMOUNT */}
                                    <div className="row g-4 mb-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Batas Minimal Donasi</label>
                                            <div className="input-group input-group-solid">
                                                <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-lg form-control-solid font-monospace"
                                                    placeholder="10.000"
                                                    value={formatCurrencyInput(methodForm.data.min_amount)}
                                                    onChange={(e) => methodForm.setData('min_amount', parseCurrencyInput(e.target.value))}
                                                />
                                            </div>
                                            <span className="text-muted fs-8 mt-1 d-block">Nominal donasi terkecil yang diizinkan (default: Rp 10.000).</span>
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold text-gray-800">Batas Maksimal Donasi (Opsional)</label>
                                            <div className="input-group input-group-solid">
                                                <span className="input-group-text fw-bold text-gray-700">Rp</span>
                                                <input
                                                    type="text"
                                                    className="form-control form-control-lg form-control-solid font-monospace"
                                                    placeholder="Kosongkan jika tanpa batas"
                                                    value={formatCurrencyInput(methodForm.data.max_amount)}
                                                    onChange={(e) => methodForm.setData('max_amount', parseCurrencyInput(e.target.value))}
                                                />
                                            </div>
                                            <span className="text-muted fs-8 mt-1 d-block">Biarkan kosong jika tidak ada batasan nominal maksimum.</span>
                                        </div>
                                    </div>

                                    {/* PAYMENT INSTRUCTIONS BUILDER */}
                                    <div className="mb-5 p-4 rounded-3 border border-primary border-opacity-25 bg-light-primary bg-opacity-20">
                                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                                            <div>
                                                <label className="form-label fw-bolder text-gray-800 mb-0 d-flex align-items-center fs-6">
                                                    <i className="ki-outline ki-document text-primary me-2 fs-5"></i>
                                                    Petunjuk Cara Pembayaran (Step-by-Step Instructions)
                                                </label>
                                                <span className="text-muted fs-8 d-block mt-1">
                                                    Panduan interaktif per-kanal yang tampil di checkout donatur (misal: m-Banking, myBCA, ATM, dll).
                                                </span>
                                            </div>

                                            <div className="d-flex align-items-center gap-2">
                                                {/* Quick Template Dropdown */}
                                                <div className="dropdown">
                                                    <button
                                                        className="btn btn-sm btn-outline btn-outline-primary btn-active-light-primary dropdown-toggle rounded-pill px-3 py-1 fs-8 fw-semibold"
                                                        type="button"
                                                        data-bs-toggle="dropdown"
                                                        aria-expanded="false"
                                                    >
                                                        <i className="ki-outline ki-file-down me-1"></i> Template Cepat
                                                    </button>
                                                    <ul className="dropdown-menu dropdown-menu-end shadow-sm fs-7">
                                                        <li><h6 className="dropdown-header text-gray-500 fs-8">Pilih Template Bank</h6></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('BCA')}><span className="badge badge-light-primary me-2">BCA</span> m-BCA, myBCA, ATM, KlikBCA</button></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('MANDIRI')}><span className="badge badge-light-primary me-2">MANDIRI</span> Livin' Mandiri, ATM</button></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('BRI')}><span className="badge badge-light-primary me-2">BRI</span> BRImo, ATM BRI</button></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('BNI')}><span className="badge badge-light-primary me-2">BNI</span> BNI Mobile, ATM BNI</button></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('BSI')}><span className="badge badge-light-primary me-2">BSI</span> BSI Mobile, ATM BSI</button></li>
                                                        <li><hr className="dropdown-divider" /></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('QRIS')}><span className="badge badge-light-success me-2">QRIS</span> Scan E-Wallet & M-Banking</button></li>
                                                        <li><button type="button" className="dropdown-item py-2" onClick={() => handleApplyInstructionPreset('CASH')}><span className="badge badge-light-warning me-2">CASH</span> Donasi Kasir / Offline</button></li>
                                                    </ul>
                                                </div>

                                                {/* Mode Switcher Buttons */}
                                                <div className="btn-group btn-group-sm rounded-pill p-1 bg-white border">
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm rounded-pill px-3 py-1 fs-8 fw-bold ${instructionMode === 'structured' ? 'btn-primary shadow-xs' : 'btn-light text-muted'}`}
                                                        onClick={() => handleInstructionModeChange('structured')}
                                                    >
                                                        Tab & Langkah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm rounded-pill px-3 py-1 fs-8 fw-bold ${instructionMode === 'plain' ? 'btn-primary shadow-xs' : 'btn-light text-muted'}`}
                                                        onClick={() => handleInstructionModeChange('plain')}
                                                    >
                                                        Teks Manual
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {instructionMode === 'structured' ? (
                                            <div className="bg-white rounded-3 p-4 border border-gray-200 shadow-xs">
                                                {/* Horizontal Tabs Kanal */}
                                                <div className="d-flex align-items-center border-bottom pb-2 mb-3 overflow-auto">
                                                    <div className="nav nav-pills nav-pills-custom gap-2 flex-nowrap flex-grow-1">
                                                        {instructionChannels.map((channel, cIdx) => (
                                                            <div key={cIdx} className="d-inline-flex align-items-center">
                                                                <button
                                                                    type="button"
                                                                    className={`nav-link py-2 px-3 rounded-pill fs-7 fw-semibold d-flex align-items-center text-nowrap transition-all ${activeInstructionTab === cIdx
                                                                            ? 'bg-primary text-white shadow-xs'
                                                                            : 'bg-light text-gray-700 hover-bg-light-primary'
                                                                        }`}
                                                                    onClick={() => setActiveInstructionTab(cIdx)}
                                                                >
                                                                    <i className={`ki-outline ki-phone me-1 fs-8 ${activeInstructionTab === cIdx ? 'text-white' : 'text-primary'}`}></i>
                                                                    {channel.title || `Kanal ${cIdx + 1}`}
                                                                    {instructionChannels.length > 1 && (
                                                                        <span
                                                                            className="ms-2 badge badge-circle badge-sm p-0 opacity-75 hover-opacity-100 cursor-pointer"
                                                                            style={{ width: '16px', height: '16px', lineHeight: '16px' }}
                                                                            title="Hapus kanal ini"
                                                                            onClick={(e) => handleRemoveInstructionChannel(cIdx, e)}
                                                                        >
                                                                            &times;
                                                                        </span>
                                                                    )}
                                                                </button>
                                                            </div>
                                                        ))}
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-primary rounded-pill py-2 px-3 fs-8 fw-bold text-nowrap d-flex align-items-center"
                                                            onClick={handleAddInstructionChannel}
                                                        >
                                                            <i className="ki-outline ki-plus fs-7 me-1"></i> Tambah Kanal
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Konten Kanal Aktif */}
                                                {instructionChannels[activeInstructionTab] && (
                                                    <div>
                                                        <div className="row g-3 align-items-center mb-3">
                                                            <div className="col-md-7">
                                                                <label className="form-label fs-8 fw-bold text-gray-700 mb-1">
                                                                    Nama Kanal / Media Panduan
                                                                </label>
                                                                <div className="input-group input-group-sm">
                                                                    <span className="input-group-text bg-light text-gray-600">
                                                                        <i className="ki-outline ki-text-bold fs-7"></i>
                                                                    </span>
                                                                    <input
                                                                        type="text"
                                                                        className="form-control form-control-sm form-control-solid fw-semibold"
                                                                        placeholder="Contoh: BCA mobile (m-BCA), myBCA, ATM BCA..."
                                                                        value={instructionChannels[activeInstructionTab].title}
                                                                        onChange={(e) => handleUpdateChannelTitle(activeInstructionTab, e.target.value)}
                                                                    />
                                                                </div>
                                                            </div>

                                                            <div className="col-md-5">
                                                                <span className="text-muted fs-8 d-block mb-1">Sisipkan Tag Variabel Cepat:</span>
                                                                <div className="d-flex flex-wrap gap-1">
                                                                    <button
                                                                        type="button"
                                                                        className="badge badge-light-info border border-info border-opacity-25 px-2 py-1 fs-9 fw-semibold cursor-pointer"
                                                                        title="Klik untuk menyisipkan ke langkah terakhir"
                                                                        onClick={() => {
                                                                            const c = instructionChannels[activeInstructionTab];
                                                                            const lastIdx = Math.max(0, (c.steps?.length || 1) - 1);
                                                                            handleInsertVariableToStep(activeInstructionTab, lastIdx, '{nomor_rekening}');
                                                                        }}
                                                                    >
                                                                        + {'{nomor_rekening}'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        className="badge badge-light-info border border-info border-opacity-25 px-2 py-1 fs-9 fw-semibold cursor-pointer"
                                                                        title="Klik untuk menyisipkan ke langkah terakhir"
                                                                        onClick={() => {
                                                                            const c = instructionChannels[activeInstructionTab];
                                                                            const lastIdx = Math.max(0, (c.steps?.length || 1) - 1);
                                                                            handleInsertVariableToStep(activeInstructionTab, lastIdx, '{atas_nama}');
                                                                        }}
                                                                    >
                                                                        + {'{atas_nama}'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        className="badge badge-light-success border border-success border-opacity-25 px-2 py-1 fs-9 fw-semibold cursor-pointer"
                                                                        title="Klik untuk menyisipkan ke langkah terakhir"
                                                                        onClick={() => {
                                                                            const c = instructionChannels[activeInstructionTab];
                                                                            const lastIdx = Math.max(0, (c.steps?.length || 1) - 1);
                                                                            handleInsertVariableToStep(activeInstructionTab, lastIdx, '{nominal}');
                                                                        }}
                                                                    >
                                                                        + {'{nominal}'}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Step-by-step list */}
                                                        <div className="mb-3">
                                                            <label className="form-label fs-8 fw-bold text-gray-700 mb-2">
                                                                Langkah-Langkah Pembayaran (Urutan 1, 2, 3...)
                                                            </label>
                                                            <div className="d-flex flex-column gap-2">
                                                                {(instructionChannels[activeInstructionTab].steps || []).map((stepText, sIdx) => (
                                                                    <div key={sIdx} className="d-flex align-items-start gap-2">
                                                                        <div
                                                                            className="d-flex align-items-center justify-content-center bg-light-primary text-primary fw-bolder rounded-circle flex-shrink-0 mt-1"
                                                                            style={{ width: '26px', height: '26px', fontSize: '11px' }}
                                                                        >
                                                                            {sIdx + 1}
                                                                        </div>
                                                                        <textarea
                                                                            className="form-control form-control-sm form-control-solid flex-grow-1"
                                                                            rows="2"
                                                                            placeholder={`Tulis langkah ke-${sIdx + 1}...`}
                                                                            value={stepText}
                                                                            onChange={(e) => handleUpdateStepInChannel(activeInstructionTab, sIdx, e.target.value)}
                                                                        ></textarea>
                                                                        <button
                                                                            type="button"
                                                                            className="btn btn-icon btn-sm btn-light-danger rounded-circle flex-shrink-0 mt-1"
                                                                            style={{ width: '28px', height: '28px' }}
                                                                            title="Hapus langkah ini"
                                                                            onClick={() => handleRemoveStepFromChannel(activeInstructionTab, sIdx)}
                                                                        >
                                                                            <i className="ki-outline ki-trash fs-8"></i>
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-light-primary rounded-pill py-2 px-4 fs-8 fw-bold d-flex align-items-center"
                                                            onClick={() => handleAddStepToChannel(activeInstructionTab)}
                                                        >
                                                            <i className="ki-outline ki-plus fs-7 me-1"></i> Tambah Langkah
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="bg-white rounded-3 p-4 border border-gray-200 shadow-xs">
                                                <textarea
                                                    className="form-control form-control-solid"
                                                    rows="5"
                                                    placeholder="Tuliskan petunjuk pembayaran teks bebas disini. Anda dapat menggunakan baris baru atau penomoran biasa..."
                                                    value={plainInstructions}
                                                    onChange={(e) => {
                                                        setPlainInstructions(e.target.value);
                                                        methodForm.setData('instructions', e.target.value);
                                                    }}
                                                ></textarea>
                                                <span className="text-muted fs-8 mt-2 d-block">
                                                    Mode teks bebas cocok untuk instruksi singkat non-tab atau pesan khusus offline.
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="form-check form-switch form-check-custom form-check-solid form-check-success pt-4 border-top">
                                        <input
                                            className="form-check-input h-25px w-45px cursor-pointer"
                                            type="checkbox"
                                            id="method_active_toggle"
                                            checked={Boolean(methodForm.data.is_active)}
                                            onChange={(e) => methodForm.setData('is_active', e.target.checked)}
                                        />
                                        <label className="form-check-label fw-bold text-gray-800 ms-3 cursor-pointer" htmlFor="method_active_toggle">
                                            Aktifkan Metode Pembayaran Ini
                                        </label>
                                    </div>
                                </div>

                                <div className="modal-footer justify-content-end border-top py-3 px-6">
                                    <button type="button" className="btn btn-light btn-sm fw-bold px-4 py-2 me-2" onClick={() => setShowMethodModal(false)}>
                                        Batal
                                    </button>
                                    <button type="submit" className="btn btn-primary btn-sm fw-bold px-4 py-2" disabled={methodForm.processing}>
                                        {methodForm.processing ? 'Memproses...' : 'Simpan Metode'}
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
