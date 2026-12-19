<?php

namespace Modules\Administrator\Requests\Payment\Category;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategoryUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $category = $this->route('category');
        $categoryId = is_object($category) ? $category->id : $category;

        return [
            'id' => [
                'required',
                'string',
                'max:100',
                Rule::unique('payment_categories', 'id')->ignore($categoryId),
            ],
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'id.required' => 'Kode Kategori / ID wajib diisi.',
            'id.unique' => 'Kode Kategori ":input" sudah terdaftar di database. Gunakan kode lain.',
            'name.required' => 'Nama Kategori wajib diisi.',
        ];
    }
}
