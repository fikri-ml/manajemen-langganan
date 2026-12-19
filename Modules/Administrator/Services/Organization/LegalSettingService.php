<?php

namespace Modules\Administrator\Services\Organization;

use Modules\Administrator\Repositories\Organization\LegalSettingRepository;

class LegalSettingService
{
    public function __construct(
        protected LegalSettingRepository $repository
    ) {}

    /**
     * Get legal & licensing settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update legal & licensing settings.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }
}
