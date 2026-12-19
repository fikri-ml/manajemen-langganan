<?php

namespace Modules\Administrator\Services\WebSetting;

class WebSettingService
{
    public function __construct(
        protected EmailSettingService $emailService,
        protected WhatsappSettingService $whatsappService,
        protected SiteSettingService $siteService,
        protected ColorSettingService $colorService,
        protected GoogleSettingService $googleService,
        protected GtmSettingService $gtmService,
        protected MetaPixelSettingService $metaService,
        protected TiktokPixelSettingService $tiktokService
    ) {}

    // ==========================================
    // EMAIL
    // ==========================================

    public function getEmailSettings(): array
    {
        return $this->emailService->getSettings();
    }

    public function updateEmailSettings(array $data): void
    {
        $this->emailService->updateSettings($data);
    }

    public function sendTestEmail(string $recipientEmail): array
    {
        return $this->emailService->sendTestEmail($recipientEmail);
    }

    public function applyMailConfig(): void
    {
        $this->emailService->applyMailConfig();
    }

    // ==========================================
    // WHATSAPP
    // ==========================================

    public function getWhatsappSettings(): array
    {
        return $this->whatsappService->getSettings();
    }

    public function updateWhatsappSettings(array $data): void
    {
        $this->whatsappService->updateSettings($data);
    }

    public function sendTestWhatsapp(string $recipientPhone, ?string $message = null): array
    {
        return $this->whatsappService->sendTestWhatsapp($recipientPhone, $message);
    }

    public function getWhatsappQr(?string $whatsapp = null, ?string $token = null): array
    {
        return $this->whatsappService->getWhatsappQr($whatsapp, $token);
    }

    public function getWhatsappDeviceStatus(?string $token = null): array
    {
        return $this->whatsappService->getDeviceStatus($token);
    }

    public function disconnectWhatsappDevice(?string $token = null): array
    {
        return $this->whatsappService->disconnectDevice($token);
    }

    // ==========================================
    // SITE
    // ==========================================

    public function getSiteSettings(): array
    {
        return $this->siteService->getSettings();
    }

    public function updateSiteSettings(array $data): void
    {
        $this->siteService->updateSettings($data);
    }

    // ==========================================
    // COLOR
    // ==========================================

    public function getColorSettings(): array
    {
        return $this->colorService->getSettings();
    }

    public function updateColorSettings(array $data): void
    {
        $this->colorService->updateSettings($data);
    }

    // ==========================================
    // GOOGLE OAUTH
    // ==========================================

    public function getGoogleSettings(): array
    {
        return $this->googleService->getSettings();
    }

    public function updateGoogleSettings(array $data): void
    {
        $this->googleService->updateSettings($data);
    }

    // ==========================================
    // GTM (GOOGLE TAG MANAGER)
    // ==========================================

    public function getGtmSettings(): array
    {
        return $this->gtmService->getSettings();
    }

    public function updateGtmSettings(array $data): void
    {
        $this->gtmService->updateSettings($data);
    }

    // ==========================================
    // META PIXEL
    // ==========================================

    public function getMetaPixelSettings(): array
    {
        return $this->metaService->getSettings();
    }

    public function updateMetaPixelSettings(array $data): void
    {
        $this->metaService->updateSettings($data);
    }

    // ==========================================
    // TIKTOK PIXEL
    // ==========================================

    public function getTiktokPixelSettings(): array
    {
        return $this->tiktokService->getSettings();
    }

    public function updateTiktokPixelSettings(array $data): void
    {
        $this->tiktokService->updateSettings($data);
    }

    // Direct accessors to sub-services
    public function email(): EmailSettingService
    {
        return $this->emailService;
    }

    public function whatsapp(): WhatsappSettingService
    {
        return $this->whatsappService;
    }

    public function site(): SiteSettingService
    {
        return $this->siteService;
    }

    public function color(): ColorSettingService
    {
        return $this->colorService;
    }

    public function google(): GoogleSettingService
    {
        return $this->googleService;
    }

    public function gtm(): GtmSettingService
    {
        return $this->gtmService;
    }

    public function meta(): MetaPixelSettingService
    {
        return $this->metaService;
    }

    public function tiktok(): TiktokPixelSettingService
    {
        return $this->tiktokService;
    }
}
