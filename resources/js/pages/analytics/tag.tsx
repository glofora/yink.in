import React, { useState } from 'react';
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
import { WorldMap } from '@/components/world-map';
import { toast } from 'sonner';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts';
import {
    ArrowLeft,
    Copy,
    Check,
    ExternalLink,
    MousePointerClick,
    Users,
    Globe,
    Compass,
    Smartphone,
    Monitor,
    Tablet,
    Bot,
    Calendar,
    Share2,
    TrendingUp,
    Radio,
    Languages,
    MapPin,
    Target,
    Search,
    Mail,
    Laptop,
    Download,
    Tag,
    Link2,
    BarChart3,
    Sparkles,
} from 'lucide-react';
import type {
    LinkItem,
    MetricCardData,
    TrendDataPoint,
    ChannelItem,
    ReferrerItem,
    CountryItem,
    CityItem,
    LanguageItem,
    UtmItem,
    DeviceItem,
    BrowserItem,
    OsItem,
    RecentClickItem,
    TagItem,
} from '@/types';
import { truncateUrl, formatNumber, formatDate } from '@/lib/format';
import { CountryFlag } from '@/components/country-flag';

interface TagAnalyticsProps {
    tag: TagItem;
    timeframe: '24h' | '7d' | '30d' | 'all';
    metrics: MetricCardData & { total_links?: number };
    trend_data?: TrendDataPoint[];
    channels?: ChannelItem[];
    referrers?: ReferrerItem[];
    countries?: CountryItem[];
    cities?: CityItem[];
    languages?: LanguageItem[];
    utm_campaigns?: UtmItem[];
    utm_sources?: UtmItem[];
    devices?: DeviceItem[];
    browsers?: BrowserItem[];
    operating_systems?: OsItem[];
    recent_clicks?: RecentClickItem[];
    tagged_links?: LinkItem[];
    total_tagged_links_count?: number;
}

const DEVICE_COLORS: Record<string, string> = {
    Desktop: '#4f46e5',
    Mobile: '#06b6d4',
    Tablet: '#f59e0b',
    Bot: '#6b7280',
};

const CHANNEL_COLORS: Record<string, { bg: string; text: string; icon: any }> =
    {
        Social: {
            bg: 'bg-pink-500/10 dark:bg-pink-500/20',
            text: 'text-pink-600 dark:text-pink-400 border-pink-500/30',
            icon: Share2,
        },
        Search: {
            bg: 'bg-emerald-500/10 dark:bg-emerald-500/20',
            text: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
            icon: Search,
        },
        Direct: {
            bg: 'bg-blue-500/10 dark:bg-blue-500/20',
            text: 'text-blue-600 dark:text-blue-400 border-blue-500/30',
            icon: Radio,
        },
        Email: {
            bg: 'bg-amber-500/10 dark:bg-amber-500/20',
            text: 'text-amber-600 dark:text-amber-400 border-amber-500/30',
            icon: Mail,
        },
        Referral: {
            bg: 'bg-purple-500/10 dark:bg-purple-500/20',
            text: 'text-purple-600 dark:text-purple-400 border-purple-500/30',
            icon: Compass,
        },
    };

