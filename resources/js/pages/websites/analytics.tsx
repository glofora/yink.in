import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { CountryFlag } from '@/components/country-flag';
import { WorldMap } from '@/components/world-map';
import {
    TrackerScriptModal,
    type TrackedWebsiteItem,
} from '@/components/tracker-script-modal';
import { WebsiteHelpModal } from '@/components/website-help-modal';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import {
    ArrowLeft,
    Globe,
    ExternalLink,
    Code,
    Download,
    Eye,
    Users,
    Activity,
    Layers,
    Compass,
    Smartphone,
    Monitor,
    Tablet,
    Bot,
    Radio,
    FileText,
    Calendar,
    Clock,
    MapPin,
    BookOpen,
    Search,
    RefreshCw,
    Languages,
    Target,
    Copy,
    Check,
    PieChart,
} from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { toast } from 'sonner';

interface PageBreakdownItem {
    pathname: string;
    count: number;
    pageviews?: number;
    visitors: number;
    sessions?: number;
    engagement_rate?: number;
    session_duration?: string;
    percentage: number;
}

interface ReferrerBreakdownItem {
    domain: string;
    count: number;
    percentage: number;
}

interface ChannelBreakdownItem {
    name: string;
    count: number;
    percentage: number;
}

interface CountryBreakdownItem {
    code: string;
    name: string;
    count: number;
    percentage: number;
}

interface CityBreakdownItem {
    city: string;
    country_code: string;
    count: number;
    percentage: number;
}

interface DeviceBreakdownItem {
    name: string;
    count: number;
    percentage: number;
}

interface ItemBreakdown {
    name: string;
    count: number;
    percentage: number;
    code?: string;
}

interface RecentPageviewItem {
    id: number;
    pathname: string;
    page_url: string;
    referrer_host: string;
    country_code: string;
    country_name?: string;
    city: string;
    device_type: string;
    browser: string;
    os: string;
    screen_resolution?: string | null;
    created_at: string;
    created_at_exact: string;
}

interface TrendPoint {
    label: string;
    pageviews: number;
    visitors: number;
}

interface WebsiteAnalyticsProps {
    website: TrackedWebsiteItem;
    timeframe: '24h' | '7d' | '30d' | 'all';
    metrics: {
        total_pageviews: number;
        unique_visitors: number;
        live_visitors: number;
        bounce_rate: number;
        avg_pages_per_session: number;
        top_page: string;
        top_referrer: string;
        top_country: string;
    };
    trend_data: TrendPoint[];
    top_pages: PageBreakdownItem[];
    referrers: ReferrerBreakdownItem[];
    channels?: ChannelBreakdownItem[];
    countries: CountryBreakdownItem[];
    cities: CityBreakdownItem[];
    devices: DeviceBreakdownItem[];
    browsers: ItemBreakdown[];
    operating_systems: ItemBreakdown[];
    languages?: ItemBreakdown[];
    utm_campaigns?: ItemBreakdown[];
    utm_sources?: ItemBreakdown[];
    recent_pageviews: RecentPageviewItem[];
    app_url: string;
}

function getDeviceIcon(deviceType: string) {
    switch (deviceType?.toLowerCase()) {
        case 'mobile':
            return (
                <Smartphone className="h-3.5 w-3.5 shrink-0 text-cyan-500" />
            );
        case 'tablet':
            return <Tablet className="h-3.5 w-3.5 shrink-0 text-amber-500" />;
        case 'bot':
            return <Bot className="h-3.5 w-3.5 shrink-0 text-gray-500" />;
        default:
            return <Monitor className="h-3.5 w-3.5 shrink-0 text-indigo-500" />;
    }
}

