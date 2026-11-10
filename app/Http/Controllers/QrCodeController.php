<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class QrCodeController extends Controller
{
    /**
     * Display a listing of QR codes for the user's links with comprehensive filtering.
     */
    public function index(Request $request): InertiaResponse
    {
        $user = $request->user();
        $search = trim((string) $request->input('search', ''));
        $status = (string) $request->input('status', 'all');
        $tagFilter = trim((string) $request->input('tag', ''));
        $sort = (string) $request->input('sort', 'newest');
        $perPage = (int) $request->input('per_page', 12);

        if (! in_array($perPage, [12, 24, 48, 96], true)) {
            $perPage = 12;
        }

        $query = $user->links()->where('has_qr', true)->with('tags');

        // Search across title, slug, code, original url, and tags
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('short_code', 'like', "%{$search}%")
                    ->orWhere('custom_slug', 'like', "%{$search}%")
                    ->orWhere('original_url', 'like', "%{$search}%")
                    ->orWhereHas('tags', function ($tq) use ($search) {
                        $tq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Tag Filter
        if ($tagFilter !== '') {
            $query->whereHas('tags', function ($tq) use ($tagFilter) {
                $tq->where('name', $tagFilter);
            });
        }

        // Status Filter
        if ($status === 'active') {
            $query->where('is_active', true)->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            });
        } elseif ($status === 'paused') {
            $query->where('is_active', false);
        } elseif ($status === 'expired') {
            $query->whereNotNull('expires_at')->where('expires_at', '<=', now());
        }

        // Sorting
        switch ($sort) {
            case 'oldest':
                $query->orderBy('created_at', 'asc');
                break;
            case 'most_clicks':
                $query->orderByDesc('total_clicks')->orderByDesc('created_at');
                break;
            case 'least_clicks':
                $query->orderBy('total_clicks', 'asc')->orderByDesc('created_at');
                break;
            case 'title_asc':
                $query->orderBy('title', 'asc');
                break;
            case 'title_desc':
                $query->orderBy('title', 'desc');
                break;
            case 'newest':
            default:
                $query->orderByDesc('created_at');
                break;
        }

        $links = $query->paginate($perPage)->withQueryString();

        $qrBaseQuery = $user->links()->where('has_qr', true);
        $totalLinks = $qrBaseQuery->count();
        $totalClicks = (int) $qrBaseQuery->sum('total_clicks');
        $activeLinks = (clone $qrBaseQuery)->where('is_active', true)->where(function ($q) {
            $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
        })->count();
        $pausedLinks = (clone $qrBaseQuery)->where('is_active', false)->count();
        $expiredLinks = (clone $qrBaseQuery)->whereNotNull('expires_at')->where('expires_at', '<=', now())->count();

        $userTags = $user->tags()
            ->whereHas('links', function ($lq) {
                $lq->where('has_qr', true);
            })
            ->withCount(['links' => function ($lq) {
                $lq->where('has_qr', true);
            }])
            ->orderByDesc('links_count')
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('qr-codes', [
            'links' => $links,
            'user_tags' => $userTags,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'tag' => $tagFilter,
                'sort' => $sort,
                'per_page' => $perPage,
            ],
            'counts' => [
                'all' => $totalLinks,
                'active' => $activeLinks,
                'paused' => $pausedLinks,
                'expired' => $expiredLinks,
            ],
            'stats' => [
                'total_links' => $totalLinks,
                'total_clicks' => $totalClicks,
                'active_links' => $activeLinks,
            ],
            'user_limits' => $user->checkLinkCreationLimit(),
        ]);
    }
}

