<?php

namespace App\Http\Controllers;

use App\Models\Click;
use App\Models\Link;
use App\Services\QrCodeService;
use App\Support\CountryHelper;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Carbon\CarbonPeriod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsController extends Controller
{
    public function __construct(
        protected QrCodeService $qrCodeService
    ) {}

    /**
     * Display detailed analytics for a link.
     */
    public function show(Request $request, Link $link): InertiaResponse
    {
        if ($link->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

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

        $payload = $this->compileAnalyticsPayload($link->clicks(), $timeframe, $startDate, $now);

        // Generate dynamic QR preview Data URI for this link
        $qrDataUri = $this->qrCodeService->generateDataUri($link->short_url, 300);

        return Inertia::render('analytics/show', array_merge($payload, [
            'link' => $link,
            'qr_preview' => $qrDataUri,
        ]));
    }

    /**
     * Display detailed aggregate analytics for a specific tag across all tagged short links.
     */
    public function showTagAnalytics(Request $request, string $tag): InertiaResponse
    {
        $user = $request->user();
        $tagModel = $user->tags()
            ->where('name', $tag)
            ->orWhere('id', is_numeric($tag) ? (int) $tag : 0)
            ->first();

        if (! $tagModel) {
            abort(404, 'Tag not found.');
        }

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

        $baseTaggedLinksQuery = $tagModel->links()
            ->where('links.user_id', $user->id);

        $totalLinksCount = (clone $baseTaggedLinksQuery)->count();
        $linkIds = (clone $baseTaggedLinksQuery)->pluck('links.id');
        $clicksBaseQuery = Click::whereIn('link_id', $linkIds);

        $payload = $this->compileAnalyticsPayload($clicksBaseQuery, $timeframe, $startDate, $now);

        // Fetch just the 5 most recent short links for this tag
        $recentTaggedLinks = (clone $baseTaggedLinksQuery)
            ->withCount('clicks')
            ->orderByDesc('created_at')
            ->take(5)
            ->get();

        return Inertia::render('analytics/tag', array_merge($payload, [
            'tag' => $tagModel,
            'tagged_links' => $recentTaggedLinks,
            'total_tagged_links_count' => $totalLinksCount,
            'metrics' => array_merge($payload['metrics'], [
                'total_links' => $totalLinksCount,
            ]),
        ]));
    }

    /**
     * Export raw click analytics stream as CSV for a tag.
     */
    public function exportTagCsv(Request $request, string $tag): StreamedResponse
    {
        $user = $request->user();
        $tagModel = $user->tags()
            ->where('name', $tag)
            ->orWhere('id', is_numeric($tag) ? (int) $tag : 0)
            ->firstOrFail();

        $linkIds = $tagModel->links()->where('links.user_id', $user->id)->pluck('links.id');
        $fileName = 'tag_clicks_'.preg_replace('/[^a-zA-Z0-9_-]/', '_', $tagModel->name).'_'.date('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($linkIds) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                throw new \RuntimeException('Cannot open CSV output stream.');
            }

            fputcsv($handle, [
                'Clicked At',
                'Link Code',
                'Original URL',
                'Country Code',
                'Country Name',
                'City',
                'Region',
                'Channel',
                'Referrer Domain',
                'UTM Source',
                'UTM Medium',
                'UTM Campaign',
                'Device Type',
                'Device Brand',
                'Browser',
                'Browser Version',
                'OS',
                'OS Version',
                'Language',
                'Screen Resolution',
                'Anonymized IP Hash',
            ]);

            Click::whereIn('link_id', $linkIds)->with('link')->orderByDesc('clicked_at')->chunk(500, function ($clicks) use ($handle) {
                foreach ($clicks as $c) {
                    fputcsv($handle, [
                        $c->clicked_at->toIso8601String(),
                        $c->link?->display_code ?? '',
                        $c->link?->original_url ?? '',
                        $c->country_code,
                        $c->country_name ?? '',
                        $c->city ?? '',
                        $c->region ?? '',
                        $c->channel ?? 'Direct',
                        $c->referrer_domain ?? '',
                        $c->utm_source ?? '',
                        $c->utm_medium ?? '',
                        $c->utm_campaign ?? '',
                        $c->device_type,
                        $c->device_brand ?? '',
                        $c->browser ?? '',
                        $c->browser_version ?? '',
                        $c->os ?? '',
                        $c->os_version ?? '',
                        $c->language_name ?: $c->language ?? '',
                        $c->screen_resolution ?? '',
                        $c->ip_hash,
                    ]);
                }
            });

            fclose($handle);
        }, $fileName, [
            'Content-Type' => 'text/csv',
        ]);
    }

    /**
     * Compile comprehensive analytics metrics from a clicks query builder.
     *
     * @param  Builder<Click>|HasMany<Click, Link>  $clicksBaseQuery
     * @return array<string, mixed>
     */
    protected function compileAnalyticsPayload($clicksBaseQuery, string $timeframe, ?CarbonInterface $startDate, CarbonInterface $now): array
    {
        $query = (clone $clicksBaseQuery);
        if ($startDate) {
            $query->where('clicked_at', '>=', $startDate);
        }

        // Metrics
        $totalClicks = (clone $query)->count();
        $uniqueVisitors = (clone $query)->distinct('ip_hash')->count('ip_hash');

        // Top Referrer
        $topReferrerRow = (clone $query)
            ->toBase()
            ->select('referrer_domain', DB::raw('count(*) as count'))
            ->groupBy('referrer_domain')
            ->orderByDesc('count')
            ->first();

        $topReferrer = $topReferrerRow ? [
            'domain' => $topReferrerRow->referrer_domain ?: 'Direct / Email / SMS',
            'count' => (int) $topReferrerRow->count,
        ] : null;

        // Top Country
        $topCountryRow = (clone $query)
            ->toBase()
            ->select('country_code', 'country_name', DB::raw('count(*) as count'))
            ->where('country_code', '!=', 'XX')
            ->groupBy('country_code', 'country_name')
            ->orderByDesc('count')
            ->first();

        $topCountry = $topCountryRow ? [
            'code' => $topCountryRow->country_code ?: 'XX',
            'name' => $topCountryRow->country_name ?: CountryHelper::name($topCountryRow->country_code),
            'count' => (int) $topCountryRow->count,
        ] : null;

        // Top Marketing Acquisition Channel
        $topChannelRow = (clone $query)
            ->toBase()
            ->select('channel', DB::raw('count(*) as count'))
            ->groupBy('channel')
            ->orderByDesc('count')
            ->first();

        $topChannel = $topChannelRow ? [
            'name' => $topChannelRow->channel ?: 'Direct',
            'count' => (int) $topChannelRow->count,
        ] : null;

        // Top Language
        $topLangRow = (clone $query)
            ->toBase()
            ->select('language_name', 'language', DB::raw('count(*) as count'))
            ->whereNotNull('language_name')
            ->groupBy('language_name', 'language')
            ->orderByDesc('count')
            ->first();

        $topLanguage = $topLangRow ? [
            'name' => $topLangRow->language_name ?: $topLangRow->language,
            'code' => $topLangRow->language,
            'count' => (int) $topLangRow->count,
        ] : null;

        // Trend Chart data
        $trendData = $this->buildTrendData($clicksBaseQuery, $timeframe, $startDate, $now);

        // Marketing Acquisition Channels Breakdown
        $channels = (clone $query)
            ->toBase()
            ->select('channel', DB::raw('count(*) as count'))
            ->groupBy('channel')
            ->orderByDesc('count')
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'name' => $item->channel ?: 'Direct',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Referrer Breakdown
        $referrers = (clone $query)
            ->toBase()
            ->select('referrer_domain', DB::raw('count(*) as count'))
            ->groupBy('referrer_domain')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'domain' => $item->referrer_domain ?: 'Direct / Search / Other',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Geographic Distribution (Countries)
        $countries = (clone $query)
            ->toBase()
            ->select('country_code', 'country_name', DB::raw('count(*) as count'))
            ->groupBy('country_code', 'country_name')
            ->orderByDesc('count')
            ->limit(15)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                $code = $item->country_code ?: 'XX';

                return [
                    'code' => $code,
                    'name' => $item->country_name ?: CountryHelper::name($code),
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Top Cities
        $cities = (clone $query)
            ->toBase()
            ->select('city', 'country_code', DB::raw('count(*) as count'))
            ->whereNotNull('city')
            ->groupBy('city', 'country_code')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'city' => $item->city,
                    'country_code' => $item->country_code ?: 'XX',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Top Languages
        $languages = (clone $query)
            ->toBase()
            ->select('language_name', 'language', DB::raw('count(*) as count'))
            ->whereNotNull('language_name')
            ->groupBy('language_name', 'language')
            ->orderByDesc('count')
            ->limit(8)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'name' => $item->language_name ?: $item->language,
                    'code' => $item->language ?: 'en',
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // UTM Marketing Campaigns
        $utmCampaigns = (clone $query)
            ->toBase()
            ->select('utm_campaign', DB::raw('count(*) as count'))
            ->whereNotNull('utm_campaign')
            ->groupBy('utm_campaign')
            ->orderByDesc('count')
            ->limit(6)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'name' => $item->utm_campaign,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // UTM Sources
        $utmSources = (clone $query)
            ->toBase()
            ->select('utm_source', DB::raw('count(*) as count'))
            ->whereNotNull('utm_source')
            ->groupBy('utm_source')
            ->orderByDesc('count')
            ->limit(6)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'name' => $item->utm_source,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Devices
        $deviceTypes = (clone $query)
            ->toBase()
            ->select('device_type', DB::raw('count(*) as count'))
            ->groupBy('device_type')
            ->orderByDesc('count')
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;

                return [
                    'name' => ucfirst($item->device_type),
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Browsers with Versions
        $browsers = (clone $query)
            ->toBase()
            ->select('browser', 'browser_version', DB::raw('count(*) as count'))
            ->whereNotNull('browser')
            ->groupBy('browser', 'browser_version')
            ->orderByDesc('count')
            ->limit(6)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;
                $label = $item->browser.($item->browser_version ? ' '.explode('.', $item->browser_version)[0] : '');

                return [
                    'name' => $label,
                    'browser' => $item->browser,
                    'version' => $item->browser_version,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Operating Systems with Versions
        $operatingSystems = (clone $query)
            ->toBase()
            ->select('os', 'os_version', DB::raw('count(*) as count'))
            ->whereNotNull('os')
            ->groupBy('os', 'os_version')
            ->orderByDesc('count')
            ->limit(6)
            ->get()
            ->map(function ($item) use ($totalClicks) {
                $count = (int) $item->count;
                $pct = $totalClicks > 0 ? round(($count / $totalClicks) * 100, 1) : 0;
                $label = $item->os.($item->os_version ? ' '.explode('.', $item->os_version)[0] : '');

                return [
                    'name' => $label,
                    'os' => $item->os,
                    'version' => $item->os_version,
                    'count' => $count,
                    'percentage' => $pct,
                ];
            });

        // Recent Click Stream (Live real-time feed preview)
        $recentClicks = (clone $query)
            ->orderByDesc('clicked_at')
            ->limit(10)
            ->get()
            ->map(function ($click) {
                $code = $click->country_code ?: 'XX';

                return [
                    'id' => $click->id,
                    'country_code' => $code,
                    'country_name' => $click->country_name ?: CountryHelper::name($code),
                    'city' => $click->city ?: 'Unknown',
                    'channel' => $click->channel ?: 'Direct',
                    'device_type' => $click->device_type,
                    'device_brand' => $click->device_brand,
                    'browser' => $click->browser.($click->browser_version ? ' '.explode('.', $click->browser_version)[0] : ''),
                    'os' => $click->os.($click->os_version ? ' '.explode('.', $click->os_version)[0] : ''),
                    'language' => $click->language_name ?: $click->language,
                    'screen_resolution' => $click->screen_resolution,
                    'referrer' => $click->referrer_domain ?: 'Direct',
                    'ip_preview' => substr($click->ip_hash, 0, 8).'...',
                    'clicked_at' => $click->clicked_at->diffForHumans(),
                    'clicked_at_exact' => $click->clicked_at->toIso8601String(),
                ];
            });

        return [
            'timeframe' => $timeframe,
            'metrics' => [
                'total_clicks' => $totalClicks,
                'unique_visitors' => $uniqueVisitors,
                'top_referrer' => $topReferrer,
                'top_country' => $topCountry,
                'top_channel' => $topChannel,
                'top_language' => $topLanguage,
            ],
            'trend_data' => $trendData,
            'channels' => $channels,
            'referrers' => $referrers,
            'countries' => $countries,
            'cities' => $cities,
            'languages' => $languages,
            'utm_campaigns' => $utmCampaigns,
            'utm_sources' => $utmSources,
            'devices' => $deviceTypes,
            'browsers' => $browsers,
            'operating_systems' => $operatingSystems,
            'recent_clicks' => $recentClicks,
        ];
    }

    /**
     * Export raw click analytics stream as CSV.
     */
    public function exportCsv(Request $request, Link $link): StreamedResponse
    {
        if ($link->user_id !== $request->user()->id) {
            abort(403, 'Unauthorized');
        }

        $fileName = 'clicks_'.($link->custom_slug ?: $link->short_code).'_'.date('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($link) {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                throw new \RuntimeException('Cannot open CSV output stream.');
            }

            fputcsv($handle, [
                'Timestamp (UTC)',
                'Country Code',
                'Country Name',
                'City',
                'Region',
                'Channel',
                'Referrer Domain',
                'UTM Source',
                'UTM Medium',
                'UTM Campaign',
                'Device Type',
                'Device Brand',
                'Browser',
                'Browser Version',
                'OS',
                'OS Version',
                'Language',
                'Screen Resolution',
                'Anonymized IP Hash',
            ]);

            $link->clicks()->orderByDesc('clicked_at')->chunk(500, function ($clicks) use ($handle) {
                foreach ($clicks as $c) {
                    fputcsv($handle, [
                        $c->clicked_at->toIso8601String(),
                        $c->country_code,
                        $c->country_name ?? '',
                        $c->city ?? '',
                        $c->region ?? '',
                        $c->channel ?? 'Direct',
                        $c->referrer_domain ?? '',
                        $c->utm_source ?? '',
                        $c->utm_medium ?? '',
                        $c->utm_campaign ?? '',
                        $c->device_type,
                        $c->device_brand ?? '',
                        $c->browser ?? '',
                        $c->browser_version ?? '',
                        $c->os ?? '',
                        $c->os_version ?? '',
                        $c->language_name ?: $c->language ?? '',
                        $c->screen_resolution ?? '',
                        $c->ip_hash,
                    ]);
                }
            });

            fclose($handle);
        }, $fileName, [
            'Content-Type' => 'text/csv',
        ]);
    }

    /**
     * Build time-series bucketed trend data from a clicks query builder.
     *
     * @param  Builder<Click>|HasMany<Click, Link>  $clicksBaseQuery
     * @return array<int, array{label: string, clicks: int}>
     */
    protected function buildTrendData($clicksBaseQuery, string $timeframe, ?CarbonInterface $startDate, CarbonInterface $endDate): array
    {
        $driver = DB::connection()->getDriverName();

        if ($timeframe === '24h') {
            // 24 Hourly buckets
            $buckets = [];
            for ($i = 23; $i >= 0; $i--) {
                $bucketTime = $endDate->copy()->subHours($i);
                $key = $bucketTime->format('Y-m-d H:00:00');
                $buckets[$key] = [
                    'label' => $bucketTime->format('H:00'),
                    'clicks' => 0,
                ];
            }

            $dateExpr = $driver === 'sqlite'
                ? "strftime('%Y-%m-%d %H:00:00', clicked_at)"
                : "DATE_FORMAT(clicked_at, '%Y-%m-%d %H:00:00')";

            $results = (clone $clicksBaseQuery)
                ->where('clicked_at', '>=', $startDate)
                ->toBase()
                ->select(DB::raw("{$dateExpr} as bucket"), DB::raw('count(*) as count'))
                ->groupBy('bucket')
                ->get();

            foreach ($results as $row) {
                if (isset($buckets[$row->bucket])) {
                    $buckets[$row->bucket]['clicks'] = (int) $row->count;
                }
            }

            return array_values($buckets);
        }

        // Daily buckets for 7d, 30d, or all
        $minDate = (clone $clicksBaseQuery)->min('clicked_at');
        $start = $startDate ?: ($minDate ? Carbon::parse($minDate)->startOfDay() : $endDate->copy()->subDays(7)->startOfDay());
        $period = CarbonPeriod::create($start, '1 day', $endDate);

        $buckets = [];
        foreach ($period as $date) {
            $key = $date->format('Y-m-d');
            $buckets[$key] = [
                'label' => $date->format('M d'),
                'clicks' => 0,
            ];
        }

        $query = (clone $clicksBaseQuery);
        if ($startDate) {
            $query->where('clicked_at', '>=', $startDate);
        }

        $dateExpr = $driver === 'sqlite'
            ? "strftime('%Y-%m-%d', clicked_at)"
            : 'DATE(clicked_at)';

        $results = $query
            ->toBase()
            ->select(DB::raw("{$dateExpr} as bucket"), DB::raw('count(*) as count'))
            ->groupBy('bucket')
            ->get();

        foreach ($results as $row) {
            if (isset($buckets[$row->bucket])) {
                $buckets[$row->bucket]['clicks'] = (int) $row->count;
            }
        }

        return array_values($buckets);
    }
}
