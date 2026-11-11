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
import { QrModal } from '@/components/qr-modal';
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
    QrCode,
    Calendar,
    Share2,
    TrendingUp,
    Radio,
    Languages,
    Activity,
    Layers,
    MapPin,
    Target,
    Clock,
    Search,
    Mail,
    Laptop,
    Download,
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
} from '@/types';
import { truncateUrl, formatNumber, formatDate } from '@/lib/format';
import { CountryFlag } from '@/components/country-flag';
import { dashboard } from '@/routes';

interface AnalyticsProps {
    link: LinkItem;
    timeframe: '24h' | '7d' | '30d' | 'all';
    metrics: MetricCardData;
    trend_data: TrendDataPoint[];
    channels: ChannelItem[];
    referrers: ReferrerItem[];
    countries: CountryItem[];
    cities: CityItem[];
    languages: LanguageItem[];
    utm_campaigns: UtmItem[];
    utm_sources: UtmItem[];
    devices: DeviceItem[];
    browsers: BrowserItem[];
    operating_systems: OsItem[];
    recent_clicks: RecentClickItem[];
    qr_preview: string;
}

const DEVICE_COLORS: Record<string, string> = {
    Desktop: '#4f46e5', // indigo-600
    Mobile: '#06b6d4', // cyan-500
    Tablet: '#f59e0b', // amber-500
    Bot: '#6b7280', // gray-500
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

const PALETTE = [
    '#4f46e5',
    '#06b6d4',
    '#10b981',
    '#f59e0b',
    '#ec4899',
    '#8b5cf6',
    '#3b82f6',
    '#14b8a6',
];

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
        case 'desktop':
        default:
            return <Monitor className="h-3.5 w-3.5 shrink-0 text-indigo-500" />;
    }
}

