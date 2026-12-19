<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class PolicySettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'org_terms_conditions' => ['nullable', 'string'],
            'org_privacy_policy' => ['nullable', 'string'],
            'org_disclaimer' => ['nullable', 'string'],
            'org_terms_updated_at' => ['nullable', 'string', 'max:50'],
        ];
    }

    public function attributes(): array
    {
        return [
            'org_terms_conditions' => 'Syarat & Ketentuan Layanan',
            'org_privacy_policy' => 'Kebijakan Privasi',
            'org_disclaimer' => 'Sanggahan (Disclaimer)',
            'org_terms_updated_at' => 'Tanggal Pembaruan Kebijakan',
        ];
    }
}
