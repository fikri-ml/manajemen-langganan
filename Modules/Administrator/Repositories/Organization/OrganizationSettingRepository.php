<?php

namespace Modules\Administrator\Repositories\Organization;

class OrganizationSettingRepository
{
    public function __construct(
        protected ProfileSettingRepository $profileRepo = new ProfileSettingRepository(),
        protected LegalSettingRepository $legalRepo = new LegalSettingRepository(),
        protected ContactSettingRepository $contactRepo = new ContactSettingRepository(),
        protected OfficialsSettingRepository $officialsRepo = new OfficialsSettingRepository()
    ) {}

    /**
     * Get all organization settings merged across all tabs.
     */
    public function getSettings(): array
    {
        return array_merge(
            $this->profileRepo->getSettings(),
            $this->legalRepo->getSettings(),
            $this->contactRepo->getSettings(),
            $this->officialsRepo->getSettings()
        );
    }

    /**
     * Update organization settings across relevant repositories.
     */
    public function updateSettings(array $data): void
    {
        $this->profileRepo->updateSettings($data);
        $this->legalRepo->updateSettings($data);
        $this->contactRepo->updateSettings($data);
        $this->officialsRepo->updateSettings($data);
    }
}
