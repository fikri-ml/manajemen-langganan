<?php

use App\Http\Controllers\BillingController;
use App\Http\Controllers\ProductController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect()->route('billing.portal');
});

Route::prefix('billing')->name('billing.')->group(function () {
    Route::get('/portal', [BillingController::class, 'portal'])->name('portal');
    Route::get('/checkout', [BillingController::class, 'checkout'])->name('checkout');
    Route::post('/checkout', [BillingController::class, 'processCheckout'])->name('checkout.store');
    Route::get('/status/{invoice}', [BillingController::class, 'status'])->name('status');

    Route::get('/products', [ProductController::class, 'index'])->name('products.index');
    Route::post('/products', [ProductController::class, 'store'])->name('products.store');
    Route::put('/products/{product}', [ProductController::class, 'update'])->name('products.update');
    Route::patch('/products/{product}/toggle-status', [ProductController::class, 'toggleStatus'])->name('products.toggle');
    Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
});
