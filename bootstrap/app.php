<?php

use App\Http\Middleware\CaptureAffiliateReferral;
use App\Http\Middleware\EnsureAdminAccess;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->redirectGuestsTo(fn (Request $request) => $request->is('dns-admin', 'dns-admin/*')
            ? '/dns-admin/login'
            : '/client/login');
        $middleware->redirectUsersTo(fn (Request $request) => $request->is('dns-admin', 'dns-admin/*')
            ? '/dns-admin'
            : '/billing/portal');
        $middleware->alias([
            'admin.access' => EnsureAdminAccess::class,
        ]);
        $middleware->web(append: [
            CaptureAffiliateReferral::class,
            HandleInertiaRequests::class,
        ]);
        if ((isset($_SERVER['APP_ENV']) && $_SERVER['APP_ENV'] === 'testing') || (isset($_ENV['APP_ENV']) && $_ENV['APP_ENV'] === 'testing')) {
            $middleware->validateCsrfTokens(except: ['*']);
        }
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (\Illuminate\Http\Exceptions\PostTooLargeException $e, Request $request) {
            return back()->with('error', 'Ukuran file yang diunggah terlalu besar. Silakan pilih file dengan ukuran lebih kecil.');
        });
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