export default function WebsiteAnalyticsPage({
    website,
    timeframe,
    metrics,
    trend_data,
    top_pages = [],
    referrers = [],
    channels = [],
    countries = [],
    cities = [],
    devices = [],
    browsers = [],
    operating_systems = [],
    languages = [],
    utm_campaigns = [],
    utm_sources = [],
    recent_pageviews = [],
    app_url,
}: WebsiteAnalyticsProps) {
    const [isScriptModalOpen, setIsScriptModalOpen] = useState(false);
    const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
    const [pageSearch, setPageSearch] = useState('');
    const [isLiveActive, setIsLiveActive] = useState(false);
    const [copiedPath, setCopiedPath] = useState<string | null>(null);

    // Live Auto-Refresh polling (every 15s when enabled)
    useEffect(() => {
        if (!isLiveActive) return;

        const interval = setInterval(() => {
            router.reload({
                only: [
                    'metrics',
                    'trend_data',
                    'recent_pageviews',
                    'top_pages',
                    'referrers',
                    'channels',
                ],
            });
        }, 15000);

        return () => clearInterval(interval);
    }, [isLiveActive]);

    const handleTimeframeChange = (tf: string) => {
        router.get(
            `/websites/${website.id}/analytics`,
            { timeframe: tf },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleCopyPath = (path: string) => {
        void navigator.clipboard.writeText(path);
        setCopiedPath(path);
        toast.success(`Copied ${path} to clipboard!`);
        setTimeout(() => setCopiedPath(null), 2000);
    };

    const hasAnyTraffic = metrics.total_pageviews > 0;

    // Filter top pages
    const filteredPages = top_pages.filter((p) =>
        p.pathname.toLowerCase().includes(pageSearch.toLowerCase()),
    );

    return (
        <>
            <Head title={`${website.name} Telemetry & Analytics - Yink.in`} />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Top Nav & Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <Link
                            href="/websites"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Back to All Websites</span>
                        </Link>

                        <div className="mt-2 flex flex-wrap items-center gap-2.5">
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                                    <Globe className="h-5 w-5" />
                                </div>
                                <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                                    {website.name}
                                </h1>
                            </div>
                            <Badge
                                variant="secondary"
                                className="bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-400"
                            >
                                Web Analytics
                            </Badge>
                            <Badge
                                variant={
                                    website.is_active ? 'default' : 'secondary'
                                }
                                className={
                                    website.is_active
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-amber-500/10 text-amber-600'
                                }
                            >
                                {website.is_active ? 'Active' : 'Paused'}
                            </Badge>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <a
                                href={`https://${website.domain}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-mono font-medium text-foreground hover:text-indigo-600 dark:hover:text-indigo-400"
                            >
                                <span>{website.domain}</span>
                                <ExternalLink className="h-3 w-3" />
                            </a>
                            <span>•</span>
                            <span>Created {website.created_at}</span>
                        </div>
                    </div>

                    {/* Action buttons, Live Polling & Timeframe Picker */}
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        {/* Live auto-refresh toggle */}
                        <Button
                            type="button"
                            variant={isLiveActive ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => {
                                setIsLiveActive(!isLiveActive);
                                if (!isLiveActive) {
                                    toast.success(
                                        'Live telemetry polling active (refreshes every 15s)',
                                    );
                                }
                            }}
                            className={`gap-1.5 text-xs ${
                                isLiveActive
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    : ''
                            }`}
                            title="Automatically refresh telemetry every 15 seconds"
                        >
                            <RefreshCw
                                className={`h-3.5 w-3.5 ${isLiveActive ? 'animate-spin' : ''}`}
                            />
                            <span>
                                Live {isLiveActive ? 'On' : 'Auto-Poll'}
                            </span>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsHelpModalOpen(true)}
                            className="gap-1.5 text-xs"
                            title="View Setup & Integration Guide"
                        >
                            <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                            <span>Guide</span>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setIsScriptModalOpen(true)}
                            className="gap-1.5 text-xs"
                        >
                            <Code className="h-3.5 w-3.5 text-indigo-500" />
                            <span>Tracker Script</span>
                        </Button>

                        <a
                            href={`/websites/${website.id}/export`}
                            className="inline-flex"
                        >
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="gap-1.5 text-xs"
                            >
                                <Download className="h-3.5 w-3.5 text-muted-foreground" />
                                <span>Export CSV</span>
                            </Button>
                        </a>

                        {/* Timeframe Buttons */}
                        <div
                            className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 shadow-2xs"
                            role="group"
                        >
                            {(['24h', '7d', '30d', 'all'] as const).map(
                                (tf) => (
                                    <button
                                        key={tf}
                                        type="button"
                                        onClick={() =>
                                            handleTimeframeChange(tf)
                                        }
                                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                                            timeframe === tf
                                                ? 'bg-background text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {tf === '24h'
                                            ? '24H'
                                            : tf === '7d'
                                              ? '7D'
                                              : tf === '30d'
                                                ? '30D'
                                                : 'All'}
                                    </button>
                                ),
                            )}
                        </div>
                    </div>
                </div>

                {/* 5 Summary Metric Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total Pageviews
                                </span>
                                <Eye className="h-4 w-4 text-indigo-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {formatNumber(metrics.total_pageviews)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Hits in selected timeframe
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Unique Visitors
                                </span>
                                <Users className="h-4 w-4 text-cyan-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {formatNumber(metrics.unique_visitors)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Daily hashed sessions
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Live Active (30m)
                                </span>
                                <span className="relative flex h-2 w-2">
                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
                                </span>
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 sm:text-3xl dark:text-emerald-400">
                                {formatNumber(metrics.live_visitors)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Active in last 30 mins
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Bounce Rate
                                </span>
                                <Activity className="h-4 w-4 text-amber-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {metrics.bounce_rate}%
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Single page sessions
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="col-span-2 border-border/70 shadow-2xs sm:col-span-1">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Views / Session
                                </span>
                                <Layers className="h-4 w-4 text-purple-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {metrics.avg_pages_per_session}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                Engagement depth
                            </span>
                        </CardContent>
                    </Card>
                </div>

                {/* Pageviews & Visitors Time-Series Area Chart */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="flex flex-col gap-1 pb-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="text-base font-bold sm:text-lg">
                                Pageviews & Visitors Over Time
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Visual telemetry volume trend for{' '}
                                {timeframe.toUpperCase()}
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                                <span className="text-muted-foreground">
                                    Pageviews
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
                                <span className="text-muted-foreground">
                                    Unique Visitors
                                </span>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-2">
                        {!hasAnyTraffic ? (
                            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
                                <Globe className="h-8 w-8 text-muted-foreground/60" />
                                <p className="mt-2 text-xs font-semibold text-foreground">
                                    No telemetry data recorded yet
                                </p>
                                <p className="max-w-xs text-[11px] text-muted-foreground">
                                    Install the snippet on your website to start
                                    streaming real-time visits.
                                </p>
                                <div className="mt-3 flex gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() =>
                                            setIsScriptModalOpen(true)
                                        }
                                        className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700"
                                    >
                                        <Code className="h-3.5 w-3.5" />
                                        <span>Get Tracker Snippet</span>
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsHelpModalOpen(true)}
                                        className="gap-1.5"
                                    >
                                        <BookOpen className="h-3.5 w-3.5" />
                                        <span>View Setup Guide</span>
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="h-64 w-full sm:h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart
                                        data={trend_data}
                                        margin={{
                                            top: 10,
                                            right: 10,
                                            left: -20,
                                            bottom: 0,
                                        }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="pageviewsGrad"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="#4f46e5"
                                                    stopOpacity={0.3}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="#4f46e5"
                                                    stopOpacity={0.0}
                                                />
                                            </linearGradient>
                                            <linearGradient
                                                id="visitorsGrad"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor="#06b6d4"
                                                    stopOpacity={0.3}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor="#06b6d4"
                                                    stopOpacity={0.0}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="currentColor"
                                            className="text-border/40"
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fontSize: 11,
                                                fill: 'currentColor',
                                            }}
                                            className="text-muted-foreground"
                                        />
                                        <YAxis
                                            tickLine={false}
                                            axisLine={false}
                                            allowDecimals={false}
                                            tick={{
                                                fontSize: 11,
                                                fill: 'currentColor',
                                            }}
                                            className="text-muted-foreground"
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor:
                                                    'var(--color-card)',
                                                borderColor:
                                                    'var(--color-border)',
                                                borderRadius: '0.5rem',
                                                fontSize: '0.75rem',
                                                boxShadow:
                                                    '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="pageviews"
                                            stroke="#4f46e5"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#pageviewsGrad)"
                                            name="Pageviews"
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="visitors"
                                            stroke="#06b6d4"
                                            strokeWidth={2}
                                            fillOpacity={1}
                                            fill="url(#visitorsGrad)"
                                            name="Unique Visitors"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Top 10 Pages (Full Width Table) */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <FileText className="h-4 w-4 text-indigo-500" />
                                <span>Top Pages (Top 10)</span>
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Most frequently visited paths with sessions,
                                engagement rate, and duration
                            </CardDescription>
                        </div>
                        {top_pages.length > 5 && (
                            <div className="relative w-full sm:w-56">
                                <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={pageSearch}
                                    onChange={(e) =>
                                        setPageSearch(e.target.value)
                                    }
                                    placeholder="Filter page path..."
                                    className="h-7.5 pl-8 text-xs"
                                />
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        {filteredPages.length === 0 ? (
                            <div className="p-6 text-center text-xs text-muted-foreground">
                                No pageview data recorded for this period.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        <tr>
                                            <th className="w-12 px-4 py-2.5 text-center">
                                                #
                                            </th>
                                            <th className="px-4 py-2.5">
                                                Page Path
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Pageviews
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Sessions
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Engagement Rate
                                            </th>
                                            <th className="px-4 py-2.5 text-right">
                                                Session Duration
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {filteredPages
                                            .slice(0, 10)
                                            .map((p, idx) => (
                                                <tr
                                                    key={`${p.pathname}-${idx}`}
                                                    className="group transition-colors hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3 text-center font-mono font-semibold text-muted-foreground">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="max-w-md px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className="truncate font-mono font-medium text-foreground"
                                                                title={
                                                                    p.pathname
                                                                }
                                                            >
                                                                {p.pathname}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleCopyPath(
                                                                        p.pathname,
                                                                    )
                                                                }
                                                                className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
                                                                title="Copy pathname"
                                                            >
                                                                {copiedPath ===
                                                                p.pathname ? (
                                                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                                                ) : (
                                                                    <Copy className="h-3.5 w-3.5" />
                                                                )}
                                                            </button>
                                                            <a
                                                                href={`https://${website.domain}${p.pathname}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground"
                                                                title="Open page in new tab"
                                                            >
                                                                <ExternalLink className="h-3.5 w-3.5" />
                                                            </a>
                                                        </div>
                                                        <div className="mt-1.5 h-1 w-full max-w-xs overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                                                                style={{
                                                                    width: `${Math.max(2, p.percentage)}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono font-semibold text-foreground">
                                                        {formatNumber(
                                                            p.pageviews ??
                                                                p.count,
                                                        )}{' '}
                                                        <span className="font-normal text-muted-foreground">
                                                            ({p.percentage}%)
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono font-medium text-foreground">
                                                        {formatNumber(
                                                            p.sessions ??
                                                                p.visitors,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <span className="inline-flex items-center rounded-md bg-emerald-500/10 px-2 py-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                                            {p.engagement_rate ??
                                                                0}
                                                            %
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-mono font-medium text-muted-foreground">
                                                        {p.session_duration ??
                                                            '0s'}
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Top Referrers & Visitors by Channels (Below Pageviews / Top Pages) */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Top Referrers Breakdown */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <Compass className="h-4 w-4 text-indigo-500" />
                                <span>Top Referrers</span>
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Traffic sources directing users to your site
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {referrers.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No external referrers recorded yet.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {referrers.map((ref, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between gap-3 p-3 text-xs transition-colors hover:bg-muted/30"
                                        >
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span
                                                        className="truncate font-mono font-medium text-foreground"
                                                        title={ref.domain}
                                                    >
                                                        {ref.domain}
                                                    </span>
                                                    <span className="shrink-0 font-semibold text-foreground">
                                                        {formatNumber(
                                                            ref.count,
                                                        )}{' '}
                                                        <span className="font-normal text-muted-foreground">
                                                            ({ref.percentage}%)
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-cyan-500 transition-all"
                                                        style={{
                                                            width: `${ref.percentage}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Visitors by Channels */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <PieChart className="h-4 w-4 text-emerald-500" />
                                <span>Visitors by Channels</span>
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Traffic acquisition grouped by channel category
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {channels.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No channel distribution recorded yet.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {channels.map((ch) => {
                                        const barColor =
                                            ch.name === 'Direct'
                                                ? 'bg-indigo-500'
                                                : ch.name === 'Organic Search'
                                                  ? 'bg-emerald-500'
                                                  : ch.name === 'Social'
                                                    ? 'bg-pink-500'
                                                    : ch.name === 'Referral'
                                                      ? 'bg-cyan-500'
                                                      : ch.name === 'Unassigned'
                                                        ? 'bg-amber-500'
                                                        : 'bg-slate-400';

                                        return (
                                            <div
                                                key={ch.name}
                                                className="flex items-center justify-between gap-3 p-3.5 text-xs transition-colors hover:bg-muted/30"
                                            >
                                                <div className="min-w-0 flex-1 space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={`h-2.5 w-2.5 shrink-0 rounded-full ${barColor}`}
                                                            />
                                                            <span className="font-semibold text-foreground">
                                                                {ch.name}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 font-mono">
                                                            <span className="text-muted-foreground">
                                                                {formatNumber(
                                                                    ch.count,
                                                                )}
                                                            </span>
                                                            <span className="min-w-[3.2rem] text-right font-bold text-foreground">
                                                                {ch.percentage}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                                                            style={{
                                                                width: `${ch.percentage > 0 ? Math.max(2, ch.percentage) : 0}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* World Map Geographic Heatmap (Google Analytics Style) */}
                {hasAnyTraffic && countries.length > 0 && (
                    <WorldMap
                        countries={countries}
                        totalClicks={metrics.total_pageviews}
                        unitLabel="views"
                    />
                )}

                {/* UTM Marketing Campaigns & Sources (if present) */}
                {(utm_campaigns.length > 0 || utm_sources.length > 0) && (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {/* UTM Campaigns */}
                        <Card className="border-border/70 shadow-2xs">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base font-bold">
                                    <Target className="h-4 w-4 text-pink-500" />
                                    <span>Marketing Campaigns (UTM)</span>
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Traffic tracked via utm_campaign query tags
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {utm_campaigns.length === 0 ? (
                                    <div className="p-6 text-center text-xs text-muted-foreground">
                                        No UTM campaigns recorded.
                                    </div>
                                ) : (
                                    <div className="divide-y divide-border/60">
                                        {utm_campaigns.map((c, idx) => (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between p-3 text-xs"
                                            >
                                                <span className="font-mono font-medium text-foreground">
                                                    {c.name}
                                                </span>
                                                <span className="font-semibold text-foreground">
                                                    {formatNumber(c.count)}{' '}
                                                    <span className="font-normal text-muted-foreground">
                                                        ({c.percentage}%)
                                                    </span>
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* UTM Sources */}
                        <Card className="border-border/70 shadow-2xs">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base font-bold">
                                    <Radio className="h-4 w-4 text-emerald-500" />
                                    <span>Campaign Sources (utm_source)</span>
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Traffic origins tagged with utm_source
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {utm_sources.length === 0 ? (
                                    <div className="p-6 text-center text-xs text-muted-foreground">
                                        No UTM sources recorded.
                                    </div>
                                ) : (
                                    <div className="divide-y divide-border/60">
                                        {utm_sources.map((s, idx) => (
                                            <div
                                                key={idx}
                                                className="flex items-center justify-between p-3 text-xs"
                                            >
                                                <span className="font-mono font-medium text-foreground">
                                                    {s.name}
                                                </span>
                                                <span className="font-semibold text-foreground">
                                                    {formatNumber(s.count)}{' '}
                                                    <span className="font-normal text-muted-foreground">
                                                        ({s.percentage}%)
                                                    </span>
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}

                {/* Countries, Devices, Browsers, Languages 4-Col Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {/* Countries */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <Globe className="h-4 w-4 text-indigo-500" />
                                <span>Countries</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {countries.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No geographic data.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {countries.slice(0, 8).map((c, idx) => (
                                        <div
                                            key={c.code + idx}
                                            className="flex items-center justify-between gap-2 p-3 text-xs"
                                        >
                                            <div className="flex min-w-0 items-center gap-2">
                                                <CountryFlag
                                                    code={c.code}
                                                    name={c.name}
                                                    className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                                />
                                                <span className="truncate font-medium text-foreground">
                                                    {c.name}
                                                </span>
                                            </div>
                                            <span className="shrink-0 font-semibold text-foreground">
                                                {formatNumber(c.count)}{' '}
                                                <span className="font-normal text-muted-foreground">
                                                    ({c.percentage}%)
                                                </span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Devices */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <Monitor className="h-4 w-4 text-cyan-500" />
                                <span>Devices</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {devices.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No device data.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {devices.map((d, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-3 text-xs"
                                        >
                                            <div className="flex items-center gap-2">
                                                {getDeviceIcon(d.name)}
                                                <span className="font-medium text-foreground">
                                                    {d.name}
                                                </span>
                                            </div>
                                            <span className="font-semibold text-foreground">
                                                {formatNumber(d.count)}{' '}
                                                <span className="font-normal text-muted-foreground">
                                                    ({d.percentage}%)
                                                </span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Browsers */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <Radio className="h-4 w-4 text-purple-500" />
                                <span>Browsers</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {browsers.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No browser data.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {browsers.slice(0, 6).map((b, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-3 text-xs"
                                        >
                                            <span className="truncate font-medium text-foreground">
                                                {b.name}
                                            </span>
                                            <span className="font-semibold text-foreground">
                                                {formatNumber(b.count)}{' '}
                                                <span className="font-normal text-muted-foreground">
                                                    ({b.percentage}%)
                                                </span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Languages */}
                    <Card className="border-border/70 shadow-2xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-bold">
                                <Languages className="h-4 w-4 text-amber-500" />
                                <span>Languages</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {languages.length === 0 ? (
                                <div className="p-6 text-center text-xs text-muted-foreground">
                                    No language data.
                                </div>
                            ) : (
                                <div className="divide-y divide-border/60">
                                    {languages.slice(0, 6).map((l, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center justify-between p-3 text-xs"
                                        >
                                            <span className="truncate font-medium text-foreground">
                                                {l.name}
                                            </span>
                                            <span className="font-semibold text-foreground">
                                                {formatNumber(l.count)}{' '}
                                                <span className="font-normal text-muted-foreground">
                                                    ({l.percentage}%)
                                                </span>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Live Recent Pageviews Feed */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-bold">
                            <Activity className="h-4 w-4 text-emerald-500" />
                            <span>Recent Pageview Stream (Latest 15)</span>
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Live telemetry feed of the most recent page visits
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {recent_pageviews.length === 0 ? (
                            <div className="p-8 text-center text-xs text-muted-foreground">
                                No pageviews recorded yet. Once the script is
                                embedded, hits will stream here in real time.
                            </div>
                        ) : (
                            <div className="divide-y divide-border/60 overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                        <tr>
                                            <th className="w-10 px-3.5 py-2.5 text-center">
                                                #
                                            </th>
                                            <th className="px-3.5 py-2.5">
                                                Page Path
                                            </th>
                                            <th className="px-3.5 py-2.5">
                                                Country / City
                                            </th>
                                            <th className="px-3.5 py-2.5">
                                                Device & Browser
                                            </th>
                                            <th className="px-3.5 py-2.5">
                                                Referrer
                                            </th>
                                            <th className="px-3.5 py-2.5 text-right">
                                                Time
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {recent_pageviews
                                            .slice(0, 15)
                                            .map((hit, idx) => (
                                                <tr
                                                    key={hit.id}
                                                    className="transition-colors hover:bg-muted/20"
                                                >
                                                    <td className="px-3.5 py-2.5 text-center font-mono font-semibold text-muted-foreground">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="px-3.5 py-2.5 font-mono font-medium text-foreground">
                                                        {hit.pathname}
                                                    </td>
                                                    <td className="px-3.5 py-2.5">
                                                        <div className="flex items-center gap-2">
                                                            <CountryFlag
                                                                code={
                                                                    hit.country_code
                                                                }
                                                                name={
                                                                    hit.country_name ||
                                                                    hit.country_code
                                                                }
                                                                className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                                            />
                                                            <span className="text-muted-foreground">
                                                                {hit.city !==
                                                                'Unknown'
                                                                    ? `${hit.city}, `
                                                                    : ''}
                                                                {hit.country_name ||
                                                                    hit.country_code}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3.5 py-2.5">
                                                        <div className="flex items-center gap-1.5">
                                                            {getDeviceIcon(
                                                                hit.device_type,
                                                            )}
                                                            <span className="text-muted-foreground">
                                                                {hit.browser} •{' '}
                                                                {hit.os}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-3.5 py-2.5 font-mono text-muted-foreground">
                                                        {hit.referrer_host}
                                                    </td>
                                                    <td className="px-3.5 py-2.5 text-right font-medium text-muted-foreground">
                                                        {hit.created_at}
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Tracker Script Snippet Modal */}
            <TrackerScriptModal
                website={website}
                isOpen={isScriptModalOpen}
                onClose={() => setIsScriptModalOpen(false)}
                appUrl={app_url}
            />

            {/* Setup & Integration Guide Modal */}
            <WebsiteHelpModal
                isOpen={isHelpModalOpen}
                onClose={() => setIsHelpModalOpen(false)}
                appUrl={app_url}
            />
        </>
    );
}

WebsiteAnalyticsPage.layout = {
    breadcrumbs: [
        { title: 'Analytics', href: '/websites' },
        { title: 'Website Telemetry', href: '#' },
    ],
};
