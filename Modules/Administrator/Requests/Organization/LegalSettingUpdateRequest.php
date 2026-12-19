<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class LegalSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'org_deed_number' => ['nullable', 'string', 'max:150'],
            'org_deed_date' => ['nullable', 'string', 'max:50'],
            'org_kemenkumham_number' => ['nullable', 'string', 'max:150'],
            'org_pub_license_number' => ['nullable', 'string', 'max:150'],
            'org_npwp' => ['nullable', 'string', 'max:50'],
            'org_nib' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function attributes(): array
    {
        return [
            'org_deed_number' => 'Nomor Akta Notaris',
            'org_deed_date' => 'Tanggal Akta Pendirian',
            'org_kemenkumham_number' => 'Nomor SK Kemenkumham',
            'org_pub_license_number' => 'Nomor Izin PUB Kemensos',
            'org_npwp' => 'NPWP Yayasan',
            'org_nib' => 'Nomor Induk Berusaha (NIB)',
        ];
    }
}
