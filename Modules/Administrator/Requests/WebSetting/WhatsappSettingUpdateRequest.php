<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class WhatsappSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'wa_active' => 'required|boolean',
            'wa_sender_number' => 'nullable|string|max:30',
            'wa_api_token' => 'nullable|string|max:500',
        ];
    }

    public function attributes(): array
    {
        return [
            'wa_active' => 'Status WhatsApp',
            'wa_sender_number' => 'Nomor WhatsApp Pengirim',
            'wa_api_token' => 'API Key / Token WhatsApp',
        ];
    }
}
