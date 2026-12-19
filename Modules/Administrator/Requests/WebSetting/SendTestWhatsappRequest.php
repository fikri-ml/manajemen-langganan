<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class SendTestWhatsappRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'recipient_phone' => 'required|string|min:8|max:20',
            'message' => 'nullable|string|max:500',
        ];
    }

    public function attributes(): array
    {
        return [
            'recipient_phone' => 'Nomor WhatsApp Penerima',
            'message' => 'Pesan WhatsApp',
        ];
    }
}
