<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function portal(): Response
    {
        return Inertia::render('Billing/Portal', [
            'client' => [
                'initials' => 'MK',
                'company_name' => 'PT Maju Karya Digital',
                'billing_email' => 'billing@majukarya.co.id',
                'status' => 'past_due',
                'plan_badge' => 'Paket Pro • Rp 500.000/bln',
                'valid_until' => 'Aktif sampai 7 Januari 2027',
            ],
            'subscription' => [
                'license_key' => 'LIC-MKD-2026-8841',
                'domain' => 'app.majukarya.co.id',
                'license_status_label' => 'License Key Aktif • Domain Terikat',
                'next_billing_amount' => 'Rp 5.000.000/tahun',
                'next_billing_date' => '15 Desember 2026',
                'payment_method_id' => 'autodebit_xendit',
                'payment_method_label' => 'Auto-debit Xendit • Kartu/E-Wallet',
                'available_payment_methods' => [
                    [
                        'id' => 'autodebit_xendit',
                        'label' => 'Auto-debit Xendit • Kartu/E-Wallet',
                        'description' => 'Tagihan berulang didebit otomatis setiap siklus tagihan.',
                    ],
                    [
                        'id' => 'invoice_va_qris',
                        'label' => 'Invoice Otomatis VA/QRIS',
                        'description' => 'Invoice dikirim ke email billing dengan Virtual Account & QRIS.',
                    ],
                ],
                'grace_period' => [
                    'remaining_days' => 3,
                    'deadline' => '11 Desember 2026',
                    'message' => 'Tagihan perpanjangan INV-2026-0891 melewati tanggal jatuh tempo. Anda berada dalam Grace Period selama 3 hari hingga 11 Desember 2026. Jika melewati batas waktu, validasi License Key dan akses panel admin app.majukarya.co.id akan ditangguhkan otomatis.',
                ],
                'webhook_sync' => [
                    'status' => 'Terhubung',
                    'last_synced_at' => '08 Des 2026, 13:40 WIB',
                    'endpoint' => 'https://app.majukarya.co.id/api/billing/webhook',
                ],
                'pending_invoice' => 'INV-2026-0891',
            ],
            'invoices' => [
                [
                    'id' => 'INV-2026-0891',
                    'date' => '01 Des 2026',
                    'due_date' => '08 Des 2026',
                    'description' => 'Perpanjangan Paket Pro Tahunan (app.majukarya.co.id)',
                    'amount' => 5000000,
                    'status' => 'unpaid',
                    'status_label' => 'Belum Dibayar',
                    'payment_method' => 'Auto-debit Xendit • Kartu/E-Wallet',
                    'type' => 'renewal',
                ],
                [
                    'id' => 'INV-2026-0614',
                    'date' => '15 Sep 2026',
                    'due_date' => '15 Sep 2026',
                    'description' => 'Add-on Dedicated Webhook Sync & Multi-Region Backup',
                    'amount' => 750000,
                    'status' => 'paid',
                    'status_label' => 'Lunas',
                    'payment_method' => 'Invoice Otomatis VA/QRIS',
                    'type' => 'addon',
                ],
                [
                    'id' => 'INV-2026-0209',
                    'date' => '07 Jan 2026',
                    'due_date' => '07 Jan 2026',
                    'description' => 'Langganan Paket Pro Tahunan • Siklus 2026',
                    'amount' => 5000000,
                    'status' => 'paid',
                    'status_label' => 'Lunas',
                    'payment_method' => 'Auto-debit Xendit • Kartu/E-Wallet',
                    'type' => 'subscription',
                ],
                [
                    'id' => 'INV-2026-0102',
                    'date' => '05 Jan 2026',
                    'due_date' => '05 Jan 2026',
                    'description' => 'Biaya Setup Awal, Konfigurasi Domain & SSL Wildcard',
                    'amount' => 1500000,
                    'status' => 'paid',
                    'status_label' => 'Lunas',
                    'payment_method' => 'Invoice Otomatis VA/QRIS',
                    'type' => 'setup',
                ],
            ],
        ]);
    }

    public function checkout(): Response
    {
        return Inertia::render('Billing/Checkout', [
            'plans' => [
                [
                    'id' => 'basic',
                    'name' => 'Paket Basic',
                    'tagline' => 'Untuk website profil perusahaan & landing page klien.',
                    'monthly_price' => 250000,
                    'annual_price' => 2500000,
                    'setup_fee' => 500000,
                    'features' => [
                        '1 Domain Website Klien Terikat',
                        'License Key & SSL Otomatis',
                        'Webhook Sync Standar',
                        'Backup Harian 7 Hari',
                    ],
                ],
                [
                    'id' => 'pro',
                    'name' => 'Paket Pro',
                    'tagline' => 'Untuk aplikasi web bisnis dengan integrasi payment & SLA.',
                    'monthly_price' => 500000,
                    'annual_price' => 5000000,
                    'setup_fee' => 1000000,
                    'recommended' => true,
                    'features' => [
                        'Hingga 3 Subdomain Terikat',
                        'Auto-Debit & Invoice VA/QRIS',
                        'Webhook Sync Real-time + Retry',
                        'Backup Harian 30 Hari & Staging',
                    ],
                ],
                [
                    'id' => 'enterprise',
                    'name' => 'Paket Enterprise',
                    'tagline' => 'Infrastruktur terisolasi dengan kapasitas tinggi & SLA 99.9%.',
                    'monthly_price' => 1250000,
                    'annual_price' => 12500000,
                    'setup_fee' => 2500000,
                    'features' => [
                        'Domain & Multi-Tenant Tanpa Batas',
                        'Dedicated Database & Instance',
                        'Custom Webhook & Audit Log Penuh',
                        'Prioritas Dukungan Teknis 24/7',
                    ],
                ],
            ],
            'paymentMethods' => [
                [
                    'id' => 'autodebit',
                    'name' => 'Auto-debit (Xendit • Kartu / E-Wallet)',
                    'description' => 'Perpanjangan otomatis tiap siklus tagihan tanpa risiko Grace Period.',
                ],
                [
                    'id' => 'invoice_va_qris',
                    'name' => 'Invoice Otomatis (Virtual Account & QRIS)',
                    'description' => 'Tagihan diterbitkan otomatis setiap siklus dengan pembayaran VA BCA/Mandiri/BNI & QRIS.',
                ],
            ],
            'defaults' => [
                'company_name' => 'PT Maju Karya Digital',
                'billing_email' => 'billing@majukarya.co.id',
                'domain' => 'app.majukarya.co.id',
                'plan' => 'pro',
                'cycle' => 'annual',
                'payment_method' => 'autodebit',
            ],
        ]);
    }

    public function processCheckout(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'plan' => ['required', 'in:basic,pro,enterprise'],
            'cycle' => ['required', 'in:monthly,annual'],
            'company_name' => ['required', 'string', 'max:120'],
            'billing_email' => ['required', 'email', 'max:150'],
            'domain' => ['required', 'string', 'max:150'],
            'payment_method' => ['required', 'in:autodebit,invoice_va_qris'],
        ]);

        $catalog = [
            'basic' => ['name' => 'Paket Basic', 'monthly' => 250000, 'annual' => 2500000, 'setup' => 500000],
            'pro' => ['name' => 'Paket Pro', 'monthly' => 500000, 'annual' => 5000000, 'setup' => 1000000],
            'enterprise' => ['name' => 'Paket Enterprise', 'monthly' => 1250000, 'annual' => 12500000, 'setup' => 2500000],
        ];

        $planInfo = $catalog[$validated['plan']];
        $subscriptionFee = $validated['cycle'] === 'annual' ? $planInfo['annual'] : $planInfo['monthly'];
        $setupFee = $planInfo['setup'];
        $subtotal = $subscriptionFee + $setupFee;
        $tax = (int) round($subtotal * 0.11);
        $total = $subtotal + $tax;

        $invoiceCode = 'INV-2026-' . random_int(1000, 9999);

        $request->session()->flash('checkoutOrder', [
            'invoice' => $invoiceCode,
            'company_name' => $validated['company_name'],
            'billing_email' => $validated['billing_email'],
            'domain' => $validated['domain'],
            'plan_name' => $planInfo['name'],
            'cycle_label' => $validated['cycle'] === 'annual' ? 'Tahunan' : 'Bulanan',
            'payment_method_label' => $validated['payment_method'] === 'autodebit'
                ? 'Auto-debit Xendit • Kartu/E-Wallet'
                : 'Invoice Otomatis VA/QRIS',
            'total_amount' => $total,
        ]);

        return redirect()->route('billing.status', ['invoice' => $invoiceCode]);
    }

    public function status(Request $request, string $invoice): Response
    {
        $order = $request->session()->get('checkoutOrder');

        $detail = [
            'invoice' => $order['invoice'] ?? $invoice,
            'company_name' => $order['company_name'] ?? 'PT Maju Karya Digital',
            'billing_email' => $order['billing_email'] ?? 'billing@majukarya.co.id',
            'domain' => $order['domain'] ?? 'app.majukarya.co.id',
            'plan_name' => $order['plan_name'] ?? 'Paket Pro',
            'cycle_label' => $order['cycle_label'] ?? 'Tahunan',
            'payment_method_label' => $order['payment_method_label'] ?? 'Auto-debit Xendit • Kartu/E-Wallet',
            'total_amount' => $order['total_amount'] ?? 5000000,
            'license_key' => 'LIC-MKD-2026-8841',
            'webhook_endpoint' => 'https://' . ($order['domain'] ?? 'app.majukarya.co.id') . '/api/billing/webhook',
            'created_at' => '08 Des 2026, 13:50 WIB',
        ];

        $stages = [
            [
                'step' => 1,
                'title' => '1. Verifikasi Pembayaran Webhook',
                'description' => 'Menerima callback payment.succeeded dari gateway pembayaran & validasi signature HMAC.',
                'meta' => 'Webhook Event: invoice.paid',
            ],
            [
                'step' => 2,
                'title' => '2. Provisioning Instance & Database',
                'description' => 'Menyiapkan container aplikasi terisolasi, skema database klien, dan worker antrean.',
                'meta' => 'Region: ap-southeast-1 (Jakarta)',
            ],
            [
                'step' => 3,
                'title' => '3. Konfigurasi Domain & SSL',
                'description' => 'Binding DNS domain target, verifikasi CNAME, dan penerbitan sertifikat SSL TLS 1.3.',
                'meta' => 'Target: ' . $detail['domain'],
            ],
            [
                'step' => 4,
                'title' => '4. Penerbitan License Key & Kredensial',
                'description' => 'Mengikat License Key ke domain terdaftar dan sinkronisasi status aktif via Webhook Sync.',
                'meta' => 'License: ' . $detail['license_key'],
            ],
        ];

        return Inertia::render('Billing/Status', [
            'order' => $detail,
            'stages' => $stages,
        ]);
    }
}
