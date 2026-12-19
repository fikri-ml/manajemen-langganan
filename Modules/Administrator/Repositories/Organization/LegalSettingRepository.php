<?php

namespace Modules\Administrator\Repositories\Organization;

use App\Models\Setting;

class LegalSettingRepository
{
    protected const GROUP = 'organization';

    /**
     * Legal & licensing setting definitions.
     */
    protected array $settingDefinitions = [
        'org_deed_number' => [
            'type' => 'string',
            'default' => 'AHU-0012345.AH.01.01.Tahun 2024',
            'label' => 'Nomor Akta Notaris',
            'description' => 'Nomor akta notaris pendirian perusahaan',
        ],
        'org_deed_date' => [
            'type' => 'string',
            'default' => '2024-01-15',
            'label' => 'Tanggal Akta Pendirian',
            'description' => 'Tanggal penetapan akta notaris',
        ],
        'org_kemenkumham_number' => [
            'type' => 'string',
            'default' => 'AHU-0012345.AH.01.01.Tahun 2024',
            'label' => 'Nomor SK Kemenkumham',
            'description' => 'Nomor Surat Keputusan pengesahan Kemenkumham RI',
        ],
        'org_pub_license_number' => [
            'type' => 'string',
            'default' => 'PSE-004512.01/DJAI.PSE/2025',
            'label' => 'Nomor Izin Usaha / PSE Kominfo',
            'description' => 'Nomor tanda daftar Penyelenggara Sistem Elektronik (PSE) / izin usaha',
        ],
        'org_npwp' => [
            'type' => 'string',
            'default' => '01.234.567.8-901.000',
            'label' => 'NPWP Perusahaan',
            'description' => 'Nomor Pokok Wajib Pajak badan atas nama perusahaan',
        ],
        'org_nib' => [
            'type' => 'string',
            'default' => '1234567890123',
            'label' => 'Nomor Induk Berusaha (NIB)',
            'description' => 'Nomor NIB dari sistem OSS',
        ],
    ];

    /**
     * Get legal & licensing settings.
     */
    public function getSettings(): array
    {
        $db = Setting::getGroup(self::GROUP);

        $result = [];
        foreach ($this->settingDefinitions as $key => $def) {
            $result[$key] = array_key_exists($key, $db) && $db[$key] !== null && $db[$key] !== ''
                ? $db[$key]
                : $def['default'];
        }

        return $result;
    }

    /**
     * Update legal & licensing settings.
     */
    public function updateSettings(array $data): void
    {
        foreach ($this->settingDefinitions as $key => $def) {
            if (array_key_exists($key, $data)) {
                Setting::setValue(
                    key: $key,
                    value: $data[$key],
                    group: self::GROUP,
                    type: $def['type'],
                    label: $def['label'],
                    description: $def['description']
                );
            }
        }

        Setting::clearGroupCache(self::GROUP);
    }
}
