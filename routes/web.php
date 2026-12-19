<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\Client\CatalogController;
use App\Http\Controllers\Client\CheckoutController;
use App\Http\Controllers\Client\ClientAuthController;
use App\Http\Controllers\Client\PortalController;
use Modules\Administrator\Controllers\Dashboard\DashboardController;

Route::get('/', [CatalogController::class, 'index'])->name('client.catalog');

Route::get('/catalog/{slug}', [CatalogController::class, 'show'])->name('client.catalog.show');

Route::get('/client/login', [ClientAuthController::class, 'showLoginForm'])->name('client.login');
Route::post('/client/login', [ClientAuthController::class, 'login'])->name('client.login.store');
Route::post('/client/register', [ClientAuthController::class, 'register'])->name('client.register.store');
Route::post('/client/demo-login', [ClientAuthController::class, 'demoLogin'])->name('client.demo-login');

Route::get('/billing/login', fn () => redirect()->route('client.login'));

Route::get('/billing/checkout', [CheckoutController::class, 'index'])->name('client.billing.checkout');
Route::post('/billing/checkout', [CheckoutController::class, 'store'])->name('client.billing.checkout.store');

Route::middleware('auth')->group(function () {
    Route::post('/billing/logout', [ClientAuthController::class, 'logout'])->name('client.logout');
    Route::get('/billing/portal', [PortalController::class, 'index'])->name('client.billing.portal');
    Route::post('/billing/portal/renew/{subscription}', [PortalController::class, 'renew'])->name('client.billing.renew');
});

Route::get('/billing/status/{invoice}', [CheckoutController::class, 'status'])->name('client.billing.status');
Route::post('/billing/status/{invoice}/simulate-paid', [CheckoutController::class, 'simulatePaid'])->name('client.billing.simulate-paid');

Route::prefix('dns-admin')->middleware('auth:web')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('admin.dashboard');
});
