<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('billing.portal');
});

Route::prefix('billing')->name('billing.')->group(function () {
    Route::inertia('/portal', 'Billing/Portal')->name('portal');
    Route::inertia('/checkout', 'Billing/Checkout')->name('checkout');
    Route::get('/status/{invoice?}', function (string $invoice = 'INV-2026-0891') {
        return Inertia::render('Billing/Status', [
            'invoice' => $invoice,
        ]);
    })->name('status');
});

Route::prefix('admin')->name('admin.')->group(function () {
    Route::get('/', function () {
        return redirect()->route('admin.products.index');
    });
    Route::inertia('/products', 'Admin/Products')->name('products.index');
});
