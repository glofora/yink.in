<?php

use App\Http\Controllers\Admin\AdminClientController;
use App\Http\Controllers\Admin\AdminLimitRequestController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LinkController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\RedirectController;
use App\Http\Controllers\Settings\ApiKeyController;
use App\Http\Controllers\WebsiteController;
use Illuminate\Support\Facades\Route;

// SEO Engine: Robots & Sitemap
Route::get('/robots.txt', function () {
    $content = "User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /analytics/\nDisallow: /settings/\nSitemap: ".url('/sitemap.xml');

    return response($content, 200, ['Content-Type' => 'text/plain']);
});

Route::get('/sitemap.xml', function () {
    $xml = '<?xml version="1.0" encoding="UTF-8"?>';
    $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    $xml .= '<url><loc>'.url('/').'</loc><changefreq>daily</changefreq><priority>1.0</priority></url>';
    $xml .= '<url><loc>'.url('/login').'</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>';
    $xml .= '<url><loc>'.url('/register').'</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>';
    $xml .= '<url><loc>'.url('/privacy-policy').'</loc><changefreq>yearly</changefreq><priority>0.4</priority></url>';
    $xml .= '<url><loc>'.url('/terms-and-conditions').'</loc><changefreq>yearly</changefreq><priority>0.4</priority></url>';
    $xml .= '</urlset>';

    return response($xml, 200, ['Content-Type' => 'application/xml']);
});

Route::get('/', function () {
    return Inertia\Inertia::render('welcome');
})->name('home');

Route::get('/privacy-policy', function () {
    return Inertia\Inertia::render('legal/privacy-policy');
})->name('privacy');

Route::get('/terms-and-conditions', function () {
    return Inertia\Inertia::render('legal/terms-and-conditions');
})->name('terms');

Route::middleware('guest')->group(function () {
    Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])->name('auth.google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->name('auth.google.callback');
    Route::post('/auth/google/token', [GoogleAuthController::class, 'token'])->middleware('throttle:20,1')->name('auth.google.token');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // 1) Home / Dashboard: Quick Link & QR Generator, Stats, Shortcuts, Recent Activity
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // 2) Links: Full Links Management, Tag & Status Filters, Search, Thumbnails, Pagination
    Route::get('/links', [LinkController::class, 'index'])->name('links.index');
    Route::get('/links/check-slug', [LinkController::class, 'checkSlug'])->name('links.check-slug');
    Route::post('/links', [LinkController::class, 'store'])->middleware('throttle:shorten')->name('links.store');
    Route::put('/links/{link}', [LinkController::class, 'update'])->name('links.update');
    Route::patch('/links/{link}/toggle', [LinkController::class, 'toggle'])->name('links.toggle');
    Route::delete('/links/{link}', [LinkController::class, 'destroy'])->name('links.destroy');
    Route::get('/links/{link}/qr', [LinkController::class, 'downloadQr'])->name('links.qr');

    // 3) QR Codes: Dedicated QR Codes Gallery with Filtering, SVG & PNG Downloads
    Route::get('/qr-codes', [QrCodeController::class, 'index'])->name('qr-codes.index');

    // 4) Website Telemetry: Embeddable Tracker, Domain Management & Analytics
    Route::get('/websites', [WebsiteController::class, 'index'])->name('websites.index');
    Route::post('/websites', [WebsiteController::class, 'store'])->name('websites.store');
    Route::patch('/websites/{website}/toggle', [WebsiteController::class, 'toggle'])->name('websites.toggle');
    Route::delete('/websites/{website}', [WebsiteController::class, 'destroy'])->name('websites.destroy');
    Route::get('/websites/{website}/analytics', [WebsiteController::class, 'show'])->name('websites.analytics');
    Route::get('/websites/{website}/export', [WebsiteController::class, 'exportCsv'])->name('websites.export');

    // Detailed Link & Tag Analytics View & CSV Export
    Route::get('/analytics/tags/{tag}', [AnalyticsController::class, 'showTagAnalytics'])->name('analytics.tag');
    Route::get('/analytics/tags/{tag}/export', [AnalyticsController::class, 'exportTagCsv'])->name('analytics.tag.export');
    Route::get('/analytics/{link}', [AnalyticsController::class, 'show'])->name('analytics.show');
    Route::get('/analytics/{link}/export', [AnalyticsController::class, 'exportCsv'])->name('analytics.export');

    // API Key Management & Developer Access
    Route::get('/api-keys', [ApiKeyController::class, 'index'])->name('api-keys.index');
    Route::post('/api-keys', [ApiKeyController::class, 'store'])->name('api-keys.store');
    Route::patch('/api-keys/{apiKey}/toggle', [ApiKeyController::class, 'toggle'])->name('api-keys.toggle');
    Route::delete('/api-keys/{apiKey}', [ApiKeyController::class, 'destroy'])->name('api-keys.destroy');
    Route::post('/api-keys/{apiKey}/request-extension', [ApiKeyController::class, 'requestExtension'])->name('api-keys.request-extension');
    Route::post('/api-keys/requests/{limitRequest}/approve', [ApiKeyController::class, 'approveExtension'])->name('api-keys.requests.approve');
    Route::post('/api-keys/requests/{limitRequest}/reject', [ApiKeyController::class, 'rejectExtension'])->name('api-keys.requests.reject');
    Route::patch('/api-keys/{apiKey}/limits', [ApiKeyController::class, 'updateLimits'])->name('api-keys.limits.update');

    // Administration: Clients & Limit Requests
    Route::prefix('admin')->middleware(['admin'])->group(function () {
        Route::get('/clients', [AdminClientController::class, 'index'])->name('admin.clients.index');
        Route::patch('/clients/keys/{apiKey}/limits', [AdminClientController::class, 'updateKeyLimits'])->name('admin.clients.keys.limits');
        Route::patch('/clients/keys/{apiKey}/toggle', [AdminClientController::class, 'toggleKey'])->name('admin.clients.keys.toggle');

        Route::get('/limit-requests', [AdminLimitRequestController::class, 'index'])->name('admin.limit-requests.index');
        Route::match(['put', 'patch'], '/limit-requests/{limitRequest}', [AdminLimitRequestController::class, 'update'])->name('admin.limit-requests.update');
        Route::post('/limit-requests/{limitRequest}/approve', [AdminLimitRequestController::class, 'approve'])->name('admin.limit-requests.approve');
        Route::post('/limit-requests/{limitRequest}/reject', [AdminLimitRequestController::class, 'reject'])->name('admin.limit-requests.reject');
    });
});

require __DIR__.'/settings.php';

// Public Embeddable Telemetry Tracker JS (Fast cached delivery)
Route::get('/tracker.js', function () {
    $path = public_path('js/tracker.js');
    if (! file_exists($path)) {
        abort(404);
    }

    $script = file_get_contents($path);
    if ($script === false) {
        abort(500);
    }

    return response($script, 200, [
        'Content-Type' => 'application/javascript; charset=utf-8',
        'Cache-Control' => 'public, max-age=86400, stale-while-revalidate=604800',
        'Access-Control-Allow-Origin' => '*',
    ]);
});

// Public Redirect Engine (at bottom to avoid collisions with application routes)
Route::get('/{code}', [RedirectController::class, 'handle'])
    ->where('code', '^[a-zA-Z0-9_-]+$')
    ->middleware('throttle:redirect')
    ->name('link.redirect');
