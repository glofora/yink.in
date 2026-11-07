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
import { truncateUrl, formatNumber, formatDate, getCountryFlag } from '@/lib/format';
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
    Mobile: '#06b6d4',  // cyan-500
    Tablet: '#f59e0b',  // amber-500
    Bot: '#6b7280',     // gray-500
};

const CHANNEL_COLORS: Record<string, { bg: string; text: string; icon: any }> = {
    Social: { bg: 'bg-pink-500/10 dark:bg-pink-500/20', text: 'text-pink-600 dark:text-pink-400 border-pink-500/30', icon: Share2 },
    Search: { bg: 'bg-emerald-500/10 dark:bg-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30', icon: Search },
    Direct: { bg: 'bg-blue-500/10 dark:bg-blue-500/20', text: 'text-blue-600 dark:text-blue-400 border-blue-500/30', icon: Radio },
    Email: { bg: 'bg-amber-500/10 dark:bg-amber-500/20', text: 'text-amber-600 dark:text-amber-400 border-amber-500/30', icon: Mail },
    Referral: { bg: 'bg-purple-500/10 dark:bg-purple-500/20', text: 'text-purple-600 dark:text-purple-400 border-purple-500/30', icon: Compass },
};

const PALETTE = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6', '#14b8a6'];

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
    const [activeCampaignTab, setActiveCampaignTab] = useState<'campaigns' | 'sources'>('campaigns');

    const handleCopy = () => {
        navigator.clipboard.writeText(link.short_url);
        setCopied(true);
        toast.success('Short URL copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleTimeframeChange = (newTf: string) => {
        router.get(
            `/analytics/${link.id}`,
            { timeframe: newTf },
            { preserveState: true, preserveScroll: true }
        );
    };

    return (
        <>
            <Head title={`Analytics - ${link.title || link.display_code}`} />

            <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 max-w-7xl mx-auto w-full">
                {/* Back Nav & Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Link href={dashboard()}>
                                <Button variant="ghost" size="sm" className="h-8 gap-1.5 px-2">
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Back to Links</span>
                                </Button>
                            </Link>
                            <Badge
                                variant={link.is_active ? 'default' : 'secondary'}
                                className={link.is_active ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : ''}
                            >
                                {link.is_active ? 'Active' : 'Paused'}
                            </Badge>
                        </div>

                        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2 flex-wrap pt-1">
                            <span>{link.title || link.display_code}</span>
                        </h1>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
                            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                                <span>{link.short_url}</span>
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    className="p-1 hover:text-foreground transition-colors"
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
                                className="flex items-center gap-1 hover:underline text-muted-foreground truncate max-w-xs md:max-w-md"
                                title={link.original_url}
                            >
                                <span>{truncateUrl(link.original_url, 45)}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>

                            <span>•</span>

                            <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Created {formatDate(link.created_at)}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
                        <a href={`/analytics/${link.id}/export`} download>
                            <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                title="Download complete click analytics stream as CSV"
                            >
                                <Download className="h-4 w-4 text-emerald-500" />
                                Export CSV
                            </Button>
                        </a>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsQrOpen(true)}
                            className="gap-1.5"
                        >
                            <QrCode className="h-4 w-4 text-indigo-500" />
                            QR Code
                        </Button>

                        <Button
                            variant="default"
                            size="sm"
                            onClick={handleCopy}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
                        >
                            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                            {copied ? 'Copied' : 'Share Link'}
                        </Button>
                    </div>
                </div>

                {/* Timeframe Selector */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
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
                                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${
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
                <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
                    {/* Total Clicks */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Total Clicks
                            </CardTitle>
                            <MousePointerClick className="h-4 w-4 text-indigo-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(metrics.total_clicks)}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                Redirect volume
                            </p>
                        </CardContent>
                    </Card>

                    {/* Unique Visitors */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Unique Visitors
                            </CardTitle>
                            <Users className="h-4 w-4 text-cyan-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(metrics.unique_visitors)}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                Anonymized IP hashes
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Acquisition Channel */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Channel
                            </CardTitle>
                            <Radio className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-lg font-bold truncate">
                                {metrics.top_channel?.name || 'Direct'}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                {metrics.top_channel ? `${metrics.top_channel.count} visits` : 'Direct / Organic'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Country */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Country
                            </CardTitle>
                            <Globe className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-lg font-bold flex items-center gap-1.5 truncate">
                                {metrics.top_country ? (
                                    <>
                                        <span>{getCountryFlag(metrics.top_country.code)}</span>
                                        <span className="truncate">{metrics.top_country.name}</span>
                                    </>
                                ) : (
                                    <span>Global</span>
                                )}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                {metrics.top_country
                                    ? `${formatNumber(metrics.top_country.count)} visits`
                                    : 'Awaiting visits'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Traffic Referrer */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Top Referrer
                            </CardTitle>
                            <Compass className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-lg font-bold truncate">
                                {metrics.top_referrer?.domain || 'Direct'}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                {metrics.top_referrer
                                    ? `${formatNumber(metrics.top_referrer.count)} visits`
                                    : 'No external referrer'}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Top Language */}
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Audience Language
                            </CardTitle>
                            <Languages className="h-4 w-4 text-purple-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-lg font-bold truncate">
                                {metrics.top_language?.name || 'English'}
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-1">
                                {metrics.top_language ? `${metrics.top_language.count} visits` : 'Accept-Language'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Click Trends Area Chart */}
                <Card className="shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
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
                            {trend_data.length === 0 || trend_data.every((d) => d.clicks === 0) ? (
                                <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-xs">
                                    <TrendingUp className="h-8 w-8 mb-2 opacity-40" />
                                    No click activity recorded during this period
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={trend_data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="clickGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4} />
                                                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                                        <XAxis
                                            dataKey="label"
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                                        />
                                        <YAxis
                                            allowDecimals={false}
                                            tickLine={false}
                                            axisLine={false}
                                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                                        />
                                        <Tooltip
                                            content={({ active, payload }) => {
                                                if (active && payload && payload.length) {
                                                    const data = payload[0].payload as TrendDataPoint;
                                                    return (
                                                        <div className="rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md text-xs">
                                                            <div className="font-medium text-muted-foreground">
                                                                {data.date || data.label}
                                                            </div>
                                                            <div className="font-bold text-sm text-foreground mt-0.5">
                                                                {data.clicks} {data.clicks === 1 ? 'click' : 'clicks'}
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
                <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
                    {/* Marketing Acquisition Channels */}
                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <Radio className="h-4 w-4 text-pink-500" />
                                Acquisition Channels
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Traffic share split across Social, Search, Direct, Email & Referrals
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {channels.length === 0 ? (
                                <div className="text-center py-10 text-muted-foreground text-xs">
                                    No channel traffic data yet
                                </div>
                            ) : (
                                <div className="space-y-3.5">
                                    {channels.map((ch) => {
                                        const config = CHANNEL_COLORS[ch.name] || CHANNEL_COLORS.Referral;
                                        const Icon = config.icon;
                                        return (
                                            <div key={ch.name} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-xs font-medium">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`p-1 rounded-md border ${config.bg} ${config.text}`}>
                                                            <Icon className="h-3.5 w-3.5" />
                                                        </span>
                                                        <span className="text-foreground font-semibold">{ch.name}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <span>{formatNumber(ch.count)} visits</span>
                                                        <span className="text-[11px] font-mono w-10 text-right font-bold text-foreground">
                                                            {ch.percentage}%
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                                                    <div
                                                        className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                                                        style={{ width: `${Math.max(4, ch.percentage)}%` }}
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
                                <CardTitle className="text-base font-semibold flex items-center gap-2">
                                    <Target className="h-4 w-4 text-emerald-500" />
                                    Campaign Intelligence (UTM)
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    Tracked marketing campaigns and ad source tags
                                </CardDescription>
                            </div>
                            <div className="inline-flex rounded-md border bg-muted/40 p-0.5 text-xs">
                                <button
                                    type="button"
                                    onClick={() => setActiveCampaignTab('campaigns')}
                                    className={`px-2.5 py-1 rounded transition-colors ${
                                        activeCampaignTab === 'campaigns'
                                            ? 'bg-background font-semibold shadow-xs text-foreground'
                                            : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    Campaigns
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveCampaignTab('sources')}
                                    className={`px-2.5 py-1 rounded transition-colors ${
                                        activeCampaignTab === 'sources'
                                            ? 'bg-background font-semibold shadow-xs text-foreground'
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
                                    <div className="text-center py-10 text-muted-foreground text-xs space-y-1">
                                        <p>No <code>utm_campaign</code> tags captured yet</p>
                                        <p className="text-[11px] opacity-75">
                                            Append <code>?utm_campaign=launch</code> to your shortlink to view campaign analytics
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {utm_campaigns.map((camp) => (
                                            <div key={camp.name} className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors">
                                                <div className="flex items-center gap-2 truncate">
                                                    <Badge variant="outline" className="font-mono text-[10px]">
                                                        utm_campaign
                                                    </Badge>
                                                    <span className="font-semibold text-foreground truncate">{camp.name}</span>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    <span className="font-medium text-foreground">{formatNumber(camp.count)}</span>
                                                    <span className="text-[11px] font-mono text-muted-foreground">{camp.percentage}%</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (
                                utm_sources.length === 0 ? (
                                    <div className="text-center py-10 text-muted-foreground text-xs space-y-1">
                                        <p>No <code>utm_source</code> tags captured yet</p>
                                        <p className="text-[11px] opacity-75">
                                            Append <code>?utm_source=twitter</code> to your shortlink to view source analytics
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {utm_sources.map((src) => (
                                            <div key={src.name} className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors">
                                                <div className="flex items-center gap-2 truncate">
                                                    <Badge variant="outline" className="font-mono text-[10px]">
                                                        utm_source
                                                    </Badge>
                                                    <span className="font-semibold text-foreground truncate">{src.name}</span>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    <span className="font-medium text-foreground">{formatNumber(src.count)}</span>
                                                    <span className="text-[11px] font-mono text-muted-foreground">{src.percentage}%</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Referrers & Geographic Distribution 2-Col Grid */}
                <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
                    {/* Referrers Breakdown */}
                    <Card className="shadow-xs">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <Compass className="h-4 w-4 text-indigo-500" />
                                Traffic Sources / Referrers
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Top referring domains sending visitors to this short link
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {referrers.length === 0 ? (
                                <div className="text-center py-10 text-muted-foreground text-xs">
                                    No referrer data available
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {referrers.map((ref) => (
                                        <div key={ref.domain} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs font-medium">
                                                <span className="truncate max-w-[240px] text-foreground">
                                                    {ref.domain}
                                                </span>
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <span>{formatNumber(ref.count)}</span>
                                                    <span className="text-[11px] font-mono w-10 text-right">
                                                        {ref.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                                                <div
                                                    className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                                                    style={{ width: `${Math.max(3, ref.percentage)}%` }}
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
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <Globe className="h-4 w-4 text-emerald-500" />
                                Geographic Distribution & Cities
                            </CardTitle>
                            <CardDescription className="text-xs">
                                Visitor distribution by country and metropolitan area
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {countries.length === 0 ? (
                                <div className="text-center py-10 text-muted-foreground text-xs">
                                    No geographic data available
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {/* Country list */}
                                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                        {countries.map((item) => (
                                            <div
                                                key={item.code}
                                                className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 transition-colors text-xs"
                                            >
                                                <div className="flex items-center gap-2.5 truncate">
                                                    <span className="text-base">{getCountryFlag(item.code)}</span>
                                                    <span className="font-medium text-foreground truncate">
                                                        {item.name}
                                                    </span>
                                                    <span className="font-mono text-[10px] text-muted-foreground">
                                                        {item.code}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0">
                                                    <span className="font-semibold text-foreground">
                                                        {formatNumber(item.count)}
                                                    </span>
                                                    <span className="text-muted-foreground text-[11px] font-mono w-10 text-right">
                                                        {item.percentage}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Top Cities Pills */}
                                    {cities.length > 0 && (
                                        <div className="pt-2 border-t">
                                            <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                                <MapPin className="h-3.5 w-3.5 text-rose-500" />
                                                Top Metros / Cities
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {cities.map((city) => (
                                                    <Badge
                                                        key={`${city.city}-${city.country_code}`}
                                                        variant="secondary"
                                                        className="text-xs gap-1 font-medium py-1 px-2.5"
                                                    >
                                                        <span>{getCountryFlag(city.country_code)}</span>
                                                        <span>{city.city}</span>
                                                        <span className="text-muted-foreground font-mono text-[10px]">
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
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-blue-500" />
                            Devices, Browsers, OS & Languages
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Technical hardware, platform versions, and language demographics
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {/* Device Type Split */}
                            <div className="flex flex-col items-center">
                                <div className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wider">
                                    Device Type Split
                                </div>
                                <div className="h-44 w-full max-w-[180px]">
                                    {devices.length === 0 ? (
                                        <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                                            No device logs
                                        </div>
                                    ) : (
                                        <ResponsiveContainer width="100%" height="100%">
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
                                                            fill={DEVICE_COLORS[entry.name] || '#6366f1'}
                                                        />
                                                    ))}
                                                </Pie>
                                                <Tooltip
                                                    content={({ active, payload }) => {
                                                        if (active && payload && payload.length) {
                                                            const item = payload[0].payload as DeviceItem;
                                                            return (
                                                                <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
                                                                    <div className="font-bold">{item.name}</div>
                                                                    <div>{item.count} clicks ({item.percentage}%)</div>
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
                                <div className="flex flex-wrap justify-center gap-2.5 mt-2 text-xs">
                                    {devices.map((d) => (
                                        <div key={d.name} className="flex items-center gap-1.5">
                                            <span
                                                className="h-2 w-2 rounded-full"
                                                style={{ backgroundColor: DEVICE_COLORS[d.name] || '#6366f1' }}
                                            />
                                            <span className="text-muted-foreground text-[11px]">
                                                {d.name}: <strong className="text-foreground">{d.percentage}%</strong>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Browsers List with Version */}
                            <div className="space-y-3">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                    <Laptop className="h-3.5 w-3.5 text-indigo-500" />
                                    Browsers & Versions
                                </div>
                                {browsers.length === 0 ? (
                                    <div className="text-xs text-muted-foreground py-6 text-center">
                                        No browser records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {browsers.map((b: BrowserItem, idx: number) => (
                                            <div key={b.name} className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-medium text-foreground">{b.name}</span>
                                                    <span className="text-muted-foreground font-mono text-[11px]">
                                                        {b.percentage}%
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-500"
                                                        style={{
                                                            width: `${Math.max(4, b.percentage)}%`,
                                                            backgroundColor: PALETTE[idx % PALETTE.length],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Operating Systems List with Version */}
                            <div className="space-y-3">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                    <Monitor className="h-3.5 w-3.5 text-cyan-500" />
                                    Operating Systems
                                </div>
                                {operating_systems.length === 0 ? (
                                    <div className="text-xs text-muted-foreground py-6 text-center">
                                        No OS records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {operating_systems.map((os: OsItem, idx: number) => (
                                            <div key={os.name} className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-medium text-foreground">{os.name}</span>
                                                    <span className="text-muted-foreground font-mono text-[11px]">
                                                        {os.percentage}%
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-500"
                                                        style={{
                                                            width: `${Math.max(4, os.percentage)}%`,
                                                            backgroundColor: PALETTE[(idx + 2) % PALETTE.length],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Audience Languages */}
                            <div className="space-y-3">
                                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                    <Languages className="h-3.5 w-3.5 text-purple-500" />
                                    Audience Languages
                                </div>
                                {languages.length === 0 ? (
                                    <div className="text-xs text-muted-foreground py-6 text-center">
                                        No language records
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {languages.map((lang: LanguageItem, idx: number) => (
                                            <div key={lang.name} className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span className="font-medium text-foreground truncate">{lang.name}</span>
                                                    <span className="text-muted-foreground font-mono text-[11px]">
                                                        {lang.percentage}%
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-500"
                                                        style={{
                                                            width: `${Math.max(4, lang.percentage)}%`,
                                                            backgroundColor: PALETTE[(idx + 4) % PALETTE.length],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Real-time Click Stream / Activity Feed */}
                <Card className="shadow-xs">
                    <CardHeader>
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Clock className="h-4 w-4 text-emerald-500" />
                            Live Click Stream & Inspection Feed
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Real-time visit stream showing full client parameters, geolocation, channel and hardware profile
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recent_clicks.length === 0 ? (
                            <div className="text-center py-10 text-muted-foreground text-xs">
                                No click telemetry recorded yet. Clicks will appear here in real time.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-xs text-left">
                                    <thead>
                                        <tr className="border-b text-muted-foreground font-semibold">
                                            <th className="pb-2 pl-1">Timestamp</th>
                                            <th className="pb-2">Location</th>
                                            <th className="pb-2">Channel</th>
                                            <th className="pb-2">Platform & Browser</th>
                                            <th className="pb-2">Referrer</th>
                                            <th className="pb-2">Display</th>
                                            <th className="pb-2 text-right pr-1">IP Hash</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/60">
                                        {recent_clicks.map((click) => {
                                            const channelCfg = CHANNEL_COLORS[click.channel] || CHANNEL_COLORS.Referral;
                                            return (
                                                <tr key={click.id} className="hover:bg-muted/40 transition-colors">
                                                    <td className="py-2.5 pl-1 font-medium text-foreground whitespace-nowrap">
                                                        {click.clicked_at}
                                                    </td>
                                                    <td className="py-2.5">
                                                        <div className="flex items-center gap-1.5 font-medium">
                                                            <span>{getCountryFlag(click.country_code)}</span>
                                                            <span>{click.city !== 'Unknown' ? click.city : click.country_name}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5">
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-[10px] font-semibold py-0.5 px-2 ${channelCfg.bg} ${channelCfg.text}`}
                                                        >
                                                            {click.channel}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-2.5">
                                                        <div className="flex flex-col">
                                                            <span className="font-semibold text-foreground">
                                                                {click.browser}
                                                            </span>
                                                            <span className="text-[11px] text-muted-foreground">
                                                                {click.os} • {click.device_type}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 text-muted-foreground truncate max-w-[140px]">
                                                        {click.referrer}
                                                    </td>
                                                    <td className="py-2.5 text-muted-foreground font-mono text-[11px]">
                                                        {click.screen_resolution || '—'}
                                                    </td>
                                                    <td className="py-2.5 text-right pr-1 font-mono text-[10px] text-muted-foreground">
                                                        {click.ip_preview}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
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
