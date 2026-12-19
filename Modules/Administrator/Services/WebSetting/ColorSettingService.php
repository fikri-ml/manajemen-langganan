<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\ColorSettingRepository;

class ColorSettingService
{
    public function __construct(
        protected ColorSettingRepository $repository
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
