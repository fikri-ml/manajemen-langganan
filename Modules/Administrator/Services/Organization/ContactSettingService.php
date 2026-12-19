<?php

namespace Modules\Administrator\Services\Organization;

use Modules\Administrator\Repositories\Organization\ContactSettingRepository;

class ContactSettingService
{
    public function __construct(
        protected ContactSettingRepository $repository
    ) {}

    /**
     * Get contact & location settings.
     */
    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    /**
     * Update contact & location settings.
     */
    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }
}
