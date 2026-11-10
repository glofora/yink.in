<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class DashboardController extends Controller
{
    /**
     * Display the main home/dashboard with quick shortener & instant QR generator hero,
     * aggregate metrics, quick actions, and recent activity.
     */
    public function index(Request $request): InertiaResponse
    {
        $user = $request->user();

        $totalLinks = $user->links()->count();
        $totalClicks = (int) $user->links()->sum('total_clicks');
        $activeLinks = $user->links()->where('is_active', true)->where(function ($q) {
            $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
        })->count();

        $recentLinks = $user->links()
            ->with('tags')
            ->orderByDesc('created_at')
            ->take(5)
            ->get();

        $userTags = $user->tags()
            ->withCount('links')
            ->orderByDesc('links_count')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('dashboard', [
            'stats' => [
                'total_links' => $totalLinks,
                'total_clicks' => $totalClicks,
                'active_links' => $activeLinks,
            ],
            'recent_links' => $recentLinks,
            'user_tags' => $userTags,
            'user_limits' => $user->checkLinkCreationLimit(),
        ]);
    }
}

