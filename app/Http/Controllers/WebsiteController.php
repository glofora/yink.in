<?php

namespace App\Http\Controllers;

use App\Models\TrackedWebsite;
use App\Models\WebsitePageview;
use App\Support\CountryHelper;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WebsiteController extends Controller
{
    /**
     * Display all tracked websites registered by the authenticated user.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $websites = $user->trackedWebsites()
            ->withCount('pageviews')
            ->orderByDesc('created_at')
            ->get()
            ->map(function (TrackedWebsite $w) {
                // Today's pageviews
                $todayPageviews = $w->pageviews()
                    ->where('created_at', '>=', now()->startOfDay())
                    ->count();

                // Total unique visitors across all time
                $uniqueVisitors = $w->pageviews()
                    ->distinct('session_id')
                    ->count('session_id');

                // Latest activity
                $latestHit = $w->pageviews()
                    ->latest('created_at')
                    ->first(['created_at', 'pathname']);

                return [
                    'id' => $w->id,
                    'name' => $w->name,
                    'domain' => $w->domain,
                    'tracking_token' => $w->tracking_token,
                    'is_active' => (bool) $w->is_active,
                    'total_pageviews' => $w->pageviews_count ?? 0,
                    'today_pageviews' => $todayPageviews,
                    'unique_visitors' => $uniqueVisitors,
                    'last_activity_at' => $latestHit?->created_at->diffForHumans() ?? 'No hits yet',
                    'last_pathname' => $latestHit?->pathname ?? null,
                    'created_at' => $w->created_at?->format('M d, Y') ?? '',
                ];
            });

        return Inertia::render('websites/index', [
            'websites' => $websites,
            'app_url' => config('app.url') ?: url('/'),
        ]);
    }

    /**
     * Store a new tracked website for the authenticated user.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'domain' => ['required', 'string', 'max:191'],
        ]);

        $normalizedDomain = TrackedWebsite::normalizeDomain($validated['domain']);
        if (empty($normalizedDomain)) {
            return back()->withErrors(['domain' => 'Please provide a valid website domain name.']);
        }

        $user = $request->user();

        // Check for duplicates for this user
        if ($user->trackedWebsites()->where('domain', $normalizedDomain)->exists()) {
            return back()->withErrors(['domain' => "The domain '{$normalizedDomain}' is already registered under your account."]);
        }

        $website = $user->trackedWebsites()->create([
            'name' => trim($validated['name']),
            'domain' => $normalizedDomain,
            'tracking_token' => TrackedWebsite::generateTrackingToken(),
            'is_active' => true,
        ]);

        return redirect()->route('websites.index')->with([
            'success' => "Website '{$website->name}' registered successfully! Install the script snippet below to start tracking.",
            'new_website_id' => $website->id,
        ]);
    }

    /**
     * Toggle active tracking status of a website.
     */
    public function toggle(Request $request, TrackedWebsite $website): RedirectResponse
    {
        $this->authorizeWebsite($request, $website);

        $website->update(['is_active' => ! $website->is_active]);

        $status = $website->is_active ? 'resumed' : 'paused';

        return back()->with('success', "Tracking for '{$website->name}' has been {$status}.");
    }

    /**
     * Delete a tracked website and all of its associated telemetry.
     */
    public function destroy(Request $request, TrackedWebsite $website): RedirectResponse
    {
        $this->authorizeWebsite($request, $website);

        $name = $website->name;
        $website->delete();

        return redirect()->route('websites.index')->with('success', "Website '{$name}' and all associated telemetry have been deleted.");
    }

    /**
     * Display dedicated website telemetry analytics dashboard.
     */
    public function show(Request $request, TrackedWebsite $website): Response
    {
        $this->authorizeWebsite($request, $website);

        $timeframe = (string) $request->query('timeframe', '7d');
        if (! in_array($timeframe, ['24h', '7d', '30d', 'all'], true)) {
            $timeframe = '7d';
        }

        $now = now();
        $startDate = match ($timeframe) {
            '24h' => $now->copy()->subHours(24),
            '7d' => $now->copy()->subDays(7)->startOfDay(),
            '30d' => $now->copy()->subDays(30)->startOfDay(),
            'all' => null,
        };

        $baseQuery = $website->pageviews();
        if ($startDate) {
            $baseQuery->where('created_at', '>=', $startDate);
        }

        $totalPageviews = (clone $baseQuery)->count();
        $uniqueVisitors = (clone $baseQuery)->distinct('session_id')->count('session_id');

        // Live active visitors in last 30 minutes
        $liveVisitors = $website->pageviews()
            ->where('created_at', '>=', now()->subMinutes(30))
            ->distinct('session_id')
            ->count('session_id');

        // Session engagement & duration metrics (computed once across filtered range)
        $sessionStats = (clone $baseQuery)
            ->toBase()
            ->select(
                'session_id',
                DB::raw('count(*) as hit_count'),
                DB::raw('MIN(created_at) as first_at'),
                DB::raw('MAX(created_at) as last_at')
            )
            ->groupBy('session_id')
            ->get()
            ->mapWithKeys(function ($row) {
                $durationSec = 0;
                if ($row->first_at && $row->last_at) {
                    $durationSec = max(0, Carbon::parse($row->first_at)->diffInSeconds(Carbon::parse($row->last_at)));
                }
                $hitCount = (int) $row->hit_count;

                return [
                    $row->session_id => [
                        'hits' => $hitCount,
                        'duration' => $durationSec,
                        'engaged' => $hitCount >= 2 || $durationSec >= 10,
                    ],
                ];
            });

        $singleHitSessions = $sessionStats->where('hits', 1)->count();
        $bounceRate = $uniqueVisitors > 0 ? round(($singleHitSessions / $uniqueVisitors) * 100, 1) : 0;
        $avgPagesPerSession = $uniqueVisitors > 0 ? round($totalPageviews / $uniqueVisitors, 2) : 1;

        // Top 10 Pages with Pageviews, Sessions, Engagement Rate & Avg Session Duration
        $topPageRows = (clone $baseQuery)
            ->toBase()
            ->select('pathname', DB::raw('count(*) as count'), DB::raw('count(distinct session_id) as visitors'))
            ->groupBy('pathname')
            ->orderByDesc('count')
            ->limit(10)
            ->get();

        $topPathnames = $topPageRows->pluck('pathname')->all();
        $sessionsByPath = empty($topPathnames)
            ? collect()
            : (clone $baseQuery)
                ->whereIn('pathname', $topPathnames)
                ->toBase()
                ->select('pathname', 'session_id')
                ->distinct()
                ->get()
                ->groupBy('pathname');

        $topPages = $topPageRows->map(function ($item) use ($totalPageviews, $sessionsByPath, $sessionStats) {
            $count = (int) $item->count;
            $sessionsCount = (int) $item->visitors;
            $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

            $pathSessionIds = $sessionsByPath->get($item->pathname, collect())->pluck('session_id');
            $engagedCount = 0;
            $totalDuration = 0;

            foreach ($pathSessionIds as $sid) {
                $stat = $sessionStats->get($sid);
                if ($stat) {
                    if ($stat['engaged']) {
                        $engagedCount++;
                    }
                    $totalDuration += $stat['duration'];
                }
            }

            $engagementRate = $sessionsCount > 0 ? round(($engagedCount / $sessionsCount) * 100, 1) : 0;
            $avgDurationSec = $sessionsCount > 0 ? (int) round($totalDuration / $sessionsCount) : 0;

            return [
                'pathname' => $item->pathname ?: '/',
                'count' => $count,
                'pageviews' => $count,
                'visitors' => $sessionsCount,
                'sessions' => $sessionsCount,
                'engagement_rate' => $engagementRate,
                'session_duration' => $this->formatDuration($avgDurationSec),
                'session_duration_seconds' => $avgDurationSec,
                'percentage' => $pct,
            ];
        });

        // Visitors by Channels (Direct, Organic Search, Social, Referral, Unassigned, Others)
        $channelTotals = [
            'Direct' => 0,
            'Organic Search' => 0,
            'Social' => 0,
            'Referral' => 0,
            'Unassigned' => 0,
            'Others' => 0,
        ];

        $channelRows = (clone $baseQuery)
            ->toBase()
            ->select('referrer_host', 'utm_source', 'utm_medium', DB::raw('count(*) as count'))
            ->groupBy('referrer_host', 'utm_source', 'utm_medium')
            ->get();

        foreach ($channelRows as $row) {
            $channel = $this->classifyChannel(
                $row->referrer_host,
                $row->utm_source,
                $row->utm_medium,
                $website->domain
            );
            $channelTotals[$channel] = ($channelTotals[$channel] ?? 0) + (int) $row->count;
        }

        $channels = collect($channelTotals)
            ->map(function (int $count, string $name) use ($totalPageviews) {
                return [
                    'name' => $name,
                    'count' => $count,
                    'percentage' => $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0,
                ];
            })
            ->sortByDesc('count')
            ->values();

        // Top Referrers
        $referrers = (clone $baseQuery)
            ->toBase()
            ->select('referrer_host', DB::raw('count(*) as count'))
            ->groupBy('referrer_host')
            ->orderByDesc('count')
            ->limit(12)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'domain' => $item->referrer_host ?: 'Direct / Bookmarks / Internal',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Geographic Distribution (Countries) - full names & map coverage
        $countries = (clone $baseQuery)
            ->toBase()
            ->select('country_code', DB::raw('count(*) as count'))
            ->groupBy('country_code')
            ->orderByDesc('count')
            ->limit(50)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;
                $code = $item->country_code ?: 'XX';

                return [
                    'code' => $code,
                    'name' => CountryHelper::name($code),
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Top Cities
        $cities = (clone $baseQuery)
            ->toBase()
            ->select('city', 'country_code', DB::raw('count(*) as count'))
            ->whereNotNull('city')
            ->groupBy('city', 'country_code')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'city' => $item->city,
                    'country_code' => $item->country_code ?: 'XX',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Device Types
        $devices = (clone $baseQuery)
            ->toBase()
            ->select('device_type', DB::raw('count(*) as count'))
            ->groupBy('device_type')
            ->orderByDesc('count')
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => ucfirst((string) $item->device_type),
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Browsers
        $browsers = (clone $baseQuery)
            ->toBase()
            ->select('browser', DB::raw('count(*) as count'))
            ->whereNotNull('browser')
            ->groupBy('browser')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => $item->browser,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Operating Systems
        $operatingSystems = (clone $baseQuery)
            ->toBase()
            ->select('os', DB::raw('count(*) as count'))
            ->whereNotNull('os')
            ->groupBy('os')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => $item->os,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Top Languages
        $languages = (clone $baseQuery)
            ->toBase()
            ->select('language_name', 'language', DB::raw('count(*) as count'))
            ->whereNotNull('language_name')
            ->groupBy('language_name', 'language')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => $item->language_name ?: $item->language,
                    'code' => $item->language ?: 'en',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // UTM Marketing Campaigns
        $utmCampaigns = (clone $baseQuery)
            ->toBase()
            ->select('utm_campaign', DB::raw('count(*) as count'))
            ->whereNotNull('utm_campaign')
            ->groupBy('utm_campaign')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => $item->utm_campaign,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // UTM Traffic Sources
        $utmSources = (clone $baseQuery)
            ->toBase()
            ->select('utm_source', DB::raw('count(*) as count'))
            ->whereNotNull('utm_source')
            ->groupBy('utm_source')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalPageviews) {
                $count = (int) $item->count;
                $pct = $totalPageviews > 0 ? round(($count / $totalPageviews) * 100, 1) : 0;

                return [
                    'name' => $item->utm_source,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Trend Chart Data
        $trendData = $this->buildTrendData($website, $timeframe, $startDate, $now);

        // Recent Pageviews Stream (limited to 15 rows)
        $recentPageviews = (clone $baseQuery)
            ->orderByDesc('created_at')
            ->limit(15)
            ->get()
            ->map(function (WebsitePageview $pv) {
                $code = $pv->country_code ?: 'XX';

                return [
                    'id' => $pv->id,
                    'pathname' => $pv->pathname,
                    'page_url' => $pv->page_url,
                    'referrer_host' => $pv->referrer_host ?: 'Direct',
                    'country_code' => $code,
                    'country_name' => CountryHelper::name($code),
                    'city' => $pv->city ?: 'Unknown',
                    'device_type' => $pv->device_type,
                    'browser' => $pv->browser ?: 'Unknown',
                    'os' => $pv->os ?: 'Unknown',
                    'screen_resolution' => $pv->screen_resolution,
                    'created_at' => $pv->created_at->diffForHumans(),
                    'created_at_exact' => $pv->created_at->toIso8601String(),
                ];
            });

        return Inertia::render('websites/analytics', [
            'website' => [
                'id' => $website->id,
                'name' => $website->name,
                'domain' => $website->domain,
                'tracking_token' => $website->tracking_token,
                'is_active' => (bool) $website->is_active,
                'created_at' => $website->created_at?->format('M d, Y') ?? '',
            ],
            'timeframe' => $timeframe,
            'metrics' => [
                'total_pageviews' => $totalPageviews,
                'unique_visitors' => $uniqueVisitors,
                'live_visitors' => $liveVisitors,
                'bounce_rate' => $bounceRate,
                'avg_pages_per_session' => $avgPagesPerSession,
                'top_page' => $topPages->first()['pathname'] ?? '/',
                'top_referrer' => $referrers->first()['domain'] ?? 'Direct',
                'top_country' => $countries->first()['code'] ?? 'XX',
            ],
            'trend_data' => $trendData,
            'top_pages' => $topPages,
            'referrers' => $referrers,
            'channels' => $channels,
            'countries' => $countries,
            'cities' => $cities,
            'devices' => $devices,
            'browsers' => $browsers,
            'operating_systems' => $operatingSystems,
            'languages' => $languages,
            'utm_campaigns' => $utmCampaigns,
            'utm_sources' => $utmSources,
            'recent_pageviews' => $recentPageviews,
            'app_url' => config('app.url') ?: url('/'),
        ]);
    }

    /**
     * Export raw pageview telemetry as CSV.
     */
    public function exportCsv(Request $request, TrackedWebsite $website): StreamedResponse
    {
        $this->authorizeWebsite($request, $website);

        $fileName = 'pageviews_'.preg_replace('/[^a-zA-Z0-9_-]/', '_', $website->domain).'_'.date('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($website) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                throw new \RuntimeException('Cannot open CSV output stream.');
            }

            fputcsv($handle, [
                'Recorded At',
                'Pathname',
                'Page URL',
                'Referrer Host',
                'UTM Source',
                'UTM Medium',
                'UTM Campaign',
                'Country Code',
                'City',
                'Language',
                'Device Type',
                'Browser',
                'OS',
                'Screen Resolution',
                'Session Hash',
            ]);

            $website->pageviews()->orderByDesc('created_at')->chunk(500, function ($pageviews) use ($handle) {
                foreach ($pageviews as $pv) {
                    fputcsv($handle, [
                        $pv->created_at->toIso8601String(),
                        $pv->pathname,
                        $pv->page_url,
                        $pv->referrer_host ?? 'Direct',
                        $pv->utm_source ?? '',
                        $pv->utm_medium ?? '',
                        $pv->utm_campaign ?? '',
                        $pv->country_code,
                        $pv->city ?? '',
                        $pv->language_name ?: ($pv->language ?? ''),
                        $pv->device_type,
                        $pv->browser ?? '',
                        $pv->os ?? '',
                        $pv->screen_resolution ?? '',
                        $pv->session_id,
                    ]);
                }
            });

            fclose($handle);
        }, $fileName, [
            'Content-Type' => 'text/csv',
        ]);
    }

    /**
     * Build time-series bucketed trend data for pageviews and unique visitors.
     *
     * @return array<int, array{label: string, pageviews: int, visitors: int}>
     */
    protected function buildTrendData(TrackedWebsite $website, string $timeframe, ?CarbonInterface $startDate, CarbonInterface $endDate): array
    {
        if ($timeframe === '24h') {
            // 24 Hourly buckets
            $buckets = [];
            for ($i = 23; $i >= 0; $i--) {
                $bucketTime = $endDate->copy()->subHours($i);
                $key = $bucketTime->format('Y-m-d H:00:00');
                $buckets[$key] = [
                    'label' => $bucketTime->format('H:00'),
                    'pageviews' => 0,
                    'visitors' => 0,
                ];
            }

            $dateExpr = "DATE_FORMAT(created_at, '%Y-%m-%d %H:00:00')";

            $results = $website->pageviews()
                ->where('created_at', '>=', $startDate)
                ->toBase()
                ->select(
                    DB::raw("{$dateExpr} as bucket"),
                    DB::raw('count(*) as pageviews'),
                    DB::raw('count(distinct session_id) as visitors')
                )
                ->groupBy('bucket')
                ->get();

            foreach ($results as $row) {
                if (isset($buckets[$row->bucket])) {
                    $buckets[$row->bucket]['pageviews'] = (int) $row->pageviews;
                    $buckets[$row->bucket]['visitors'] = (int) $row->visitors;
                }
            }

            return array_values($buckets);
        }

        // Daily buckets (7d, 30d, all)
        $daysCount = match ($timeframe) {
            '7d' => 7,
            '30d' => 30,
            default => 30,
        };

        $buckets = [];
        for ($i = $daysCount - 1; $i >= 0; $i--) {
            $bucketTime = $endDate->copy()->subDays($i);
            $key = $bucketTime->format('Y-m-d');
            $buckets[$key] = [
                'label' => $bucketTime->format('M d'),
                'pageviews' => 0,
                'visitors' => 0,
            ];
        }

        $dateExpr = "DATE_FORMAT(created_at, '%Y-%m-%d')";

        $query = $website->pageviews();
        if ($startDate) {
            $query->where('created_at', '>=', $startDate);
        }

        $results = $query
            ->toBase()
            ->select(
                DB::raw("{$dateExpr} as bucket"),
                DB::raw('count(*) as pageviews'),
                DB::raw('count(distinct session_id) as visitors')
            )
            ->groupBy('bucket')
            ->get();

        foreach ($results as $row) {
            if (isset($buckets[$row->bucket])) {
                $buckets[$row->bucket]['pageviews'] = (int) $row->pageviews;
                $buckets[$row->bucket]['visitors'] = (int) $row->visitors;
            }
        }

        return array_values($buckets);
    }

    /**
     * Format session duration in seconds into a readable label (e.g., 1m 24s or 42s).
     */
    protected function formatDuration(int $seconds): string
    {
        if ($seconds <= 0) {
            return '0s';
        }

        $hours = intdiv($seconds, 3600);
        $minutes = intdiv($seconds % 3600, 60);
        $remainingSeconds = $seconds % 60;

        if ($hours > 0) {
            return sprintf('%dh %dm %ds', $hours, $minutes, $remainingSeconds);
        }

        if ($minutes > 0) {
            return sprintf('%dm %ds', $minutes, $remainingSeconds);
        }

        return sprintf('%ds', $remainingSeconds);
    }

    /**
     * Classify a traffic source bucket into standard acquisition channels.
     */
    protected function classifyChannel(?string $referrerHost, ?string $utmSource, ?string $utmMedium, string $siteDomain): string
    {
        $host = strtolower(trim((string) $referrerHost));
        $source = strtolower(trim((string) $utmSource));
        $medium = strtolower(trim((string) $utmMedium));
        $normalizedSite = strtolower(preg_replace('/^www\./', '', trim($siteDomain)));

        $isInternal = $host !== '' && ($host === $normalizedSite || str_ends_with($host, '.'.$normalizedSite));
        $hasHost = $host !== '' && ! $isInternal;

        $searchEngines = [
            'google.', 'bing.', 'yahoo.', 'duckduckgo.', 'baidu.',
            'yandex.', 'ecosia.', 'search.brave.', 'ask.', 'aol.',
            'qwant.', 'startpage.', 'naver.',
        ];
        $socialDomains = [
            'facebook.', 'fb.', 'l.facebook.', 'm.facebook.', 'instagram.',
            'l.instagram.', 'twitter.', 'x.com', 't.co', 'linkedin.',
            'lnkd.in', 'youtube.', 'youtu.be', 'tiktok.', 'pinterest.',
            'reddit.', 'whatsapp.', 'wa.me', 't.me', 'telegram.',
            'snapchat.', 'threads.net', 'discord.',
        ];

        // Explicit UTM medium classification first
        if ($medium !== '') {
            if (in_array($medium, ['organic', 'organic_search', 'seo'], true)) {
                return 'Organic Search';
            }
            if (in_array($medium, ['social', 'social-media', 'social_media', 'sm', 'organic_social'], true)) {
                return 'Social';
            }
            if ($medium === 'referral') {
                return 'Referral';
            }
            if (in_array($medium, ['cpc', 'ppc', 'paid', 'paid_search', 'paid_social', 'display', 'email', 'affiliate'], true)) {
                return 'Others';
            }
        }

        if (! $hasHost) {
            if ($source === '' && $medium === '') {
                return 'Direct';
            }

            foreach ($searchEngines as $engine) {
                if (str_contains($source, rtrim($engine, '.'))) {
                    return 'Organic Search';
                }
            }
            foreach ($socialDomains as $social) {
                if (str_contains($source, rtrim($social, '.'))) {
                    return 'Social';
                }
            }

            return 'Unassigned';
        }

        foreach ($searchEngines as $engine) {
            if (str_contains($host, $engine)) {
                return 'Organic Search';
            }
        }

        foreach ($socialDomains as $social) {
            if (str_contains($host, $social)) {
                return 'Social';
            }
        }

        return 'Referral';
    }

    /**
     * Authorize that the authenticated user owns this tracked website.
     */
    protected function authorizeWebsite(Request $request, TrackedWebsite $website): void
    {
        if ($website->user_id !== $request->user()->id && ! $request->user()->isAdmin()) {
            abort(403, 'Unauthorized access to this tracked website telemetry.');
        }
    }
}
