<?php

namespace Modules\Administrator\Services\Payment;

use App\Models\PaymentBank;
use App\Traits\HasWebpUploads;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\Payment\BankRepository;

class BankService
{
    use HasWebpUploads;

    public function __construct(
        protected BankRepository $repository
    ) {}

    /**
     * Get all Master Banks.
     */
    public function getAllBanks(): Collection
    {
        return $this->repository->getAllBanks();
    }

    /**
     * Store Master Bank.
     */
    public function storeBank(array $data): PaymentBank
    {
        if (empty($data['id'])) {
            $data['id'] = strtoupper(Str::slug($data['name'], '_'));
        } else {
            $data['id'] = strtoupper($data['id']);
        }

        if (isset($data['logo']) && $data['logo'] instanceof UploadedFile) {
            $data['logo'] = $this->uploadWebp(
                file: $data['logo'],
                directory: 'uploads/banks',
                quality: 90,
                maxWidth: 400
            );
        }

        $data['is_active'] = isset($data['is_active']) ? (bool) $data['is_active'] : true;

        return $this->repository->createBank($data);
    }

    /**
     * Update Master Bank.
     */
    public function updateBank(PaymentBank $bank, array $data): bool
    {
        if (isset($data['id'])) {
            $data['id'] = strtoupper($data['id']);
        }

        if (isset($data['logo']) && $data['logo'] instanceof UploadedFile) {
            if ($bank->logo && ! str_starts_with($bank->logo, '/images/')) {
                $this->deleteWebp($bank->logo);
            }

            $data['logo'] = $this->uploadWebp(
                file: $data['logo'],
                directory: 'uploads/banks',
                quality: 90,
                maxWidth: 400
            );
        } else {
            unset($data['logo']);
        }

        if (isset($data['is_active'])) {
            $data['is_active'] = (bool) $data['is_active'];
        }

        return $this->repository->updateBank($bank, $data);
    }

    /**
     * Delete Master Bank.
     */
    public function deleteBank(PaymentBank $bank): bool
    {
        if ($bank->logo && ! str_starts_with($bank->logo, '/images/')) {
            $this->deleteWebp($bank->logo);
        }

        return $this->repository->deleteBank($bank);
    }
}
