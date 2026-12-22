<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RegistrationOtp extends Model
{
    use HasFactory, HasUlids;

    protected $fillable = [
        'email',
        'phone',
        'channel',
        'code_hash',
        'payload',
        'attempts',
        'expires_at',
        'resend_available_at',
        'verified_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'attempts' => 'integer',
        'expires_at' => 'datetime',
        'resend_available_at' => 'datetime',
        'verified_at' => 'datetime',
    ];
}
