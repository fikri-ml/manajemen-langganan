<?php

namespace Modules\Administrator\Services\Organization;

use Modules\Administrator\Repositories\Organization\PolicySettingRepository;

class PolicySettingService
{
    public function __construct(
        protected PolicySettingRepository $repository
    ) {}

    /**
     * Get policy, terms & disclaimer settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update policy, terms & disclaimer settings.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }
}
