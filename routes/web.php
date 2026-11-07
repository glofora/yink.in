<?php

use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\LinkController;
use App\Http\Controllers\RedirectController;
use Illuminate\Support\Facades\Route;

// SEO Engine: Robots & Sitemap
Route::get('/robots.txt', function () {
    $content = "User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /analytics/\nDisallow: /settings/\nSitemap: " . url('/sitemap.xml');
    return response($content, 200, ['Content-Type' => 'text/plain']);
});

Route::get('/sitemap.xml', function () {
    $xml = '<?xml version="1.0" encoding="UTF-8"?>';
    $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    $xml .= '<url><loc>' . url('/') . '</loc><changefreq>daily</changefreq><priority>1.0</priority></url>';
    $xml .= '<url><loc>' . url('/login') . '</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>';
    $xml .= '<url><loc>' . url('/register') . '</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>';
    $xml .= '</urlset>';
    return response($xml, 200, ['Content-Type' => 'application/xml']);
});

Route::get('/', function () {
    return Inertia\Inertia::render('welcome');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    // Link Management Dashboard
    Route::get('/dashboard', [LinkController::class, 'index'])->name('dashboard');
    Route::get('/links/check-slug', [LinkController::class, 'checkSlug'])->name('links.check-slug');
    Route::post('/links', [LinkController::class, 'store'])->middleware('throttle:shorten')->name('links.store');
    Route::put('/links/{link}', [LinkController::class, 'update'])->name('links.update');
    Route::patch('/links/{link}/toggle', [LinkController::class, 'toggle'])->name('links.toggle');
    Route::delete('/links/{link}', [LinkController::class, 'destroy'])->name('links.destroy');
    Route::get('/links/{link}/qr', [LinkController::class, 'downloadQr'])->name('links.qr');

    // Detailed Link Analytics View & CSV Export
    Route::get('/analytics/{link}', [AnalyticsController::class, 'show'])->name('analytics.show');
    Route::get('/analytics/{link}/export', [AnalyticsController::class, 'exportCsv'])->name('analytics.export');

    // API Key Management & Developer Access
    Route::get('/api-keys', [\App\Http\Controllers\Settings\ApiKeyController::class, 'index'])->name('api-keys.index');
    Route::post('/api-keys', [\App\Http\Controllers\Settings\ApiKeyController::class, 'store'])->name('api-keys.store');
    Route::patch('/api-keys/{apiKey}/toggle', [\App\Http\Controllers\Settings\ApiKeyController::class, 'toggle'])->name('api-keys.toggle');
    Route::delete('/api-keys/{apiKey}', [\App\Http\Controllers\Settings\ApiKeyController::class, 'destroy'])->name('api-keys.destroy');
    Route::post('/api-keys/{apiKey}/request-extension', [\App\Http\Controllers\Settings\ApiKeyController::class, 'requestExtension'])->name('api-keys.request-extension');
    Route::post('/api-keys/requests/{limitRequest}/approve', [\App\Http\Controllers\Settings\ApiKeyController::class, 'approveExtension'])->name('api-keys.requests.approve');
    Route::post('/api-keys/requests/{limitRequest}/reject', [\App\Http\Controllers\Settings\ApiKeyController::class, 'rejectExtension'])->name('api-keys.requests.reject');
    Route::patch('/api-keys/{apiKey}/limits', [\App\Http\Controllers\Settings\ApiKeyController::class, 'updateLimits'])->name('api-keys.limits.update');

    // Administration: Clients & Limit Requests
    Route::prefix('admin')->middleware(['admin'])->group(function () {
        Route::get('/clients', [\App\Http\Controllers\Admin\AdminClientController::class, 'index'])->name('admin.clients.index');
        Route::patch('/clients/keys/{apiKey}/limits', [\App\Http\Controllers\Admin\AdminClientController::class, 'updateKeyLimits'])->name('admin.clients.keys.limits');
        Route::patch('/clients/keys/{apiKey}/toggle', [\App\Http\Controllers\Admin\AdminClientController::class, 'toggleKey'])->name('admin.clients.keys.toggle');

        Route::get('/limit-requests', [\App\Http\Controllers\Admin\AdminLimitRequestController::class, 'index'])->name('admin.limit-requests.index');
        Route::match(['put', 'patch'], '/limit-requests/{limitRequest}', [\App\Http\Controllers\Admin\AdminLimitRequestController::class, 'update'])->name('admin.limit-requests.update');
        Route::post('/limit-requests/{limitRequest}/approve', [\App\Http\Controllers\Admin\AdminLimitRequestController::class, 'approve'])->name('admin.limit-requests.approve');
        Route::post('/limit-requests/{limitRequest}/reject', [\App\Http\Controllers\Admin\AdminLimitRequestController::class, 'reject'])->name('admin.limit-requests.reject');
    });
});

require __DIR__.'/settings.php';

// Public Redirect Engine (at bottom to avoid collisions with application routes)
Route::get('/{code}', [RedirectController::class, 'handle'])
    ->where('code', '^[a-zA-Z0-9_-]+$')
    ->middleware('throttle:redirect')
    ->name('link.redirect');
