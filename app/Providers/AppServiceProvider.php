<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Modules\Administrator\Services\WebSetting\WebSettingService;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Dynamically apply database-driven email configuration
        if (! $this->app->runningInConsole() || ! $this->app->runningUnitTests()) {
            try {
                $this->app->make(WebSettingService::class)->applyMailConfig();
            } catch (\Throwable) {
                // Silently fallback if database is not reachable yet
            }
        }
    }
}

