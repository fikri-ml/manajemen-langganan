<?php

namespace Modules\Administrator\Repositories\WebSetting;

class WebSettingRepository
{
    public function __construct(
        protected EmailSettingRepository $emailRepository,
        protected WhatsappSettingRepository $whatsappRepository,
        protected SiteSettingRepository $siteRepository
    ) {}

    public function getEmailSettings(): array
    {
        return $this->emailRepository->getSettings();
    }

    public function updateEmailSettings(array $data): void
    {
        $this->emailRepository->updateSettings($data);
    }

    public function getWhatsappSettings(): array
    {
        return $this->whatsappRepository->getSettings();
    }

    public function updateWhatsappSettings(array $data): void
    {
        $this->whatsappRepository->updateSettings($data);
    }

    public function getSiteSettings(): array
    {
        return $this->siteRepository->getSettings();
    }

    public function updateSiteSettings(array $data): void
    {
        $this->siteRepository->updateSettings($data);
    }
}
