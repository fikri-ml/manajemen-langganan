<?php

namespace Modules\Administrator\Requests\Payment\Method;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PaymentMethodUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $methodId = $this->route('method') ? $this->route('method')->id : null;

        return [
            'payment_category_id' => 'required|exists:payment_categories,id',
            'payment_provider_id' => 'required|exists:payment_providers,id',
            'payment_bank_id' => 'nullable|exists:payment_banks,id',
            'name' => 'required|string|max:255',
            'account_number' => 'nullable|string|max:255',
            'account_holder' => 'nullable|string|max:255',
            'code' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('payment_methods', 'code')->whereNull('deleted_at')->ignore($methodId),
            ],
            'instructions' => 'nullable',
            'fee_flat' => 'nullable|numeric|min:0',
            'fee_percent' => 'nullable|numeric|min:0|max:100',
            'fee_bearer' => 'nullable|string|in:DONOR,ORGANIZATION',
            'min_amount' => 'nullable|numeric|min:0',
            'max_amount' => 'nullable|numeric|min:0',
            'sort_order' => 'nullable|integer',
            'is_active' => 'nullable|boolean',
        ];
    }
}
