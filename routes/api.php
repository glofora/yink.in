<?php

use App\Http\Controllers\Api\v1\LinkApiController;
use App\Http\Middleware\AuthenticateApiKey;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware([AuthenticateApiKey::class])->group(function () {
    // Generate a shortened link from external applications
    Route::post('/links', [LinkApiController::class, 'store'])->name('api.v1.links.store');

    // List links for this account
    Route::get('/links', [LinkApiController::class, 'index'])->name('api.v1.links.index');

    // Get specific link details and analytics
    Route::get('/links/{code}', [LinkApiController::class, 'show'])->name('api.v1.links.show');

    // Delete a link
    Route::delete('/links/{code}', [LinkApiController::class, 'destroy'])->name('api.v1.links.destroy');
});