export default function AnalyticsShow({
    link,
    timeframe,
    metrics,
    trend_data,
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
    qr_preview,
}: AnalyticsProps) {
    const [copied, setCopied] = useState<boolean>(false);
    const [isQrOpen, setIsQrOpen] = useState<boolean>(false);
    const [activeCampaignTab, setActiveCampaignTab] = useState<
        'campaigns' | 'sources'
    >('campaigns');

    const handleCopy = () => {
        navigator.clipboard.writeText(link.short_url);
        setCopied(true);
        toast.success('Short URL copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async () => {
        const shareData = {
            title: link.title || link.display_code,
            text: `Short link for ${link.title || link.display_code}: ${link.short_url}`,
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
                    handleCopy();
                }
            }
        } else {
            handleCopy();
        }
    };

    const handleTimeframeChange = (newTf: string) => {
        router.get(
            `/analytics/${link.id}`,
            { timeframe: newTf },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={`Analytics - ${link.title || link.display_code}`} />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pt-6 md:p-8">
                {/* Back Nav & Header */}
                <div className="flex flex-col justify-between gap-4 border-b pb-5 md:flex-row md:items-center">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link href={dashboard()}>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 gap-1.5 px-2"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Back to Links</span>
                                </Button>
                            </Link>
                            <Badge
                                variant={
                                    link.is_active ? 'default' : 'secondary'
                                }
                                className={
                                    link.is_active
                                        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                        : ''
                                }
                            >
                                {link.is_active ? 'Active' : 'Paused'}
                            </Badge>
                        </div>

                        <h1 className="flex flex-wrap items-center gap-2 pt-1 text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                            <span>{link.title || link.display_code}</span>
                        </h1>

                        <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                                <span>{link.short_url}</span>
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    className="p-1 transition-colors hover:text-foreground"
                                    title="Copy short link"
                                >
                                    {copied ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                    )}
                                </button>
                            </div>

                            <span>•</span>

                            <a
                                href={link.original_url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex max-w-xs items-center gap-1 truncate text-muted-foreground hover:underline md:max-w-md"
                                title={link.original_url}
                            >
                                <span>
                                    {truncateUrl(link.original_url, 45)}
                                </span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>

                            <span>•</span>

                            <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Created{' '}
                                {formatDate(link.created_at)}
                            </span>

                            {/* Action Buttons placed right after Created Date */}
                            {/* Hidden on mobile, Button 2 (QR Code) hidden based on has_qr logic */}
                            <div className="hidden items-center gap-1.5 pl-1 sm:inline-flex">
                                {/* Button 1: Export CSV */}
                                <a
                                    href={`/analytics/${link.id}/export`}
                                    download
                                >
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 gap-1 px-2.5 text-xs font-medium"
                                        title="Download complete click analytics stream as CSV"
                                    >
                                        <Download className="h-3.5 w-3.5 text-emerald-500" />
                                        <span>Export CSV</span>
                                    </Button>
                                </a>

                                {/* Button 2: QR Code (Conditional based on has_qr logic) */}
                                {Boolean(link.has_qr) && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setIsQrOpen(true)}
                                        className="h-7 gap-1 px-2.5 text-xs font-medium"
                                        title="View & Download QR Code"
                                    >
                                        <QrCode className="h-3.5 w-3.5 text-indigo-500" />
                                        <span>QR Code</span>
                                    </Button>
                                )}

                                {/* Button 3: Share Link */}
                                <Button
                                    variant="default"
                                    size="sm"
                                    onClick={handleShare}
                                    className="h-7 gap-1 bg-indigo-600 px-2.5 text-xs font-medium text-white hover:bg-indigo-700"
                                    title="Share short link"
                                >
                                    {copied ? (
                                        <Check className="h-3.5 w-3.5" />
                                    ) : (
                                        <Share2 className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                        {copied ? 'Copied' : 'Share Link'}
                                    </span>
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Timeframe Selector */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        <TrendingUp className="h-4 w-4 text-indigo-500" />
                        Performance Window
                    </div>

                    <div className="inline-flex rounded-lg border bg-muted/50 p-1 shadow-2xs">
                        {(
                            [
                                { key: '24h', label: 'Last 24 Hours' },
                                { key: '7d', label: 'Last 7 Days' },
                                { key: '30d', label: 'Last 30 Days' },
                                { key: 'all', label: 'All Time' },
                            ] as const
                        ).map((item) => (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => handleTimeframeChange(item.key)}
                                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                                    timeframe === item.key
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Top 6 Marketing & Metric Overview Cards */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {/* Total Clicks */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Total Clicks
                            </CardTitle>
                            <MousePointerClick className="h-4 w-4 text-indigo-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(metrics.total_clicks)}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Redirect volume
                            </p>
                        </CardContent>
                    </Card>

                    {/* Unique Visitors */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Unique Visitors
                            </CardTitle>
                            <Users className="h-4 w-4 text-cyan-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(metrics.unique_visitors)}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Anonymized IP hashes
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Acquisition Channel */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Channel
                            </CardTitle>
                            <Radio className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="truncate text-lg font-bold">
                                {metrics.top_channel?.name || 'Direct'}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                {metrics.top_channel
                                    ? `${metrics.top_channel.count} visits`
                                    : 'Direct / Organic'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Country */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Country
                            </CardTitle>
                            <Globe className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-1.5 truncate text-lg font-bold">
                                {metrics.top_country ? (
                                    <>
                                        <CountryFlag
                                            code={metrics.top_country.code}
                                            name={metrics.top_country.name}
                                            className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                        />
                                        <span className="truncate">
                                            {metrics.top_country.name}
                                        </span>
                                    </>
                                ) : (
                                    <span>Global</span>
                                )}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                {metrics.top_country
                                    ? `${formatNumber(metrics.top_country.count)} visits`
                                    : 'Awaiting visits'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Traffic Referrer */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Referrer
                            </CardTitle>
                            <Compass className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="truncate text-lg font-bold">
                                {metrics.top_referrer?.domain || 'Direct'}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                {metrics.top_referrer
                                    ? `${formatNumber(metrics.top_referrer.count)} visits`
                                    : 'No external referrer'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Language */}
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Audience Language
                            </CardTitle>
                            <Languages className="h-4 w-4 text-purple-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="truncate text-lg font-bold">
                                {metrics.top_language?.name || 'English'}
                            </div>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                {metrics.top_language
                                    ? `${metrics.top_language.count} visits`
                                    : 'Accept-Language'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Click Trends Area Chart */}
                <Card className="shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <Activity className="h-4 w-4 text-indigo-500" />
                                Click Activity & Velocity
                            </CardTitle>
                            <CardDescription className="text-xs">
                                {timeframe === '24h'
                                    ? 'Hourly redirect volume for the last 24 hours'
                                    : 'Daily redirect volume across the selected window'}
                            </CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-2">
                        <div className="h-72 w-full">
                            {trend_data.length === 0 ||
                            trend_data.every((d) => d.clicks === 0) ? (
                                <div className="flex h-full flex-col items-center justify-center text-xs text-muted-foreground">
                                    <TrendingUp className="mb-2 h-8 w-8 opacity-40" />
                                    No click activity recorded during this
                                    period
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
                                                id="clickGradient"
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
                                            vertical={false}
                                            stroke="hsl(var(--border))"
                                        />
                                        <XAxis
                                            dataKey="label"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: 'hsl(var(--muted-foreground))',
                                                fontSize: 11,
                                            }}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{
                                                fill: 'hsl(var(--muted-foreground))',
                                                fontSize: 11,
                                            }}
                                        />
                                        <Tooltip
                                            content={({ active, payload }) => {
                                                if (
                                                    active &&
                                                    payload &&
                                                    payload.length
                                                ) {
                                                    const data = payload[0]
                                                        .payload as TrendDataPoint;
                                                    return (
                                                        <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
                                                            <div className="font-medium text-muted-foreground">
                                                                {data.date ||
                                                                    data.label}
                                                            </div>
                                                            <div className="mt-0.5 text-sm font-bold text-foreground">
                                                                {data.clicks}{' '}
                                                                {data.clicks ===
                                                                1
                                                                    ? 'click'
                                                                    : 'clicks'}
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="clicks"
                                            stroke="#4f46e5"
                                            strokeWidth={2.5}
                                            fillOpacity={1}
                                            fill="url(#clickGradient)"
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Acquisition Channels & Marketing Campaigns 2-Col Grid */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Marketing Acquisition Channels */}
                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <Radio className="h-4 w-4 text-pink-500" />
                                Acquisition Channels
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Traffic share split across Social, Search,
                                Direct, Email & Referrals
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {channels.length === 0 ? (
                                <div className="py-10 text-center text-xs text-muted-foreground">
                                    No channel traffic data yet
                                </div>
                            ) : (
                                <div className="space-y-3.5">
                                    {channels.map((ch) => {
                                        const config =
                                            CHANNEL_COLORS[ch.name] ||
                                            CHANNEL_COLORS.Referral;
                                        const Icon = config.icon;
                                        return (
                                            <div
                                                key={ch.name}
                                                className="space-y-1.5"
                                            >
                                                <div className="flex items-center justify-between text-xs font-medium">
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className={`rounded-md border p-1 ${config.bg} ${config.text}`}
                                                        >
                                                            <Icon className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span className="font-semibold text-foreground">
                                                            {ch.name}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <span>
                                                            {formatNumber(
                                                                ch.count,
                                                            )}{' '}
                                                            visits
                                                        </span>
                                                        <span className="w-10 text-right font-mono text-[11px] font-bold text-foreground">
                                                            {ch.percentage}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                                                        style={{
                                                            width: `${Math.max(4, ch.percentage)}%`,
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

                    {/* Campaign Analytics (UTM Parameters) */}
                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                    <Target className="h-4 w-4 text-emerald-500" />
                                    Campaign Intelligence (UTM)
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Tracked marketing campaigns and ad source
                                    tags
                                </CardDescription>
                            </div>
                            <div className="inline-flex rounded-md border bg-muted/40 p-0.5 text-xs">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setActiveCampaignTab('campaigns')
                                    }
                                    className={`rounded px-2.5 py-1 transition-colors ${
                                        activeCampaignTab === 'campaigns'
                                            ? 'bg-background font-semibold text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Campaigns
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setActiveCampaignTab('sources')
                                    }
                                    className={`rounded px-2.5 py-1 transition-colors ${
                                        activeCampaignTab === 'sources'
                                            ? 'bg-background font-semibold text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Sources
                                </button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {activeCampaignTab === 'campaigns' ? (
                                utm_campaigns.length === 0 ? (
                                    <div className="space-y-1 py-10 text-center text-xs text-muted-foreground">
                                        <p>
                                            No <code>utm_campaign</code> tags
                                            captured yet
                                        </p>
                                        <p className="text-[11px] opacity-75">
                                            Append{' '}
                                            <code>?utm_campaign=launch</code> to
                                            your shortlink to view campaign
                                            analytics
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {utm_campaigns.map((camp) => (
                                            <div
                                                key={camp.name}
                                                className="flex items-center justify-between rounded-lg bg-muted/40 p-2 text-xs transition-colors hover:bg-muted/70"
                                            >
                                                <div className="flex items-center gap-2 truncate">
                                                    <Badge
                                                        variant="outline"
                                                        className="font-mono text-[10px]"
                                                    >
                                                        utm_campaign
                                                    </Badge>
                                                    <span className="truncate font-semibold text-foreground">
                                                        {camp.name}
                                                    </span>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-3">
                                                    <span className="font-medium text-foreground">
                                                        {formatNumber(
                                                            camp.count,
                                                        )}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-muted-foreground">
                                                        {camp.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : utm_sources.length === 0 ? (
                                <div className="space-y-1 py-10 text-center text-xs text-muted-foreground">
                                    <p>
                                        No <code>utm_source</code> tags captured
                                        yet
                                    </p>
                                    <p className="text-[11px] opacity-75">
                                        Append <code>?utm_source=twitter</code>{' '}
                                        to your shortlink to view source
                                        analytics
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {utm_sources.map((src) => (
                                        <div
                                            key={src.name}
                                            className="flex items-center justify-between rounded-lg bg-muted/40 p-2 text-xs transition-colors hover:bg-muted/70"
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                <Badge
                                                    variant="outline"
                                                    className="font-mono text-[10px]"
                                                >
                                                    utm_source
                                                </Badge>
                                                <span className="truncate font-semibold text-foreground">
                                                    {src.name}
                                                </span>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-3">
                                                <span className="font-medium text-foreground">
                                                    {formatNumber(src.count)}
                                                </span>
                                                <span className="font-mono text-[11px] text-muted-foreground">
                                                    {src.percentage}%
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Global World Map Audience Heatmap */}
                <WorldMap
                    countries={countries}
                    totalClicks={metrics.total_clicks}
                />

                {/* Referrers & Geographic Distribution 2-Col Grid */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Referrers Breakdown */}
                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <Compass className="h-4 w-4 text-indigo-500" />
                                Traffic Sources / Referrers
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Top referring domains sending visitors to this
                                short link
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {referrers.length === 0 ? (
                                <div className="py-10 text-center text-xs text-muted-foreground">
                                    No referrer data available
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {referrers.map((ref) => (
                                        <div
                                            key={ref.domain}
                                            className="space-y-1"
                                        >
                                            <div className="flex items-center justify-between text-xs font-medium">
                                                <span className="max-w-[240px] truncate text-foreground">
                                                    {ref.domain}
                                                </span>
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <span>
                                                        {formatNumber(
                                                            ref.count,
                                                        )}
                                                    </span>
                                                    <span className="w-10 text-right font-mono text-[11px]">
                                                        {ref.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                                                    style={{
                                                        width: `${Math.max(3, ref.percentage)}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Geographic Distribution (Countries & Top Cities) */}
                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <Globe className="h-4 w-4 text-emerald-500" />
                                Geographic Distribution & Cities
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Visitor distribution by country and metropolitan
                                area
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {countries.length === 0 ? (
                                <div className="py-10 text-center text-xs text-muted-foreground">
                                    No geographic data available
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Country list */}
                                    <div className="max-h-[220px] space-y-2 overflow-y-auto pr-1">
                                        {countries.map((item) => (
                                            <div
                                                key={item.code}
                                                className="flex items-center justify-between rounded-lg p-2 text-xs transition-colors hover:bg-muted/50"
                                            >
                                                <div className="flex items-center gap-2.5 truncate">
                                                    <CountryFlag
                                                        code={item.code}
                                                        name={item.name}
                                                        className="h-4 w-6 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                                    />
                                                    <span className="truncate font-medium text-foreground">
                                                        {item.name}
                                                    </span>
                                                    <span className="font-mono text-[10px] text-muted-foreground">
                                                        {item.code}
                                                    </span>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-3">
                                                    <span className="font-semibold text-foreground">
                                                        {formatNumber(
                                                            item.count,
                                                        )}
                                                    </span>
                                                    <span className="w-10 text-right font-mono text-[11px] text-muted-foreground">
                                                        {item.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Top Cities Pills */}
                                    {cities.length > 0 && (
                                        <div className="border-t pt-2">
                                            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                                                <MapPin className="h-3.5 w-3.5 text-rose-500" />
                                                Top Metros / Cities
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {cities.map((city) => (
                                                    <Badge
                                                        key={`${city.city}-${city.country_code}`}
                                                        variant="secondary"
                                                        className="gap-1.5 px-2.5 py-1 text-xs font-medium"
                                                    >
                                                        <CountryFlag
                                                            code={
                                                                city.country_code
                                                            }
                                                            name={city.city}
                                                            className="h-3 w-4.5 shrink-0 rounded-[2px] object-cover"
                                                        />
                                                        <span>{city.city}</span>
                                                        <span className="font-mono text-[10px] text-muted-foreground">
                                                            ({city.count})
                                                        </span>
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Devices, Browsers, OS & Languages 4-Col Grid */}
                <Card className="shadow-xs">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base font-semibold">
                            <Monitor className="h-4 w-4 text-blue-500" />
                            Devices, Browsers, OS & Languages
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Technical hardware, platform versions, and language
                            demographics
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                            {/* Device Type Split */}
                            <div className="flex flex-col items-center">
                                <div className="mb-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    Device Type Split
                                </div>
                                <div className="h-44 w-full max-w-[180px]">
                                    {devices.length === 0 ? (
                                        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                                            No device logs
                                        </div>
                                    ) : (
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <PieChart>
                                                <Pie
                                                    data={devices}
                                                    innerRadius={45}
                                                    outerRadius={70}
                                                    paddingAngle={3}
                                                    dataKey="count"
                                                >
                                                    {devices.map((entry) => (
                                                        <Cell
                                                            key={entry.name}
                                                            fill={
                                                                DEVICE_COLORS[
                                                                    entry.name
                                                                ] || '#6366f1'
                                                            }
                                                        />
                                                    ))}
                                                </Pie>
                                                <Tooltip
                                                    content={({
                                                        active,
                                                        payload,
                                                    }) => {
                                                        if (
                                                            active &&
                                                            payload &&
                                                            payload.length
                                                        ) {
                                                            const item =
                                                                payload[0]
                                                                    .payload as DeviceItem;
                                                            return (
                                                                <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
                                                                    <div className="font-bold">
                                                                        {
                                                                            item.name
                                                                        }
                                                                    </div>
                                                                    <div>
                                                                        {
                                                                            item.count
                                                                        }{' '}
                                                                        clicks (
                                                                        {
                                                                            item.percentage
                                                                        }
                                                                        %)
                                                                    </div>
                                                                </div>
                                                            );
                                                        }
                                                        return null;
                                                    }}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    )}
                                </div>
                                <div className="mt-2 flex flex-wrap justify-center gap-2.5 text-xs">
                                    {devices.map((d) => (
                                        <div
                                            key={d.name}
                                            className="flex items-center gap-1.5"
                                        >
                                            <span
                                                className="h-2 w-2 rounded-full"
                                                style={{
                                                    backgroundColor:
                                                        DEVICE_COLORS[d.name] ||
                                                        '#6366f1',
                                                }}
                                            />
                                            <span className="text-[11px] text-muted-foreground">
                                                {d.name}:{' '}
                                                <strong className="text-foreground">
                                                    {d.percentage}%
                                                </strong>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Browsers List with Version */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <Laptop className="h-3.5 w-3.5 text-indigo-500" />
                                    Browsers & Versions
                                </div>
                                {browsers.length === 0 ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        No browser records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {browsers.map(
                                            (b: BrowserItem, idx: number) => (
                                                <div
                                                    key={b.name}
                                                    className="space-y-1"
                                                >
                                                    <div className="flex justify-between text-xs">
                                                        <span className="font-medium text-foreground">
                                                            {b.name}
                                                        </span>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {b.percentage}%
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-500"
                                                            style={{
                                                                width: `${Math.max(4, b.percentage)}%`,
                                                                backgroundColor:
                                                                    PALETTE[
                                                                        idx %
                                                                            PALETTE.length
                                                                    ],
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Operating Systems List with Version */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <Monitor className="h-3.5 w-3.5 text-cyan-500" />
                                    Operating Systems
                                </div>
                                {operating_systems.length === 0 ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        No OS records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {operating_systems.map(
                                            (os: OsItem, idx: number) => (
                                                <div
                                                    key={os.name}
                                                    className="space-y-1"
                                                >
                                                    <div className="flex justify-between text-xs">
                                                        <span className="font-medium text-foreground">
                                                            {os.name}
                                                        </span>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {os.percentage}%
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-500"
                                                            style={{
                                                                width: `${Math.max(4, os.percentage)}%`,
                                                                backgroundColor:
                                                                    PALETTE[
                                                                        (idx +
                                                                            2) %
                                                                            PALETTE.length
                                                                    ],
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Audience Languages */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                    <Languages className="h-3.5 w-3.5 text-purple-500" />
                                    Audience Languages
                                </div>
                                {languages.length === 0 ? (
                                    <div className="py-6 text-center text-xs text-muted-foreground">
                                        No language records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {languages.map(
                                            (
                                                lang: LanguageItem,
                                                idx: number,
                                            ) => (
                                                <div
                                                    key={lang.name}
                                                    className="space-y-1"
                                                >
                                                    <div className="flex justify-between text-xs">
                                                        <span className="truncate font-medium text-foreground">
                                                            {lang.name}
                                                        </span>
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {lang.percentage}%
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-500"
                                                            style={{
                                                                width: `${Math.max(4, lang.percentage)}%`,
                                                                backgroundColor:
                                                                    PALETTE[
                                                                        (idx +
                                                                            4) %
                                                                            PALETTE.length
                                                                    ],
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Real-time Click Stream / Activity Feed */}
                <Card className="shadow-xs">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <Clock className="h-4 w-4 text-emerald-500" />
                                Live Click Stream & Inspection Feed
                            </CardTitle>
                            {recent_clicks.length > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="text-[11px] font-medium"
                                >
                                    {recent_clicks.length} recent{' '}
                                    {recent_clicks.length === 1
                                        ? 'event'
                                        : 'events'}
                                </Badge>
                            )}
                        </div>
                        <CardDescription className="text-xs">
                            Real-time visit stream showing full client
                            parameters, geolocation, channel and hardware
                            profile
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recent_clicks.length === 0 ? (
                            <div className="py-10 text-center text-xs text-muted-foreground">
                                No click telemetry recorded yet. Clicks will
                                appear here in real time.
                            </div>
                        ) : (
                            <>
                                {/* Mobile Cards View (md:hidden) */}
                                <div className="space-y-3 md:hidden">
                                    {recent_clicks.map((click) => {
                                        const channelCfg =
                                            CHANNEL_COLORS[click.channel] ||
                                            CHANNEL_COLORS.Referral;
                                        const ChannelIcon =
                                            channelCfg?.icon || Radio;
                                        return (
                                            <div
                                                key={click.id}
                                                className="rounded-lg border border-border/70 bg-card/60 p-3 shadow-2xs transition-colors hover:border-border"
                                            >
                                                {/* Top Row: Location & Channel Badge */}
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex min-w-0 items-center gap-2">
                                                        <CountryFlag
                                                            code={
                                                                click.country_code
                                                            }
                                                            name={
                                                                click.country_name
                                                            }
                                                            className="h-4 w-5.5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                                        />
                                                        <div className="min-w-0">
                                                            <div className="truncate text-xs font-semibold text-foreground">
                                                                {click.city !==
                                                                'Unknown'
                                                                    ? `${click.city}, ${click.country_name}`
                                                                    : click.country_name}
                                                            </div>
                                                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                                                <Clock className="h-3 w-3 shrink-0 text-muted-foreground/80" />
                                                                <span className="truncate">
                                                                    {
                                                                        click.clicked_at
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Badge
                                                        variant="outline"
                                                        className={`inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[10px] font-semibold ${channelCfg.bg} ${channelCfg.text}`}
                                                    >
                                                        <ChannelIcon className="h-2.5 w-2.5" />
                                                        {click.channel}
                                                    </Badge>
                                                </div>

                                                {/* Middle Row: Device, Browser, OS & Display */}
                                                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-border/40 pt-2 text-xs">
                                                    <div className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                                                        {getDeviceIcon(
                                                            click.device_type,
                                                        )}
                                                        <span className="truncate">
                                                            {click.browser}
                                                        </span>
                                                        <span className="shrink-0 text-[11px] text-muted-foreground">
                                                            • {click.os} (
                                                            {click.device_type})
                                                        </span>
                                                    </div>
                                                    {click.screen_resolution && (
                                                        <span className="shrink-0 rounded border border-border/30 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                            {
                                                                click.screen_resolution
                                                            }
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Bottom Row: Referrer & Masked IP */}
                                                <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/40 pt-2 text-[11px]">
                                                    <div className="flex min-w-0 items-center gap-1 text-muted-foreground">
                                                        <span className="shrink-0 font-medium text-foreground/70">
                                                            Ref:
                                                        </span>
                                                        <span
                                                            className="truncate font-mono text-[10px]"
                                                            title={
                                                                click.referrer
                                                            }
                                                        >
                                                            {click.referrer ||
                                                                'Direct / None'}
                                                        </span>
                                                    </div>
                                                    <span className="shrink-0 rounded border border-border/30 bg-muted/50 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                        {click.ip_preview}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Desktop Table View (hidden md:block) */}
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b font-semibold text-muted-foreground">
                                                <th className="pb-2.5 pl-1">
                                                    Timestamp
                                                </th>
                                                <th className="pb-2.5">
                                                    Location
                                                </th>
                                                <th className="pb-2.5">
                                                    Channel
                                                </th>
                                                <th className="pb-2.5">
                                                    Platform & Browser
                                                </th>
                                                <th className="pb-2.5">
                                                    Referrer
                                                </th>
                                                <th className="pb-2.5">
                                                    Display
                                                </th>
                                                <th className="pr-1 pb-2.5 text-right">
                                                    IP Hash
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                            {recent_clicks.map((click) => {
                                                const channelCfg =
                                                    CHANNEL_COLORS[
                                                        click.channel
                                                    ] ||
                                                    CHANNEL_COLORS.Referral;
                                                const ChannelIcon =
                                                    channelCfg?.icon || Radio;
                                                return (
                                                    <tr
                                                        key={click.id}
                                                        className="transition-colors hover:bg-muted/40"
                                                    >
                                                        <td className="py-2.5 pl-1 font-medium whitespace-nowrap text-foreground">
                                                            {click.clicked_at}
                                                        </td>
                                                        <td className="py-2.5">
                                                            <div className="flex items-center gap-2 font-medium">
                                                                <CountryFlag
                                                                    code={
                                                                        click.country_code
                                                                    }
                                                                    name={
                                                                        click.country_name
                                                                    }
                                                                    className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover shadow-2xs"
                                                                />
                                                                <span className="max-w-[130px] truncate">
                                                                    {click.city !==
                                                                    'Unknown'
                                                                        ? `${click.city}, ${click.country_name}`
                                                                        : click.country_name}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="py-2.5">
                                                            <Badge
                                                                variant="outline"
                                                                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold ${channelCfg.bg} ${channelCfg.text}`}
                                                            >
                                                                <ChannelIcon className="h-2.5 w-2.5" />
                                                                {click.channel}
                                                            </Badge>
                                                        </td>
                                                        <td className="py-2.5">
                                                            <div className="flex items-center gap-2">
                                                                {getDeviceIcon(
                                                                    click.device_type,
                                                                )}
                                                                <div className="flex flex-col">
                                                                    <span className="font-semibold text-foreground">
                                                                        {
                                                                            click.browser
                                                                        }
                                                                    </span>
                                                                    <span className="text-[11px] text-muted-foreground">
                                                                        {
                                                                            click.os
                                                                        }{' '}
                                                                        •{' '}
                                                                        {
                                                                            click.device_type
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td
                                                            className="max-w-[160px] truncate py-2.5 font-mono text-[11px] text-muted-foreground"
                                                            title={
                                                                click.referrer
                                                            }
                                                        >
                                                            {click.referrer}
                                                        </td>
                                                        <td className="py-2.5 font-mono text-[11px] text-muted-foreground">
                                                            {click.screen_resolution ||
                                                                '—'}
                                                        </td>
                                                        <td className="py-2.5 pr-1 text-right font-mono text-[10px] text-muted-foreground">
                                                            <span className="rounded border border-border/30 bg-muted/40 px-1.5 py-0.5">
                                                                {
                                                                    click.ip_preview
                                                                }
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* QR Modal */}
            <QrModal
                link={link}
                isOpen={isQrOpen}
                onClose={() => setIsQrOpen(false)}
            />
        </>
    );
}

AnalyticsShow.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
        {
            title: 'Analytics',
            href: '#',
        },
    ],
};
