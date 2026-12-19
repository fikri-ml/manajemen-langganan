<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\GoogleSettingRepository;

class GoogleSettingService
{
    public function __construct(
        protected GoogleSettingRepository $repository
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
