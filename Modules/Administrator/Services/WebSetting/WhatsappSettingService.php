<?php

namespace Modules\Administrator\Services\WebSetting;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Modules\Administrator\Repositories\WebSetting\WhatsappSettingRepository;

class WhatsappSettingService
{
    public function __construct(
        protected WhatsappSettingRepository $repository
    ) {}

    /**
     * Get WhatsApp settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update WhatsApp settings.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }

    /**
     * Get the centralized base API URL for WhatsApp gateway.
     */
    public function getBaseApiUrl(): string
    {
        $settings = $this->getSettings();
        $url = $settings['wa_api_url'] ?? config('services.whatsapp.api_url', env('WA_API_URL', 'https://api.fonnte.com'));

        $trimmed = rtrim($url, '/');
        // Strip trailing /send if legacy configuration is present
        return preg_replace('/\/send$/i', '', $trimmed);
    }

    /**
     * Build endpoint URL from centralized base API URL.
     */
    public function buildApiUrl(string $path): string
    {
        $base = $this->getBaseApiUrl();
        $cleanPath = '/' . ltrim($path, '/');

        return $base . $cleanPath;
    }

    /**
     * Send test WhatsApp message.
     */
    public function sendTestWhatsapp(string $recipientPhone, ?string $message = null): array
    {
        $settings = $this->getSettings();
        $token = $settings['wa_api_token'] ?? '';
        $provider = $settings['wa_provider'] ?? 'fonnte';
        $appName = config('app.name', 'OpenDonasi');
        $sendUrl = $this->buildApiUrl('/send');

        $cleanPhone = preg_replace('/[^0-9]/', '', $recipientPhone);
        if (str_starts_with($cleanPhone, '0')) {
            $cleanPhone = '62' . substr($cleanPhone, 1);
        }

        $text = $message ?: "Halo! Ini adalah pesan uji coba dari sistem *{$appName}*.\n\nKonfigurasi WhatsApp Sender berhasil terhubung dan siap digunakan.";

        if (empty($token)) {
            return [
                'status' => 'error',
                'message' => 'API Token WhatsApp belum dikonfigurasi.',
            ];
        }

        try {
            Log::info("Mengirim WhatsApp uji coba via {$provider} ke {$cleanPhone} ({$sendUrl})");

            $response = match ($provider) {
                'fonnte' => Http::timeout(10)->withHeaders(['Authorization' => $token])->post($sendUrl, [
                    'target' => $cleanPhone,
                    'message' => $text,
                ]),
                'wablas' => Http::timeout(10)->withHeaders(['Authorization' => $token])->post($sendUrl, [
                    'phone' => $cleanPhone,
                    'message' => $text,
                ]),
                'starsender' => Http::timeout(10)->withHeaders(['apikey' => $token])->post($sendUrl, [
                    'tujuan' => $cleanPhone,
                    'pesan' => $text,
                ]),
                default => Http::timeout(10)->withHeaders(['Authorization' => 'Bearer ' . $token])->post($sendUrl, [
                    'phone' => $cleanPhone,
                    'target' => $cleanPhone,
                    'message' => $text,
                ]),
            };

            $responseData = $response->json();

            // Check if gateway returned an error in the response body (e.g. disconnected device) even with HTTP 200
            if (is_array($responseData) && isset($responseData['status']) && $responseData['status'] === false) {
                $rawReason = $responseData['reason'] ?? $responseData['message'] ?? 'Pengiriman gagal dari gateway.';
                $reasonLower = strtolower($rawReason);

                if (str_contains($reasonLower, 'disconnected device') || str_contains($reasonLower, 'device disconnected')) {
                    $rawReason = 'Perangkat WhatsApp belum terhubung (Disconnected). Silakan hubungkan perangkat terlebih dahulu melalui Scan QR atau dashboard Fonnte.';
                }

                return [
                    'status' => 'error',
                    'message' => $rawReason,
                    'provider' => $provider,
                    'response' => $responseData,
                ];
            }

            if ($response->successful()) {
                return [
                    'status' => 'success',
                    'message' => "Pesan WhatsApp uji coba berhasil dikirim ke {$cleanPhone}.",
                    'recipient' => $cleanPhone,
                    'provider' => $provider,
                    'response' => $responseData ?? $response->body(),
                ];
            }

            $errorMessage = (is_array($responseData) ? ($responseData['message'] ?? $responseData['reason'] ?? null) : null) ?? $response->body() ?? 'Pengiriman gagal';
            return [
                'status' => 'error',
                'message' => "Provider ({$provider}) merespon dengan error: {$errorMessage}",
                'status_code' => $response->status(),
            ];
        } catch (\Throwable $e) {
            Log::error('Uji coba kirim WhatsApp gagal: ' . $e->getMessage());
            return [
                'status' => 'error',
                'message' => 'Gagal menghubungi server WhatsApp: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Get QR Code from WhatsApp Gateway (Fonnte) to connect device.
     */
    public function getWhatsappQr(?string $whatsapp = null, ?string $token = null): array
    {
        $settings = $this->getSettings();
        $token = ! empty($token) ? $token : ($settings['wa_api_token'] ?? '');
        $whatsappNumber = ! empty($whatsapp) ? $whatsapp : ($settings['wa_sender_number'] ?? '');

        if (empty($token)) {
            return [
                'status' => 'error',
                'message' => 'API Token WhatsApp belum diisi atau disimpan.',
            ];
        }

        $cleanPhone = preg_replace('/[^0-9]/', '', $whatsappNumber);
        if (! empty($cleanPhone) && str_starts_with($cleanPhone, '0')) {
            $cleanPhone = '62' . substr($cleanPhone, 1);
        }

        // 1. Verify actual device status from /device first to avoid false positives
        $currentDeviceStatus = $this->getDeviceStatus($token);
        if (! empty($currentDeviceStatus['connected']) && $currentDeviceStatus['connected'] === true) {
            return [
                'status' => 'connected',
                'connected' => true,
                'device' => $currentDeviceStatus['device'] ?? $cleanPhone,
                'name' => $currentDeviceStatus['name'] ?? null,
                'package' => $currentDeviceStatus['package'] ?? null,
                'message' => 'Perangkat WhatsApp sudah terhubung (Connected).',
                'raw' => $currentDeviceStatus,
            ];
        }

        // 2. Request QR Code from Fonnte API /qr
        try {
            Log::info("Requesting WhatsApp QR Code from Fonnte for phone: {$cleanPhone}");

            $params = [
                'type' => 'qr',
            ];
            if (! empty($cleanPhone)) {
                $params['whatsapp'] = $cleanPhone;
            }

            $qrUrl = $this->buildApiUrl('/qr');

            $response = Http::timeout(20)
                ->withHeaders([
                    'Authorization' => $token,
                ])
                ->asForm()
                ->post($qrUrl, $params);

            $data = $response->json();

            if (! is_array($data)) {
                $rawBody = $response->body();
                return [
                    'status' => 'error',
                    'message' => 'Respon gateway tidak valid: ' . substr($rawBody, 0, 150),
                ];
            }

            // Check if QR code base64 is returned
            if (! empty($data['url'])) {
                $rawQr = $data['url'];
                $qrImage = str_starts_with($rawQr, 'data:image')
                    ? $rawQr
                    : 'data:image/png;base64,' . $rawQr;

                return [
                    'status' => 'success',
                    'qr_image' => $qrImage,
                    'message' => 'QR Code berhasil dimuat. Silakan scan dengan aplikasi WhatsApp Anda.',
                    'raw' => $data,
                ];
            }

            // Check if pairing code is returned
            if (! empty($data['code'])) {
                return [
                    'status' => 'code',
                    'code' => $data['code'],
                    'message' => 'Kode penautan WhatsApp: ' . $data['code'],
                    'raw' => $data,
                ];
            }

            // Analyze reasons returned by Fonnte
            $rawReason = $data['reason'] ?? $data['message'] ?? $data['detail'] ?? '';
            $reason = strtolower($rawReason);

            // Handle "free device already connected"
            // In Fonnte, only 1 Free package device can be connected at a time across the entire account.
            // If another free device is connected, Fonnte refuses QR generation for this device.
            if (str_contains($reason, 'free device already connected') || str_contains($reason, 'free device')) {
                return [
                    'status' => 'error',
                    'error_type' => 'free_device_limit',
                    'message' => 'Perangkat paket Free lain pada akun Fonnte Anda sedang terhubung. Fonnte hanya mengizinkan 1 perangkat paket Free aktif secara bersamaan. Silakan buka dashboard Fonnte (menu Device), lalu putuskan (disconnect) perangkat Free lainnya terlebih dahulu agar perangkat ini dapat dimuat QR-nya.',
                    'raw' => $data,
                ];
            }

            // Handle "device already connected" (verify with /device to be certain)
            if ($reason === 'device already connected' || str_contains($reason, 'already connected')) {
                $recheck = $this->getDeviceStatus($token);
                if (! empty($recheck['connected']) && $recheck['connected'] === true) {
                    return [
                        'status' => 'connected',
                        'connected' => true,
                        'device' => $recheck['device'] ?? $cleanPhone,
                        'message' => 'Perangkat WhatsApp sudah terhubung (Connected).',
                        'raw' => $data,
                    ];
                }

                return [
                    'status' => 'error',
                    'error_type' => 'session_conflict',
                    'message' => 'Gateway Fonnte mencatat sesi perangkat masih menggantung. Silakan klik tombol "Putuskan Sambungan" lalu coba scan ulang, atau lakukan Disconnect/Reset pada dashboard Fonnte.',
                    'raw' => $data,
                ];
            }

            if (str_contains($reason, 'token invalid') || str_contains($reason, 'unauthorized')) {
                return [
                    'status' => 'error',
                    'error_type' => 'invalid_token',
                    'message' => 'API Token WhatsApp tidak valid. Silakan periksa kembali Token Device di menu Edit Settings.',
                    'raw' => $data,
                ];
            }

            return [
                'status' => 'error',
                'message' => $rawReason ?: 'Gagal memuat QR Code dari Fonnte.',
                'raw' => $data,
            ];
        } catch (\Throwable $e) {
            Log::error('Gagal mengambil WhatsApp QR dari Fonnte: ' . $e->getMessage());
            return [
                'status' => 'error',
                'message' => 'Gagal menghubungi server WhatsApp: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Check device connection status from Fonnte.
     */
    public function getDeviceStatus(?string $token = null): array
    {
        $settings = $this->getSettings();
        $token = ! empty($token) ? $token : ($settings['wa_api_token'] ?? '');

        if (empty($token)) {
            return [
                'status' => 'error',
                'message' => 'API Token WhatsApp belum diisi atau disimpan.',
            ];
        }

        try {
            $deviceUrl = $this->buildApiUrl('/device');

            $response = Http::timeout(10)
                ->withHeaders([
                    'Authorization' => $token,
                ])
                ->post($deviceUrl);

            $data = $response->json();

            if (! is_array($data)) {
                return [
                    'status' => 'error',
                    'message' => 'Respon gateway tidak valid.',
                ];
            }

            if (isset($data['status']) && $data['status'] === false) {
                return [
                    'status' => 'error',
                    'message' => $data['reason'] ?? $data['message'] ?? 'Gagal memeriksa status perangkat.',
                    'raw' => $data,
                ];
            }

            $deviceStatus = strtolower($data['device_status'] ?? '');
            $isConnected = $deviceStatus === 'connect';

            return [
                'status' => 'success',
                'connected' => $isConnected,
                'device_status' => $deviceStatus ?: ($isConnected ? 'connect' : 'disconnect'),
                'device' => $data['device'] ?? null,
                'name' => $data['name'] ?? null,
                'package' => $data['package'] ?? null,
                'quota' => $data['quota'] ?? null,
                'expired' => $data['expired'] ?? null,
                'messages' => $data['messages'] ?? null,
                'raw' => $data,
            ];
        } catch (\Throwable $e) {
            Log::error('Gagal memeriksa status device WhatsApp: ' . $e->getMessage());
            return [
                'status' => 'error',
                'message' => 'Gagal menghubungi server WhatsApp: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Disconnect WhatsApp device from Fonnte.
     */
    public function disconnectDevice(?string $token = null): array
    {
        $settings = $this->getSettings();
        $token = ! empty($token) ? $token : ($settings['wa_api_token'] ?? '');

        if (empty($token)) {
            return [
                'status' => 'error',
                'message' => 'API Token WhatsApp belum diisi atau disimpan.',
            ];
        }

        try {
            $disconnectUrl = $this->buildApiUrl('/disconnect');

            $response = Http::timeout(10)
                ->withHeaders([
                    'Authorization' => $token,
                ])
                ->post($disconnectUrl);

            $data = $response->json();

            if (! is_array($data) || (isset($data['status']) && $data['status'] === false)) {
                return [
                    'status' => 'error',
                    'message' => $data['reason'] ?? $data['message'] ?? $data['detail'] ?? 'Gagal memutuskan perangkat WhatsApp.',
                    'raw' => $data,
                ];
            }

            return [
                'status' => 'success',
                'message' => $data['detail'] ?? 'Perangkat WhatsApp berhasil diputuskan.',
                'raw' => $data,
            ];
        } catch (\Throwable $e) {
            Log::error('Gagal memutuskan device WhatsApp: ' . $e->getMessage());
            return [
                'status' => 'error',
                'message' => 'Gagal memutuskan sambungan WhatsApp: ' . $e->getMessage(),
            ];
        }
    }
}
