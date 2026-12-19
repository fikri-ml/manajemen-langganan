<?php

namespace Modules\Administrator\Requests\Payment\Category;

use Illuminate\Foundation\Http\FormRequest;

class CategoryStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id' => 'required|string|max:100|unique:payment_categories,id',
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
