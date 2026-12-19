<?php

namespace Modules\Administrator\Services\WebSetting;

use Modules\Administrator\Repositories\WebSetting\MetaPixelSettingRepository;

class MetaPixelSettingService
{
    public function __construct(
        protected MetaPixelSettingRepository $repository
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
