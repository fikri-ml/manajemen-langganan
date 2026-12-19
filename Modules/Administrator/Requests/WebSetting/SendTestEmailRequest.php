<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class SendTestEmailRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'recipient_email' => 'required|email|max:255',
        ];
    }

    public function attributes(): array
    {
        return [
            'recipient_email' => 'Alamat Email Penerima Uji Coba',
        ];
    }
}
