<?php

namespace Modules\Administrator\Requests\Payment\Provider;

use Illuminate\Foundation\Http\FormRequest;

class PaymentProviderUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'is_active' => 'nullable|boolean',
            'config' => 'nullable|array',
        ];
    }
}
