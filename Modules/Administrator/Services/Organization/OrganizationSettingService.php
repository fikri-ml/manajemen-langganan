<?php

namespace Modules\Administrator\Services\Organization;

class OrganizationSettingService
{
    public function __construct(
        protected ProfileSettingService $profileService,
        protected LegalSettingService $legalService,
        protected ContactSettingService $contactService,
        protected OfficialsSettingService $officialsService,
        protected PolicySettingService $policyService
    ) {}

    // ==========================================
    // PROFILE
    // ==========================================

    public function getProfileSettings(): array
    {
        return $this->profileService->getSettings();
    }

    public function updateProfileSettings(array $data): void
    {
        $this->profileService->updateSettings($data);
    }

    // ==========================================
    // LEGAL
    // ==========================================

    public function getLegalSettings(): array
    {
        return $this->legalService->getSettings();
    }

    public function updateLegalSettings(array $data): void
    {
        $this->legalService->updateSettings($data);
    }

    // ==========================================
    // CONTACT
    // ==========================================

    public function getContactSettings(): array
    {
        return $this->contactService->getSettings();
    }

    public function updateContactSettings(array $data): void
    {
        $this->contactService->updateSettings($data);
    }

    // ==========================================
    // OFFICIALS
    // ==========================================

    public function getOfficialsSettings(): array
    {
        return $this->officialsService->getSettings();
    }

    public function updateOfficialsSettings(array $data): void
    {
        $this->officialsService->updateSettings($data);
    }

    public function saveOfficialMember(array $data): array
    {
        return $this->officialsService->saveMember($data);
    }

    public function deleteOfficialMember(string $id): void
    {
        $this->officialsService->deleteMember($id);
    }

    // ==========================================
    // POLICIES & TERMS
    // ==========================================

    public function getPolicySettings(): array
    {
        return $this->policyService->getSettings();
    }

    public function updatePolicySettings(array $data): void
    {
        $this->policyService->updateSettings($data);
    }

    // ==========================================
    // AGGREGATE HELPERS (FOR INERTIA PAGE PROPS & GENERAL UPDATES)
    // ==========================================

    /**
     * Get aggregated settings for the entire organization settings page.
     */
    public function getSettings(): array
    {
        return array_merge(
            $this->getProfileSettings(),
            $this->getLegalSettings(),
            $this->getContactSettings(),
            $this->getOfficialsSettings(),
            $this->getPolicySettings()
        );
    }

    /**
     * Update settings across any relevant domain.
     */
    public function updateSettings(array $data): void
    {
        $this->updateProfileSettings($data);
        $this->updateLegalSettings($data);
        $this->updateContactSettings($data);
        $this->updateOfficialsSettings($data);
        $this->updatePolicySettings($data);
    }
}
