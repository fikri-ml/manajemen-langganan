<?php

namespace Modules\Administrator\Services\SubscriptionProduct;

use App\Models\SubscriptionProduct;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Modules\Administrator\Repositories\SubscriptionProduct\SubscriptionProductRepository;

class SubscriptionProductService
{
    public function __construct(
        protected SubscriptionProductRepository $repository
    ) {}

    /**
     * Get paginated subscription products.
     */
    public function list(array $filters = []): LengthAwarePaginator
    {
        return $this->repository->getPaginated($filters);
    }

    /**
     * Get catalog statistics.
     */
    public function getStats(): array
    {
        return $this->repository->getStats();
    }

    /**
     * Store new subscription product.
     */
    public function store(array $data): SubscriptionProduct
    {
        $data['sku'] = strtoupper(trim((string) ($data['sku'] ?? '')));

        if (empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        $data['features'] = $this->normalizeFeatures($data['features'] ?? []);

        if (isset($data['thumbnail']) && $data['thumbnail'] instanceof UploadedFile) {
            $uploader = new SubscriptionProduct();
            $data['thumbnail'] = $uploader->uploadWebp(
                file: $data['thumbnail'],
                directory: 'uploads/subscription-products',
                quality: 85,
                maxWidth: 1200
            );
        } else {
            unset($data['thumbnail']);
        }

        $data['price_1_month'] = $data['price_1_month'] ?? 0;
        $data['price_3_months'] = $data['price_3_months'] ?? 0;
        $data['price_6_months'] = $data['price_6_months'] ?? 0;
        $data['price_12_months'] = $data['price_12_months'] ?? 0;
        $data['setup_fee'] = $data['setup_fee'] ?? 0;
        $data['quota_limit'] = isset($data['quota_limit']) && $data['quota_limit'] !== ''
            ? (int) $data['quota_limit']
            : null;
        $data['is_active'] = isset($data['is_active']) ? (bool) $data['is_active'] : true;

        return $this->repository->create($data);
    }

    /**
     * Update existing subscription product.
     */
    public function update(SubscriptionProduct $product, array $data): bool
    {
        if (isset($data['sku'])) {
            $data['sku'] = strtoupper(trim((string) $data['sku']));
        }

        if (empty($data['slug']) && ! empty($data['name'])) {
            $data['slug'] = Str::slug($data['name']);
        }

        if (array_key_exists('features', $data)) {
            $data['features'] = $this->normalizeFeatures($data['features'] ?? []);
        }

        if (isset($data['thumbnail']) && $data['thumbnail'] instanceof UploadedFile) {
            if ($product->thumbnail) {
                $product->deleteWebp($product->thumbnail);
            }

            $data['thumbnail'] = $product->uploadWebp(
                file: $data['thumbnail'],
                directory: 'uploads/subscription-products',
                quality: 85,
                maxWidth: 1200
            );
        } elseif (
            array_key_exists('thumbnail', $data)
            && (is_null($data['thumbnail']) || $data['thumbnail'] === '' || $data['thumbnail'] === 'null')
        ) {
            if ($product->thumbnail) {
                $product->deleteWebp($product->thumbnail);
            }
            $data['thumbnail'] = null;
        } else {
            unset($data['thumbnail']);
        }

        if (array_key_exists('quota_limit', $data)) {
            $data['quota_limit'] = ($data['quota_limit'] !== null && $data['quota_limit'] !== '')
                ? (int) $data['quota_limit']
                : null;
        }

        if (isset($data['is_active'])) {
            $data['is_active'] = (bool) $data['is_active'];
        }

        return $this->repository->update($product, $data);
    }

    /**
     * Toggle active status of a subscription product.
     */
    public function toggleStatus(SubscriptionProduct $product): SubscriptionProduct
    {
        $this->repository->update($product, [
            'is_active' => ! $product->is_active,
        ]);

        return $product->refresh();
    }

    /**
     * Delete subscription product and its thumbnail.
     */
    public function delete(SubscriptionProduct $product): bool
    {
        if ($product->thumbnail) {
            $product->deleteWebp($product->thumbnail);
        }

        return (bool) $this->repository->delete($product);
    }

    /**
     * Normalize feature list into a clean indexed array of non-empty strings.
     */
    protected function normalizeFeatures(mixed $features): array
    {
        if (! is_array($features)) {
            return [];
        }

        return array_values(array_filter(array_map(
            fn ($item) => is_string($item) ? trim($item) : '',
            $features
        ), fn ($item) => $item !== ''));
    }
}
