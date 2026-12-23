<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\Client\AffiliateController;
use App\Http\Controllers\Client\CartController;
use App\Http\Controllers\Client\CatalogController;
use App\Http\Controllers\Client\CheckoutController;
use App\Http\Controllers\Client\ClientAuthController;
use App\Http\Controllers\Client\PortalController;
use Modules\Administrator\Controllers\Dashboard\DashboardController;

Route::get('/', [CatalogController::class, 'index'])->name('client.catalog');

Route::get('/catalog/{slug}', [CatalogController::class, 'show'])->name('client.catalog.show');

Route::get('/client/login', [ClientAuthController::class, 'showLoginForm'])->name('client.login');
Route::post('/client/login', [ClientAuthController::class, 'login'])
    ->middleware('throttle:10,1')
    ->name('client.login.store');
Route::get('/client/forgot-password', [ClientAuthController::class, 'showForgotPasswordForm'])->name('client.password.request');
Route::post('/client/forgot-password', [ClientAuthController::class, 'sendPasswordResetCode'])
    ->middleware('throttle:5,1')
    ->name('client.password.email');
Route::get('/client/reset-password', [ClientAuthController::class, 'showResetPasswordForm'])->name('client.password.reset');
Route::post('/client/reset-password', [ClientAuthController::class, 'resetPassword'])
    ->middleware('throttle:10,1')
    ->name('client.password.update');
Route::get('/client/register', [ClientAuthController::class, 'showRegisterForm'])->name('client.register');
Route::post('/client/register', [ClientAuthController::class, 'register'])->name('client.register.store');
Route::post('/client/register/request-otp', [ClientAuthController::class, 'requestRegisterOtp'])
    ->middleware('throttle:5,1')
    ->name('client.register.request-otp');
Route::post('/client/register/resend-otp', [ClientAuthController::class, 'resendRegisterOtp'])
    ->middleware('throttle:5,1')
    ->name('client.register.resend-otp');
Route::post('/client/register/verify-otp', [ClientAuthController::class, 'verifyRegisterOtp'])
    ->middleware('throttle:10,1')
    ->name('client.register.verify-otp');

Route::get('/billing/login', fn () => redirect()->route('client.login'));
Route::get('/billing/register', fn () => redirect()->route('client.register'));

Route::get('/r/{code}', [AffiliateController::class, 'redirect'])->name('client.affiliate.redirect');

Route::get('/cart', [CartController::class, 'index'])->name('client.cart.index');
Route::post('/cart/items', [CartController::class, 'store'])->name('client.cart.items.store');
Route::patch('/cart/items/{cartItem}', [CartController::class, 'update'])->name('client.cart.items.update');
Route::delete('/cart/items/{cartItem}', [CartController::class, 'destroy'])->name('client.cart.items.destroy');
Route::delete('/cart', [CartController::class, 'clear'])->name('client.cart.clear');

Route::middleware('auth:web')->group(function () {
    Route::get('/billing/checkout', [CheckoutController::class, 'index'])->name('client.billing.checkout');
    Route::post('/billing/checkout', [CheckoutController::class, 'store'])->name('client.billing.checkout.store');
    Route::get('/billing/status/{invoice}', [CheckoutController::class, 'status'])->name('client.billing.status');

    Route::post('/billing/logout', [ClientAuthController::class, 'logout'])->name('client.logout');
    Route::get('/billing/portal', [PortalController::class, 'index'])->name('client.billing.portal');
    Route::post('/billing/portal/renew/{subscription}', [PortalController::class, 'renew'])->name('client.billing.renew');
    Route::get('/billing/affiliate', [AffiliateController::class, 'show'])->name('client.affiliate.show');
    Route::post('/billing/affiliate/generate', [AffiliateController::class, 'generate'])->name('client.affiliate.generate');
    Route::get('/billing/affiliate/payouts', [AffiliateController::class, 'payouts'])->name('client.affiliate.payouts.index');
    Route::post('/billing/affiliate/payouts', [AffiliateController::class, 'storePayout'])
        ->middleware('throttle:10,1')
        ->name('client.affiliate.payouts.store');
});

Route::prefix('dns-admin')->middleware(['auth:admin', 'admin.access'])->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('admin.dashboard');
});
