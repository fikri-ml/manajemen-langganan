<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\TiktokPixelSettingRepository;

class TiktokPixelSettingService
{
    public function __construct(
        protected TiktokPixelSettingRepository $repository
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
