<?php

namespace Modules\Administrator\Requests\WebSetting;

use Illuminate\Foundation\Http\FormRequest;

class SiteSettingUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'site_title' => 'required|string|max:255',
            'site_sitename' => 'required|string|max:255',
            'site_url' => 'required|url|max:255',
            'site_type' => 'nullable|string|max:100',
            'site_description' => 'nullable|string|max:1000',
            'site_keywords' => 'nullable|string|max:1000',
            'site_author' => 'nullable|string|max:100',
            'site_og_image' => 'nullable|string|max:500',
            'site_favicon' => 'nullable|string|max:500',
            'site_robots' => 'nullable|string|max:50',
            'google_site_verification' => 'nullable|string|max:255',
        ];
    }

    public function attributes(): array
    {
        return [
            'site_title' => 'Title Website',
            'site_sitename' => 'Sitename',
            'site_url' => 'Canonical URL',
            'site_type' => 'Open Graph Type',
            'site_description' => 'Meta Description',
            'site_keywords' => 'Meta Keywords',
            'site_author' => 'Author / Publisher',
            'site_og_image' => 'Social Share Image (OG Image)',
            'site_favicon' => 'Favicon Website',
            'site_robots' => 'Robots Indexing',
            'google_site_verification' => 'Google Search Console Verification',
        ];
    }
}
