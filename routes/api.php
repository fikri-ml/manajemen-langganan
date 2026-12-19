<?php

use App\Http\Controllers\Api\LicenseVerificationController;
use App\Http\Controllers\Api\PaymentWebhookController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/license/verify', [LicenseVerificationController::class, 'verify'])
        ->name('api.v1.license.verify');

    Route::post('/billing/webhook/{provider}', [PaymentWebhookController::class, 'handle'])
        ->name('api.v1.billing.webhook');
});
