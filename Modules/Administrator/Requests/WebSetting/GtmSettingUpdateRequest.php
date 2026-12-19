<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class GtmSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'gtm_active' => ['required', 'boolean'],
            'gtm_id' => ['nullable', 'string', 'max:50'],
        ];
    }

    public function attributes(): array
    {
        return [
            'gtm_active' => 'Status GTM',
            'gtm_id' => 'GTM Container ID',
        ];
    }
}
