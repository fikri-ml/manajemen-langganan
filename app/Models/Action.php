<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Action extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'label',
        'description',
    ];

    public function permissions(): HasMany
    {
        return $this->hasMany(Permission::class, 'action_id');
    }
}
