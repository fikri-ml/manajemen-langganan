<?php

namespace Modules\Administrator\Requests\SubscriptionProduct;

use App\Models\SubscriptionProduct;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubscriptionProductUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        if (is_string($this->sku)) {
            $merge['sku'] = strtoupper(trim($this->sku));
        }

        if (is_string($this->features)) {
            $decoded = json_decode($this->features, true);
            $merge['features'] = is_array($decoded) ? $decoded : [];
        }

        if ($this->has('is_active')) {
            $parsed = filter_var($this->is_active, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($parsed !== null) {
                $merge['is_active'] = $parsed;
            }
        }

        if ($this->has('quota_limit') && $this->quota_limit === '') {
            $merge['quota_limit'] = null;
        }

        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $productId = $this->route('product')?->id;

        return [
            'sku' => ['required', 'string', 'max:100', Rule::unique('subscription_products', 'sku')->ignore($productId)],
            'name' => 'required|string|max:255',
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('subscription_products', 'slug')->ignore($productId)],
            'category' => ['required', 'string', Rule::in(SubscriptionProduct::CATEGORIES)],
            'short_description' => 'nullable|string',
            'description' => 'nullable|string',
            'features' => 'nullable|array',
            'features.*' => 'nullable|string|max:255',
            'thumbnail' => $this->hasFile('thumbnail')
                ? 'nullable|image|mimes:jpeg,png,jpg,webp,gif|max:2048'
                : 'nullable',
            'price_1_month' => 'required|numeric|min:0',
            'price_3_months' => 'required|numeric|min:0',
            'price_6_months' => 'required|numeric|min:0',
            'price_12_months' => 'required|numeric|min:0',
            'setup_fee' => 'nullable|numeric|min:0',
            'quota_limit' => 'nullable|integer|min:1',
            'is_active' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'sku.required' => 'SKU produk wajib diisi.',
            'sku.unique' => 'SKU produk sudah digunakan.',
            'name.required' => 'Nama produk wajib diisi.',
            'slug.unique' => 'Slug produk sudah digunakan.',
            'category.required' => 'Kategori produk wajib dipilih.',
            'category.in' => 'Kategori produk tidak valid.',
            'thumbnail.image' => 'Thumbnail harus berupa file gambar.',
            'thumbnail.max' => 'Ukuran thumbnail maksimal 2 MB.',
            'price_1_month.required' => 'Harga 1 bulan wajib diisi.',
            'price_3_months.required' => 'Harga 3 bulan wajib diisi.',
            'price_6_months.required' => 'Harga 6 bulan wajib diisi.',
            'price_12_months.required' => 'Harga 12 bulan wajib diisi.',
        ];
    }
}
