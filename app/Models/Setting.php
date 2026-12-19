<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;

class Setting extends Model
{
    use HasFactory, HasUlids;

    protected $table = 'settings';

    protected $fillable = [
        'group',
        'key',
        'value',
        'type',
        'label',
        'description',
    ];

    /**
     * Cache key prefix for settings.
     */
    protected const CACHE_PREFIX = 'app_settings_group_';

    /**
     * Get a setting value by key.
     */
    public static function getValue(string $key, mixed $default = null): mixed
    {
        $setting = static::where('key', $key)->first();

        if (! $setting) {
            return $default;
        }

        return $setting->getParsedValue($default);
    }

    /**
     * Set a setting value by key.
     */
    public static function setValue(
        string $key,
        mixed $value,
        string $group = 'general',
        string $type = 'string',
        ?string $label = null,
        ?string $description = null
    ): self {
        $storedValue = static::serializeValue($value, $type);

        $setting = static::updateOrCreate(
            ['key' => $key],
            [
                'group' => $group,
                'value' => $storedValue,
                'type' => $type,
                'label' => $label,
                'description' => $description,
            ]
        );

        Cache::forget(self::CACHE_PREFIX . $group);

        return $setting;
    }

    /**
     * Get all settings in a specific group as an associative array.
     */
    public static function getGroup(string $group): array
    {
        return Cache::rememberForever(self::CACHE_PREFIX . $group, function () use ($group) {
            $settings = static::where('group', $group)->get();
            $result = [];

            foreach ($settings as $setting) {
                $result[$setting->key] = $setting->getParsedValue();
            }

            return $result;
        });
    }

    /**
     * Set multiple settings for a group.
     */
    public static function setGroup(string $group, array $valuesWithTypes): void
    {
        foreach ($valuesWithTypes as $key => $config) {
            $value = is_array($config) && array_key_exists('value', $config) ? $config['value'] : $config;
            $type = is_array($config) && isset($config['type']) ? $config['type'] : 'string';
            $label = is_array($config) && isset($config['label']) ? $config['label'] : null;
            $description = is_array($config) && isset($config['description']) ? $config['description'] : null;

            static::setValue($key, $value, $group, $type, $label, $description);
        }

        Cache::forget(self::CACHE_PREFIX . $group);
    }

    /**
     * Clear group cache.
     */
    public static function clearGroupCache(string $group): void
    {
        Cache::forget(self::CACHE_PREFIX . $group);
    }

    /**
     * Parse raw string value according to type.
     */
    public function getParsedValue(mixed $default = null): mixed
    {
        if ($this->value === null) {
            return $default;
        }

        return match ($this->type) {
            'boolean' => filter_var($this->value, FILTER_VALIDATE_BOOLEAN),
            'integer' => (int) $this->value,
            'json' => json_decode($this->value, true) ?? $default,
            'encrypted' => $this->decryptValue($this->value, $default),
            default => $this->value,
        };
    }

    /**
     * Serialize raw value according to type.
     */
    protected static function serializeValue(mixed $value, string $type): ?string
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'boolean' => $value ? '1' : '0',
            'integer' => (string) $value,
            'json' => is_string($value) ? $value : json_encode($value),
            'encrypted' => $value !== '' ? Crypt::encryptString((string) $value) : '',
            default => (string) $value,
        };
    }

    /**
     * Safely decrypt encrypted values.
     */
    protected function decryptValue(?string $value, mixed $default = null): mixed
    {
        if (empty($value)) {
            return $default;
        }

        try {
            return Crypt::decryptString($value);
        } catch (\Throwable) {
            return $default;
        }
    }
}
