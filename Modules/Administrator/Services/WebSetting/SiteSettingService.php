<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\SiteSettingRepository;

class SiteSettingService
{
    public function __construct(
        protected SiteSettingRepository $repository
    ) {}

    /**
     * Get Site settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update Site settings.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }
}