export default function TagAnalyticsPage({
    tag,
    timeframe,
    metrics,
    trend_data = [],
    channels = [],
    referrers = [],
    countries = [],
    cities = [],
    languages = [],
    utm_campaigns = [],
    utm_sources = [],
    devices = [],
    browsers = [],
    operating_systems = [],
    recent_clicks = [],
    tagged_links = [],
    total_tagged_links_count,
}: TagAnalyticsProps) {
    const [copiedId, setCopiedId] = useState<number | null>(null);

    const handleCopy = (link: LinkItem) => {
        void navigator.clipboard.writeText(link.short_url);
        setCopiedId(link.id);
        toast.success('Short link copied to clipboard!');
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleShare = async (link: LinkItem) => {
        const shareData = {
            title: link.title || link.custom_slug || link.short_code,
            text: `Short link for ${link.title || link.custom_slug || link.short_code}: ${link.short_url}`,
            url: link.short_url,
        };

        if (
            typeof navigator !== 'undefined' &&
            navigator.share &&
            navigator.canShare &&
            navigator.canShare(shareData)
        ) {
            try {
                await navigator.share(shareData);
            } catch (err: any) {
                if (err.name !== 'AbortError') {
                    handleCopy(link);
                }
            }
        } else {
            handleCopy(link);
        }
    };

    const handleTimeframeChange = (tf: string) => {
        router.get(
            `/analytics/tags/${encodeURIComponent(tag.name)}`,
            { timeframe: tf },
            { preserveState: true, preserveScroll: true },
        );
    };

    const hasAnyClicks = metrics.total_clicks > 0;

    return (
        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
            <Head title={`#${tag.name} Tag Analytics - Yink.in`} />

            {/* Top Navigation & Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link
                        href={`/links?tag=${encodeURIComponent(tag.name)}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back to Links filtered by #{tag.name}</span>
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                                <Tag className="h-5 w-5" />
                            </div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                                #{tag.name}
                            </h1>
                        </div>
                        <Badge
                            variant="secondary"
                            className="bg-indigo-500/10 font-semibold text-indigo-600 dark:text-indigo-400"
                        >
                            Tag Analytics
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                            {tagged_links.length} Short Links
                        </Badge>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={`/links?tag=${encodeURIComponent(tag.name)}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Filter in Links List</span>
                    </Link>

                    <a
                        href={`/analytics/tags/${encodeURIComponent(tag.name)}/export`}
                        download
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export CSV</span>
                    </a>
                </div>
            </div>

            {/* Timeframe Selector Pill Tabs */}
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Timeframe:</span>
                </div>
                <div className="inline-flex rounded-lg border border-border/70 bg-muted/40 p-1">
                    {(['24h', '7d', '30d', 'all'] as const).map((tf) => (
                        <button
                            key={tf}
                            type="button"
                            onClick={() => handleTimeframeChange(tf)}
                            className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                                timeframe === tf
                                    ? 'bg-background text-foreground shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {tf === '24h' && '24 Hours'}
                            {tf === '7d' && '7 Days'}
                            {tf === '30d' && '30 Days'}
                            {tf === 'all' && 'All Time'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Top 4 Key Performance Metric Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {/* 1. Total Clicks */}
                <Card className="border-border/70 shadow-2xs">
                    <CardContent className="p-4 sm:p-5">
                        <div className="flex items-center justify-between text-muted-foreground">
                            <span className="text-xs font-medium">
                                Total Clicks
                            </span>
                            <MousePointerClick className="h-4 w-4 text-emerald-500" />
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">
                            {formatNumber(metrics.total_clicks)}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Across all {tagged_links.length} tagged links
                        </p>
                    </CardContent>
                </Card>

                {/* 2. Unique Visitors */}
                <Card className="border-border/70 shadow-2xs">
                    <CardContent className="p-4 sm:p-5">
                        <div className="flex items-center justify-between text-muted-foreground">
                            <span className="text-xs font-medium">
                                Unique Visitors
                            </span>
                            <Users className="h-4 w-4 text-indigo-500" />
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">
                            {formatNumber(metrics.unique_visitors)}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Distinct IP engagements
                        </p>
                    </CardContent>
                </Card>

                {/* 3. Total Tagged Links */}
                <Card className="border-border/70 shadow-2xs">
                    <CardContent className="p-4 sm:p-5">
                        <div className="flex items-center justify-between text-muted-foreground">
                            <span className="text-xs font-medium">
                                Tagged Links
                            </span>
                            <Link2 className="h-4 w-4 text-sky-500" />
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">
                            {formatNumber(tagged_links.length)}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                            Short links assigned #{tag.name}
                        </p>
                    </CardContent>
                </Card>

                {/* 4. Top Country / Top Channel */}
                <Card className="border-border/70 shadow-2xs">
                    <CardContent className="p-4 sm:p-5">
                        <div className="flex items-center justify-between text-muted-foreground">
                            <span className="text-xs font-medium">
                                Top Country
                            </span>
                            <Globe className="h-4 w-4 text-amber-500" />
                        </div>
                        <div className="mt-2 truncate text-xl font-extrabold text-foreground sm:text-2xl">
                            {metrics.top_country ? (
                                <span className="inline-flex items-center gap-2">
                                    <CountryFlag
                                        code={metrics.top_country.code}
                                        name={metrics.top_country.name}
                                        className="h-4.5 w-6.5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                    />
                                    <span>{metrics.top_country.name}</span>
                                </span>
                            ) : (
                                '—'
                            )}
                        </div>
                        <p className="mt-1 truncate text-[11px] text-muted-foreground">
                            {metrics.top_country
                                ? `${formatNumber(metrics.top_country.count)} scans/clicks`
                                : 'No country data yet'}
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Click Volume Trend Chart (Recharts) */}
            <Card className="border-border/70 shadow-2xs">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                        <CardTitle className="text-base font-bold sm:text-lg">
                            Clicks Over Time
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Hourly or daily aggregate engagement across all
                            links tagged #{tag.name}
                        </CardDescription>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <TrendingUp className="h-4 w-4 text-indigo-500" />
                        <span>Aggregate Trend</span>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="h-72 w-full">
                        {trend_data.every((d) => d.clicks === 0) ? (
                            <div className="flex h-full w-full flex-col items-center justify-center text-center text-muted-foreground">
                                <MousePointerClick className="h-8 w-8 text-muted-foreground/40" />
                                <p className="mt-2 text-sm font-semibold">
                                    No click activity in this timeframe
                                </p>
                                <p className="text-xs text-muted-foreground/80">
                                    Share links with this tag to begin tracking
                                    real-time engagements.
                                </p>
                            </div>
                        ) : (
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
                                            id="tagClicksGrad"
                                            x1="0"
                                            y1="0"
                                            x2="0"
                                            y2="1"
                                        >
                                            <stop
                                                offset="5%"
                                                stopColor="#4f46e5"
                                                stopOpacity={0.4}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor="#4f46e5"
                                                stopOpacity={0.0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        opacity={0.15}
                                    />
                                    <XAxis
                                        dataKey="label"
                                        stroke="#888888"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <YAxis
                                        stroke="#888888"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        allowDecimals={false}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor:
                                                'rgba(15, 23, 42, 0.95)',
                                            borderColor: '#334155',
                                            borderRadius: '8px',
                                            color: '#ffffff',
                                            fontSize: '12px',
                                        }}
                                        formatter={(val: any) => [
                                            `${val} clicks`,
                                            'Clicks',
                                        ]}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="clicks"
                                        stroke="#4f46e5"
                                        strokeWidth={2.5}
                                        fillOpacity={1}
                                        fill="url(#tagClicksGrad)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Tagged Links Breakdown Card */}
            <Card className="border-border/70 shadow-2xs">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                    <div>
                        <CardTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                            <Link2 className="h-4 w-4 text-indigo-500" />
                            <span>Recent Short Links under #{tag.name}</span>
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Displaying {tagged_links.length} most recent of{' '}
                            {total_tagged_links_count ??
                                metrics.total_links ??
                                tagged_links.length}{' '}
                            shortened links categorized with this tag
                        </CardDescription>
                    </div>
                    <Link
                        href={`/links?tag=${encodeURIComponent(tag.name)}`}
                        className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                        View all (
                        {total_tagged_links_count ??
                            metrics.total_links ??
                            tagged_links.length}
                        ) in Links tab &rarr;
                    </Link>
                </CardHeader>
                <CardContent className="p-0">
                    {tagged_links.length === 0 ? (
                        <div className="p-8 text-center text-xs text-muted-foreground">
                            No short links currently assigned to this tag.
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {tagged_links.map((link, idx) => {
                                const isCopied = copiedId === link.id;
                                return (
                                    <div
                                        key={link.id}
                                        className="flex flex-col gap-2.5 p-3.5 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                                    >
                                        <div className="flex min-w-0 flex-1 items-start gap-3">
                                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted/80 font-mono text-[11px] font-semibold text-muted-foreground">
                                                {idx + 1}
                                            </span>
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <h4
                                                        className="truncate text-xs font-bold text-foreground sm:text-sm"
                                                        title={
                                                            link.title ||
                                                            link.short_code
                                                        }
                                                    >
                                                        {link.title ||
                                                            link.short_code}
                                                    </h4>
                                                    {link.is_active ? (
                                                        <span
                                                            className="inline-flex h-2 w-2 rounded-full bg-emerald-500"
                                                            title="Active"
                                                        />
                                                    ) : (
                                                        <span
                                                            className="inline-flex h-2 w-2 rounded-full bg-amber-500"
                                                            title="Paused"
                                                        />
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                                    <span className="max-w-[280px] truncate sm:max-w-md">
                                                        {truncateUrl(
                                                            link.original_url,
                                                            48,
                                                        )}
                                                    </span>
                                                    <a
                                                        href={link.original_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="hover:text-foreground"
                                                    >
                                                        <ExternalLink className="h-3 w-3" />
                                                    </a>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                                            <div className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-xs">
                                                <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400">
                                                    {window.location.host}/
                                                    {link.custom_slug ||
                                                        link.short_code}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCopy(link)
                                                    }
                                                    className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                                                    title="Copy link"
                                                >
                                                    {isCopied ? (
                                                        <Check className="h-3 w-3 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="h-3 w-3" />
                                                    )}
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleShare(link)
                                                }
                                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                title="Share link"
                                            >
                                                <Share2 className="h-3.5 w-3.5" />
                                            </button>

                                            <div className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                                                <MousePointerClick className="h-3.5 w-3.5 text-indigo-500" />
                                                <span>
                                                    {formatNumber(
                                                        link.total_clicks,
                                                    )}
                                                </span>
                                            </div>

                                            <Link
                                                href={`/analytics/${link.id}`}
                                                className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted"
                                            >
                                                <BarChart3 className="h-3 w-3 text-indigo-500" />
                                                <span className="hidden sm:inline">
                                                    Analytics
                                                </span>
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Channels & Referrers Breakdown Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Acquisition Channels */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-bold">
                            <Radio className="h-4 w-4 text-indigo-500" />
                            Marketing Acquisition Channels
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Traffic sources categorizing visitor clicks
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {channels.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                No channel data recorded in this period.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {channels.map((ch) => {
                                    const meta =
                                        CHANNEL_COLORS[ch.name] ||
                                        CHANNEL_COLORS.Direct;
                                    const Icon = meta.icon;
                                    return (
                                        <div
                                            key={ch.name}
                                            className="space-y-1"
                                        >
                                            <div className="flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-1.5 font-medium">
                                                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                                                    <span>{ch.name}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <span>
                                                        {formatNumber(ch.count)}{' '}
                                                        clicks
                                                    </span>
                                                    <span className="font-semibold text-foreground">
                                                        {ch.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                                                    style={{
                                                        width: `${Math.min(100, Math.max(2, ch.percentage))}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Top Referrers */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base font-bold">
                            <Compass className="h-4 w-4 text-purple-500" />
                            Top Referrers
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Websites and platforms driving visitors to these
                            links
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {referrers.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                                No referrer data recorded in this period.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {referrers.map((ref) => (
                                    <div key={ref.domain} className="space-y-1">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="truncate font-medium text-foreground">
                                                {ref.domain}
                                            </span>
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <span>
                                                    {formatNumber(ref.count)}
                                                </span>
                                                <span className="font-semibold text-foreground">
                                                    {ref.percentage}%
                                                </span>
                                            </div>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-purple-600 transition-all duration-300"
                                                style={{
                                                    width: `${Math.min(100, Math.max(2, ref.percentage))}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Geographic Distribution & World Map */}
            <Card className="border-border/70 shadow-2xs">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base font-bold">
                        <Globe className="h-4 w-4 text-sky-500" />
                        Geographic Distribution
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Worldwide breakdown of visitor scans and click traffic
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="overflow-hidden rounded-xl border border-border/60 bg-muted/20 p-2 sm:p-4">
                        <WorldMap
                            countries={countries}
                            totalClicks={metrics.total_clicks}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {countries.slice(0, 9).map((c) => (
                            <div
                                key={c.code}
                                className="flex items-center justify-between rounded-lg border border-border/50 bg-card p-2.5 text-xs"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <CountryFlag
                                        code={c.code}
                                        name={c.name}
                                        className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                    />
                                    <span className="truncate font-semibold text-foreground">
                                        {c.name}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 font-mono text-muted-foreground">
                                    <span>{formatNumber(c.count)}</span>
                                    <Badge
                                        variant="secondary"
                                        className="px-1 py-0 text-[10px]"
                                    >
                                        {c.percentage}%
                                    </Badge>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Devices, Browsers & Operating Systems */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {/* Devices */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-1.5 text-sm font-bold">
                            <Smartphone className="h-4 w-4 text-indigo-500" />
                            Devices
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {devices.length === 0 ? (
                            <p className="py-4 text-center text-xs text-muted-foreground">
                                No data
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {devices.map((d) => (
                                    <div
                                        key={d.name}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="font-medium">
                                            {d.name}
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {d.count} ({d.percentage}%)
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
                        <CardTitle className="flex items-center gap-1.5 text-sm font-bold">
                            <Monitor className="h-4 w-4 text-emerald-500" />
                            Browsers
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {browsers.length === 0 ? (
                            <p className="py-4 text-center text-xs text-muted-foreground">
                                No data
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {browsers.map((b) => (
                                    <div
                                        key={b.name}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="max-w-[130px] truncate font-medium">
                                            {b.name}
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {b.count} ({b.percentage}%)
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Operating Systems */}
                <Card className="border-border/70 shadow-2xs">
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-1.5 text-sm font-bold">
                            <Laptop className="h-4 w-4 text-amber-500" />
                            Operating Systems
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {operating_systems.length === 0 ? (
                            <p className="py-4 text-center text-xs text-muted-foreground">
                                No data
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {operating_systems.map((os) => (
                                    <div
                                        key={os.name}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <span className="max-w-[130px] truncate font-medium">
                                            {os.name}
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {os.count} ({os.percentage}%)
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* UTM Attribution Campaigns (if present) */}
            {(utm_campaigns.length > 0 || utm_sources.length > 0) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {utm_campaigns.length > 0 && (
                        <Card className="border-border/70 shadow-2xs">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-bold">
                                    <Target className="h-4 w-4 text-rose-500" />
                                    UTM Campaigns
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-xs">
                                {utm_campaigns.map((utm) => (
                                    <div
                                        key={utm.name}
                                        className="flex items-center justify-between"
                                    >
                                        <span className="font-semibold text-foreground">
                                            {utm.name}
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {utm.count} ({utm.percentage}%)
                                        </span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {utm_sources.length > 0 && (
                        <Card className="border-border/70 shadow-2xs">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-1.5 text-sm font-bold">
                                    <Share2 className="h-4 w-4 text-indigo-500" />
                                    UTM Sources
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-xs">
                                {utm_sources.map((utm) => (
                                    <div
                                        key={utm.name}
                                        className="flex items-center justify-between"
                                    >
                                        <span className="font-semibold text-foreground">
                                            {utm.name}
                                        </span>
                                        <span className="font-mono text-muted-foreground">
                                            {utm.count} ({utm.percentage}%)
                                        </span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}

            {/* Recent Click Activity Stream */}
            <Card className="border-border/70 shadow-2xs">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold sm:text-lg">
                        Recent Visitor Clicks
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Latest real-time clicks captured across all links with
                        tag #{tag.name}
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {recent_clicks.length === 0 ? (
                        <div className="p-8 text-center text-xs text-muted-foreground">
                            No recent visitor clicks recorded yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-border/60">
                            {recent_clicks.map((rc, idx) => (
                                <div
                                    key={rc.id}
                                    className="flex flex-col gap-2 p-3 text-xs sm:flex-row sm:items-center sm:justify-between sm:p-4"
                                >
                                    <div className="flex items-center gap-2.5">
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted/80 font-mono text-[11px] font-semibold text-muted-foreground">
                                            {idx + 1}
                                        </span>
                                        <CountryFlag
                                            code={rc.country_code}
                                            name={rc.country_name}
                                            className="h-4 w-5.5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                        />
                                        <span className="font-medium text-foreground">
                                            {rc.city !== 'Unknown'
                                                ? `${rc.city}, `
                                                : ''}
                                            {rc.country_name}
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className="px-1.5 py-0 text-[10px]"
                                        >
                                            {rc.channel}
                                        </Badge>
                                    </div>

                                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                                        <span>
                                            {rc.device_type} • {rc.browser} •{' '}
                                            {rc.os}
                                        </span>
                                        <span className="font-medium text-foreground">
                                            {rc.clicked_at}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
