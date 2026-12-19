<?php

namespace Modules\Administrator\Requests\Payment\Bank;

use Illuminate\Foundation\Http\FormRequest;

class BankUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $bankId = $this->route('bank') ? $this->route('bank')->id : null;

        return [
            'name' => 'required|string|max:255',
            'id' => 'required|string|max:100|unique:payment_banks,id,' . $bankId,
            'logo' => 'nullable',
            'is_active' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'id.required' => 'Kode Bank / ID wajib diisi.',
            'id.unique' => 'Kode Bank ":input" sudah terdaftar di database. Gunakan Kode Bank lain.',
            'name.required' => 'Nama Bank wajib diisi.',
        ];
    }
}
