<?php

namespace App\Providers;

use App\Mail\Transport\GSendTransport;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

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
        $this->configureDefaults();
        $this->configureRateLimiters();
        $this->configureMailTransports();
    }

    /**
     * Configure custom mail transports.
     */
    protected function configureMailTransports(): void
    {
        Mail::extend('gsend', function (array $config = []) {
            return new GSendTransport(
                config('services.gsend.api_key'),
                config('services.gsend.endpoint', 'https://gsend.glofora.com/api/v1/send-mail')
            );
        });
    }

    /**
     * Configure rate limiters for link creation and redirection.
     */
    protected function configureRateLimiters(): void
    {
        // 30 requests/minute per authenticated user for link creation
        RateLimiter::for('shorten', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        // 1,000 requests/minute per IP for the redirect endpoint
        RateLimiter::for('redirect', function (Request $request) {
            return Limit::perMinute(1000)->by($request->ip());
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
