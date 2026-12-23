<?php

use Illuminate\Support\Facades\Route;
use Modules\Administrator\Controllers\Auth\AdminPasswordResetController;
use Modules\Administrator\Controllers\Auth\AuthController;
use Modules\Administrator\Controllers\Menu\MenuController;
use Modules\Administrator\Controllers\Role\RoleController;
use Modules\Administrator\Controllers\User\UserController;

/*
|--------------------------------------------------------------------------
| Administrator Module Routes
|--------------------------------------------------------------------------
*/

Route::prefix('dns-admin')->group(function () {
    Route::middleware('guest:admin')->group(function () {
        Route::get('/login', [AuthController::class, 'showLoginForm'])->name('login');
        Route::post('/login', [AuthController::class, 'login']);
        Route::get('/forgot-password', [AdminPasswordResetController::class, 'showLinkRequestForm'])
            ->name('admin.password.request');
        Route::post('/forgot-password', [AdminPasswordResetController::class, 'sendResetLinkEmail'])
            ->middleware('throttle:5,1')
            ->name('admin.password.email');
        Route::get('/reset-password/{token}', [AdminPasswordResetController::class, 'showResetForm'])
            ->name('admin.password.reset');
        Route::post('/reset-password', [AdminPasswordResetController::class, 'reset'])
            ->middleware('throttle:10,1')
            ->name('admin.password.update');
    });

    Route::middleware(['auth:admin', 'admin.access'])->group(function () {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

        Route::get('/users', [UserController::class, 'index'])->name('admin.users.index');
        Route::match(['get', 'post'], '/users/search', [UserController::class, 'index'])->name('admin.users.search');
        Route::post('/users', [UserController::class, 'store'])->name('admin.users.store');
        Route::put('/users/{user}', [UserController::class, 'update'])->name('admin.users.update');
        Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('admin.users.destroy');

        // Master Menus Management Routes
        Route::get('/menus', [MenuController::class, 'index'])->name('admin.menus.index');
        Route::match(['get', 'post'], '/menus/search', [MenuController::class, 'index'])->name('admin.menus.search');
        Route::post('/menus', [MenuController::class, 'store'])->name('admin.menus.store');
        Route::put('/menus/{menu}', [MenuController::class, 'update'])->name('admin.menus.update');
        Route::delete('/menus/{menu}', [MenuController::class, 'destroy'])->name('admin.menus.destroy');

        // Role & Otorisasi Management Routes
        Route::get('/roles', [RoleController::class, 'index'])->name('admin.roles.index');
        Route::get('/roles/create', [RoleController::class, 'create'])->name('admin.roles.create');
        Route::post('/roles', [RoleController::class, 'store'])->name('admin.roles.store');
        Route::get('/roles/{role}/edit', [RoleController::class, 'edit'])->name('admin.roles.edit');
        Route::put('/roles/{role}', [RoleController::class, 'update'])->name('admin.roles.update');
        Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->name('admin.roles.destroy');

        // Subscription Products Catalog Routes
        Route::get('/products', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'index'])->name('admin.products.index');
        Route::match(['get', 'post'], '/products/search', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'index'])->name('admin.products.search');
        Route::post('/products', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'store'])->name('admin.products.store');
        Route::put('/products/{product}', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'update'])->name('admin.products.update');
        Route::post('/products/{product}', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'update'])->name('admin.products.update.post');
        Route::patch('/products/{product}/toggle-status', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'toggleStatus'])->name('admin.products.toggle-status');
        Route::delete('/products/{product}', [\Modules\Administrator\Controllers\SubscriptionProduct\SubscriptionProductController::class, 'destroy'])->name('admin.products.destroy');

        // Client Subscriptions Routes
        Route::get('/subscriptions', [\Modules\Administrator\Controllers\ClientSubscription\ClientSubscriptionController::class, 'index'])->name('admin.subscriptions.index');
        Route::match(['get', 'post'], '/subscriptions/search', [\Modules\Administrator\Controllers\ClientSubscription\ClientSubscriptionController::class, 'index'])->name('admin.subscriptions.search');
        Route::patch('/subscriptions/{subscription}/status', [\Modules\Administrator\Controllers\ClientSubscription\ClientSubscriptionController::class, 'updateStatus'])->name('admin.subscriptions.status');

        // Client Licenses Routes
        Route::get('/licenses', [\Modules\Administrator\Controllers\ClientLicense\ClientLicenseController::class, 'index'])->name('admin.licenses.index');
        Route::match(['get', 'post'], '/licenses/search', [\Modules\Administrator\Controllers\ClientLicense\ClientLicenseController::class, 'index'])->name('admin.licenses.search');
        Route::patch('/licenses/{license}/status', [\Modules\Administrator\Controllers\ClientLicense\ClientLicenseController::class, 'updateStatus'])->name('admin.licenses.status');

        // Subscription Invoices & Transactions Routes
        Route::get('/transactions', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'index'])->name('admin.transactions.index');
        Route::match(['get', 'post'], '/transactions/search', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'index'])->name('admin.transactions.search');
        Route::get('/transactions/{transaction}', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'show'])->name('admin.transactions.show');
        Route::post('/transactions/{transaction}/mark-paid', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'markPaid'])->name('admin.transactions.mark-paid');
        Route::post('/transactions/{transaction}/cancel', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'cancel'])->name('admin.transactions.cancel');
        Route::delete('/transactions/{transaction}', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'destroy'])->name('admin.transactions.destroy');
        Route::post('/transactions/{transaction}/restore', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'restore'])->name('admin.transactions.restore');

        // Canonical /invoices alias routes
        Route::get('/invoices', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'index'])->name('admin.invoices.index');
        Route::match(['get', 'post'], '/invoices/search', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'index'])->name('admin.invoices.search');
        Route::get('/invoices/{transaction}', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'show'])->name('admin.invoices.show');
        Route::post('/invoices/{transaction}/mark-paid', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'markPaid'])->name('admin.invoices.mark-paid');
        Route::post('/invoices/{transaction}/cancel', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'cancel'])->name('admin.invoices.cancel');
        Route::delete('/invoices/{transaction}', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'destroy'])->name('admin.invoices.destroy');
        Route::post('/invoices/{transaction}/restore', [\Modules\Administrator\Controllers\Transaction\TransactionController::class, 'restore'])->name('admin.invoices.restore');

        // Affiliate Payout Review Routes
        Route::get('/affiliate-payouts', [\Modules\Administrator\Controllers\AffiliatePayout\AffiliatePayoutController::class, 'index'])->name('admin.affiliate-payouts.index');
        Route::match(['get', 'post'], '/affiliate-payouts/search', [\Modules\Administrator\Controllers\AffiliatePayout\AffiliatePayoutController::class, 'index'])->name('admin.affiliate-payouts.search');
        Route::post('/affiliate-payouts/{payout}/mark-paid', [\Modules\Administrator\Controllers\AffiliatePayout\AffiliatePayoutController::class, 'markPaid'])->name('admin.affiliate-payouts.mark-paid');
        Route::post('/affiliate-payouts/{payout}/reject', [\Modules\Administrator\Controllers\AffiliatePayout\AffiliatePayoutController::class, 'reject'])->name('admin.affiliate-payouts.reject');

        // Payment Gateway & Routing Routes
        Route::get('/payments', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'index'])->name('admin.payments.index');
        Route::post('/payments/banks', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'storeBank'])->name('admin.payments.banks.store');
        Route::put('/payments/banks/{bank}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateBank'])->name('admin.payments.banks.update');
        Route::post('/payments/banks/{bank}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateBank'])->name('admin.payments.banks.update.post');
        Route::delete('/payments/banks/{bank}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'destroyBank'])->name('admin.payments.banks.destroy');
        Route::put('/payments/providers/{provider}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateProvider'])->name('admin.payments.providers.update');
        Route::post('/payments/providers/{provider}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateProvider'])->name('admin.payments.providers.update.post');
        Route::post('/payments/methods', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'storeMethod'])->name('admin.payments.methods.store');
        Route::put('/payments/methods/{method}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateMethod'])->name('admin.payments.methods.update');
        Route::post('/payments/methods/{method}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateMethod'])->name('admin.payments.methods.update.post');
        Route::delete('/payments/methods/{method}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'destroyMethod'])->name('admin.payments.methods.destroy');
        Route::post('/payments/categories', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'storeCategory'])->name('admin.payments.categories.store');
        Route::put('/payments/categories/{category}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'updateCategory'])->name('admin.payments.categories.update');
        Route::delete('/payments/categories/{category}', [\Modules\Administrator\Controllers\Payment\PaymentController::class, 'destroyCategory'])->name('admin.payments.categories.destroy');

        // Web Settings (Email, WhatsApp, Site, Color, etc.) Routes
        Route::get('/web-settings', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'index'])->name('admin.web-settings.index');
        Route::put('/web-settings/email', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateEmail'])->name('admin.web-settings.email.update');
        Route::post('/web-settings/email/test-send', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'sendTestEmail'])->name('admin.web-settings.email.test-send');
        Route::put('/web-settings/whatsapp', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateWhatsapp'])->name('admin.web-settings.whatsapp.update');
        Route::post('/web-settings/whatsapp/test-send', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'sendTestWhatsapp'])->name('admin.web-settings.whatsapp.test-send');
        Route::post('/web-settings/whatsapp/qr', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'getWhatsappQr'])->name('admin.web-settings.whatsapp.qr');
        Route::post('/web-settings/whatsapp/status', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'getWhatsappStatus'])->name('admin.web-settings.whatsapp.status');
        Route::post('/web-settings/whatsapp/disconnect', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'disconnectWhatsapp'])->name('admin.web-settings.whatsapp.disconnect');
        Route::put('/web-settings/site', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateSite'])->name('admin.web-settings.site.update');
        Route::put('/web-settings/color', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateColor'])->name('admin.web-settings.color.update');
        Route::put('/web-settings/google', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateGoogle'])->name('admin.web-settings.google.update');
        Route::put('/web-settings/gtm', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateGtm'])->name('admin.web-settings.gtm.update');
        Route::put('/web-settings/meta', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateMeta'])->name('admin.web-settings.meta.update');
        Route::put('/web-settings/tiktok', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateTiktok'])->name('admin.web-settings.tiktok.update');

        // Backward compatibility routes for legacy email-settings & direct endpoints
        Route::get('/email-settings', fn() => redirect()->route('admin.web-settings.index', request()->query()))->name('admin.email-settings.index');
        Route::put('/email-settings', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateEmail'])->name('admin.email-settings.update');
        Route::post('/email-settings/test-send', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'sendTestEmail'])->name('admin.email-settings.test-send');
        Route::put('/whatsapp-settings', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateWhatsapp'])->name('admin.whatsapp-settings.update');
        Route::post('/whatsapp-settings/test-send', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'sendTestWhatsapp'])->name('admin.whatsapp-settings.test-send');
        Route::post('/whatsapp-settings/qr', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'getWhatsappQr'])->name('admin.whatsapp-settings.qr');
        Route::post('/whatsapp-settings/status', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'getWhatsappStatus'])->name('admin.whatsapp-settings.status');
        Route::post('/whatsapp-settings/disconnect', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'disconnectWhatsapp'])->name('admin.whatsapp-settings.disconnect');
        Route::put('/site-settings', [\Modules\Administrator\Controllers\WebSetting\WebSettingController::class, 'updateSite'])->name('admin.site-settings.update');

        // Organization Profile & Legal Settings Routes
        Route::get('/organization/settings', fn() => redirect()->route('admin.settings'));
        Route::get('/settings', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'index'])->name('admin.settings');
        Route::match(['put', 'post'], '/settings/profile', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'updateProfile'])->name('admin.settings.profile');
        Route::match(['put', 'post'], '/settings/legal', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'updateLegal'])->name('admin.settings.legal');
        Route::match(['put', 'post'], '/settings/contact', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'updateContact'])->name('admin.settings.contact');
        Route::match(['put', 'post'], '/settings/officials', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'updateOfficials'])->name('admin.settings.officials');
        Route::match(['put', 'post'], '/settings/policies', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'updatePolicies'])->name('admin.settings.policies');
        Route::post('/settings/officials/member', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'saveOfficialMember'])->name('admin.settings.officials.member.save');
        Route::delete('/settings/officials/member/{id}', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'deleteOfficialMember'])->name('admin.settings.officials.member.delete');
        Route::match(['put', 'post'], '/settings', [\Modules\Administrator\Controllers\Organization\OrganizationSettingController::class, 'update'])->name('admin.settings.update');
        // User Profile & Account Settings Routes
        Route::get('/profile', [\Modules\Administrator\Controllers\Profile\ProfileController::class, 'index'])->name('admin.profile.index');
        Route::match(['put', 'post'], '/profile', [\Modules\Administrator\Controllers\Profile\ProfileController::class, 'update'])->name('admin.profile.update');
        Route::put('/profile/password', [\Modules\Administrator\Controllers\Profile\ProfileController::class, 'updatePassword'])->name('admin.profile.password');
    });
});

