<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class EmailSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'mail_active' => 'required|boolean',
            'mail_mailer' => 'required|string|in:smtp,sendmail,log',
            'mail_host' => 'nullable|string|max:255',
            'mail_port' => 'nullable|integer|between:1,65535',
            'mail_username' => 'nullable|string|max:255',
            'mail_password' => 'nullable|string|max:255',
            'mail_encryption' => 'nullable|string|in:tls,ssl,none',
            'mail_from_address' => 'required|email|max:255',
            'mail_from_name' => 'required|string|max:255',
        ];
    }

    public function attributes(): array
    {
        return [
            'mail_active' => 'Status Konfigurasi Database',
            'mail_mailer' => 'Mail Driver',
            'mail_host' => 'SMTP Host',
            'mail_port' => 'SMTP Port',
            'mail_username' => 'SMTP Username',
            'mail_password' => 'SMTP Password',
            'mail_encryption' => 'Tipe Enkripsi',
            'mail_from_address' => 'Email Pengirim (From Address)',
            'mail_from_name' => 'Nama Pengirim (From Name)',
        ];
    }
}
