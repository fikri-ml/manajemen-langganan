<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\GtmSettingRepository;

class GtmSettingService
{
    public function __construct(
        protected GtmSettingRepository $repository
    ) {}

    public function getSettings(): array
    {
        return $this->repository->getSettings();
    }

    public function updateSettings(array $data): void
    {
        $this->repository->updateSettings($data);
    }
}
