import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ShortenModal } from '@/components/shorten-modal';
import { QrModal } from '@/components/qr-modal';
import { LinkThumbnail } from '@/components/link-thumbnail';
import { toast } from 'sonner';
import {
    Link2,
    QrCode,
    Copy,
    Check,
    Download,
    ExternalLink,
    MousePointerClick,
    Activity,
    Calendar,
    ArrowRight,
    SlidersHorizontal,
    KeyRound,
    Tag,
    RefreshCw,
    BarChart3,
    Layers,
    AlertCircle,
    Share2,
} from 'lucide-react';
import type { DashboardStats, LinkItem, UserLimits, TagItem } from '@/types';
import { truncateUrl, formatNumber } from '@/lib/format';
import { shareShortLink } from '@/lib/share';

interface DashboardPageProps {
    stats: DashboardStats;
    recent_links: LinkItem[];
    user_tags?: TagItem[];
    user_limits?: UserLimits;
}

export default function DashboardPage({
    stats,
    recent_links = [],
    user_tags = [],
    user_limits,
}: DashboardPageProps) {
    const page = usePage<{
        flash?: {
            created_link?: LinkItem;
            success?: string;
            error?: string;
        };
    }>();

    const [heroTab, setHeroTab] = useState<'link' | 'qr'>('link');
    const [createdWithQr, setCreatedWithQr] = useState<boolean>(false);
    const [quickUrl, setQuickUrl] = useState('');
    const quickInputRef = React.useRef<HTMLInputElement | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [quickError, setQuickError] = useState<string | null>(null);
    const [latestCreated, setLatestCreated] = useState<LinkItem | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [isCopiedLatest, setIsCopiedLatest] = useState(false);
    const [isAdvancedModalOpen, setIsAdvancedModalOpen] = useState(false);
    const [qrModalLink, setQrModalLink] = useState<LinkItem | null>(null);

    // Pick up newly created link from session flash if available
    useEffect(() => {
        if (page.props.flash?.created_link) {
            setLatestCreated(page.props.flash.created_link);
        }
    }, [page.props.flash?.created_link]);

    // Live preview of auto-tag derived from domain
    const autoTagPreview = React.useMemo(() => {
        if (!quickUrl.trim()) return null;
        try {
            let parsed = quickUrl.trim();
            if (!/^https?:\/\//i.test(parsed)) {
                parsed = 'https://' + parsed;
            }
            const host = new URL(parsed).hostname.toLowerCase();
            return host.startsWith('www.') ? host.slice(4) : host;
        } catch {
            return null;
        }
    }, [quickUrl]);

    const handleQuickShorten = (e: React.FormEvent) => {
        e.preventDefault();
        setQuickError(null);

        let url = quickUrl.trim();
        if (!url) {
            setQuickError('Please paste a destination URL first.');
            quickInputRef.current?.focus();
            return;
        }

        if (!/^https?:\/\//i.test(url)) {
            url = 'https://' + url;
        }

        try {
            new URL(url);
        } catch {
            setQuickError(
                'Please enter a valid URL (e.g., https://example.com/article).',
            );
            return;
        }

        if (user_limits && !user_limits.can_create) {
            setQuickError(user_limits.error || 'Link creation limit reached.');
            return;
        }

        const willGenerateQr = heroTab === 'qr';
        setIsSubmitting(true);

        router.post(
            '/links',
            {
                original_url: url,
                generate_qr: willGenerateQr,
            },
            {
                preserveScroll: true,
                onSuccess: (pageObj) => {
                    setIsSubmitting(false);
                    setQuickUrl('');
                    setCreatedWithQr(willGenerateQr);
                    const flashCreated = (pageObj.props as any)?.flash
                        ?.created_link as LinkItem | undefined;
                    if (flashCreated) {
                        setLatestCreated(flashCreated);
                    }
                    toast.success(
                        willGenerateQr
                            ? 'Short link and QR code generated'
                            : 'Short link generated',
                    );
                },
                onError: (errors) => {
                    setIsSubmitting(false);
                    const msg =
                        errors.original_url ||
                        Object.values(errors)[0] ||
                        'Failed to create short link.';
                    setQuickError(String(msg));
                    toast.error(String(msg));
                },
            },
        );
    };

    const copyToClipboard = async (
        text: string,
        isLatest = false,
        linkId?: number,
    ) => {
        try {
            await navigator.clipboard.writeText(text);
            if (isLatest) {
                setIsCopiedLatest(true);
                setTimeout(() => setIsCopiedLatest(false), 2000);
            }
            if (linkId) {
                setCopiedId(linkId);
                setTimeout(() => setCopiedId(null), 2000);
            }
            toast.success('Short link copied to clipboard');
        } catch {
            toast.error('Failed to copy short link');
        }
    };

    const handleShare = (link: LinkItem) => {
        const shortUrl = `${window.location.origin}/${link.custom_slug || link.short_code}`;
        void shareShortLink(link, async () => {
            try {
                await navigator.clipboard.writeText(shortUrl);
                toast.success('Link copied to clipboard for sharing', {
                    description: shortUrl,
                });
            } catch {
                toast.error('Failed to copy link to clipboard');
            }
        });
    };

    return (
        <>
            <Head title="Dashboard — yink.in" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 md:p-8">
                {/* 1. Quick Shortener & QR Generator */}
                <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                    <div className="mx-auto max-w-3xl text-center">
                        {/* Mode Toggle */}
                        <div className="inline-flex items-center rounded-lg border border-border bg-muted p-1">
                            <button
                                type="button"
                                onClick={() => {
                                    setHeroTab('link');
                                    if (quickError) setQuickError(null);
                                }}
                                className={`flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                    heroTab === 'link'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Link2 className="h-4 w-4" strokeWidth={1.5} />
                                <span>Short link</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setHeroTab('qr');
                                    if (quickError) setQuickError(null);
                                }}
                                className={`flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                    heroTab === 'qr'
                                        ? 'bg-background text-foreground shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <QrCode className="h-4 w-4" strokeWidth={1.5} />
                                <span>QR code</span>
                            </button>
                        </div>

                        <h1 className="mt-4 text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                            {heroTab === 'link'
                                ? 'Shorten a destination URL'
                                : 'Generate a QR code for any link'}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {heroTab === 'link'
                                ? 'Create a trackable short link with automatic domain tagging'
                                : 'Create a short link paired with vector SVG and high-resolution PNG downloads'}
                        </p>

                        {/* Quick Shorten Input Form */}
                        <form onSubmit={handleQuickShorten} className="mt-6">
                            <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-1.5 transition-colors duration-150 focus-within:border-[var(--brand)] sm:flex-row sm:items-center">
                                <div className="relative flex flex-1 items-center">
                                    {heroTab === 'link' ? (
                                        <Link2
                                            className="absolute left-3.5 h-4 w-4 text-muted-foreground"
                                            strokeWidth={1.5}
                                        />
                                    ) : (
                                        <QrCode
                                            className="absolute left-3.5 h-4 w-4 text-muted-foreground"
                                            strokeWidth={1.5}
                                        />
                                    )}
                                    <Input
                                        ref={quickInputRef}
                                        type="text"
                                        placeholder="https://example.com/page"
                                        value={quickUrl}
                                        onChange={(e) => {
                                            setQuickUrl(e.target.value);
                                            if (quickError) setQuickError(null);
                                        }}
                                        disabled={isSubmitting}
                                        className="h-11 border-0 bg-transparent pr-4 pl-10 text-sm shadow-none focus-visible:ring-0"
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="h-11 shrink-0 gap-2 rounded-lg bg-[var(--brand)] px-5 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-[var(--brand-hover)] disabled:opacity-60"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <RefreshCw
                                                className="h-4 w-4 animate-spin"
                                                strokeWidth={1.5}
                                            />
                                            <span>
                                                {heroTab === 'qr'
                                                    ? 'Generating...'
                                                    : 'Shortening...'}
                                            </span>
                                        </>
                                    ) : heroTab === 'qr' ? (
                                        <>
                                            <QrCode
                                                className="h-4 w-4"
                                                strokeWidth={1.5}
                                            />
                                            <span>Generate QR</span>
                                        </>
                                    ) : (
                                        <>
                                            <Link2
                                                className="h-4 w-4"
                                                strokeWidth={1.5}
                                            />
                                            <span>Shorten link</span>
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Domain Auto-Tag Preview */}
                            {autoTagPreview && (
                                <div className="mt-2.5 flex items-center justify-start gap-1.5 px-2 text-xs text-muted-foreground">
                                    <Tag
                                        className="h-3.5 w-3.5 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
                                    <span>Auto tag:</span>
                                    <span className="font-mono font-medium text-[var(--brand-ink)]">
                                        #{autoTagPreview}
                                    </span>
                                </div>
                            )}

                            {/* Validation error message */}
                            {quickError && (
                                <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[var(--negative)]">
                                    <AlertCircle
                                        className="h-4 w-4 shrink-0"
                                        strokeWidth={1.5}
                                    />
                                    <span>{quickError}</span>
                                </div>
                            )}
                        </form>

                        {/* Modal trigger for advanced link settings */}
                        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                            <span>
                                Need a custom slug, tags, or expiration date?
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsAdvancedModalOpen(true)}
                                className="font-medium text-[var(--brand-ink)] hover:underline"
                            >
                                Advanced options
                            </button>
                        </div>
                    </div>

                    {/* Instant Result Box */}
                    {latestCreated && (
                        <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-border bg-muted/40 p-4 sm:p-5">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-2">
                                    <Check
                                        className="h-4 w-4 text-[var(--positive)]"
                                        strokeWidth={1.75}
                                    />
                                    <span className="text-sm font-medium text-foreground">
                                        {createdWithQr
                                            ? 'Short link and QR code ready'
                                            : 'Short link ready'}
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setLatestCreated(null)}
                                    className="text-xs text-muted-foreground hover:text-foreground"
                                >
                                    Dismiss
                                </button>
                            </div>

                            <div
                                className={`mt-4 grid grid-cols-1 gap-4 ${
                                    createdWithQr
                                        ? 'sm:grid-cols-3 sm:items-center'
                                        : ''
                                }`}
                            >
                                {createdWithQr && (
                                    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-white p-3">
                                        <img
                                            src={`/links/${latestCreated.id}/qr?format=svg&size=200`}
                                            alt="Generated QR code"
                                            className="h-32 w-32 object-contain"
                                        />
                                        <div className="mt-2 flex w-full gap-1.5">
                                            <a
                                                href={`/links/${latestCreated.id}/qr?format=svg&size=512&download=1`}
                                                download={`qr-${latestCreated.custom_slug || latestCreated.short_code}.svg`}
                                                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-border bg-background py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                                            >
                                                <Download
                                                    className="h-3.5 w-3.5 text-muted-foreground"
                                                    strokeWidth={1.5}
                                                />
                                                <span>SVG</span>
                                            </a>
                                            <a
                                                href={`/links/${latestCreated.id}/qr?format=png&size=1024&download=1`}
                                                download={`qr-${latestCreated.custom_slug || latestCreated.short_code}.png`}
                                                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-border bg-background py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                                            >
                                                <Download
                                                    className="h-3.5 w-3.5 text-muted-foreground"
                                                    strokeWidth={1.5}
                                                />
                                                <span>PNG</span>
                                            </a>
                                        </div>
                                    </div>
                                )}

                                <div
                                    className={`space-y-3 ${createdWithQr ? 'sm:col-span-2' : ''}`}
                                >
                                    <div>
                                        <h4
                                            className="text-sm font-medium break-words text-foreground"
                                            title={
                                                latestCreated.title ||
                                                latestCreated.short_code
                                            }
                                        >
                                            {latestCreated.title ||
                                                latestCreated.short_code}
                                        </h4>
                                        <p
                                            className="mt-0.5 truncate text-xs text-muted-foreground"
                                            title={latestCreated.original_url}
                                        >
                                            {truncateUrl(
                                                latestCreated.original_url,
                                                createdWithQr ? 50 : 65,
                                            )}
                                        </p>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
                                        <span className="truncate font-mono text-sm font-medium text-[var(--brand-ink)]">
                                            {window.location.origin}/
                                            {latestCreated.custom_slug ||
                                                latestCreated.short_code}
                                        </span>
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() =>
                                                copyToClipboard(
                                                    `${window.location.origin}/${latestCreated.custom_slug || latestCreated.short_code}`,
                                                    true,
                                                )
                                            }
                                            className="h-8 shrink-0 gap-1.5 rounded-md bg-[var(--brand)] px-3 text-xs font-medium text-white hover:bg-[var(--brand-hover)]"
                                        >
                                            {isCopiedLatest ? (
                                                <>
                                                    <Check
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span>Copied</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span>Copy URL</span>
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        {latestCreated.tags &&
                                        latestCreated.tags.length > 0 ? (
                                            <div className="flex flex-wrap gap-1.5">
                                                {latestCreated.tags.map((t) => (
                                                    <Badge
                                                        key={t.id}
                                                        variant="secondary"
                                                        className="font-mono text-xs"
                                                    >
                                                        #{t.name}
                                                    </Badge>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                No tags assigned
                                            </span>
                                        )}

                                        <Link
                                            href={`/analytics/${latestCreated.id}`}
                                            className="font-medium text-[var(--brand-ink)] hover:underline"
                                        >
                                            View analytics
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* 2. Quick Shortcuts */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    <button
                        type="button"
                        onClick={() => setIsAdvancedModalOpen(true)}
                        className="flex flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-colors duration-150 hover:bg-muted/40"
                    >
                        <SlidersHorizontal
                            className="h-4 w-4 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <h4 className="mt-3 text-sm font-medium text-foreground">
                            Advanced shortener
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Custom slug, tags, and expiry
                        </p>
                    </button>

                    <Link
                        href="/links"
                        className="flex flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-colors duration-150 hover:bg-muted/40"
                    >
                        <Link2
                            className="h-4 w-4 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <h4 className="mt-3 text-sm font-medium text-foreground">
                            Links
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Search, filter, and edit URLs
                        </p>
                    </Link>

                    <Link
                        href="/qr-codes"
                        className="flex flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-colors duration-150 hover:bg-muted/40"
                    >
                        <QrCode
                            className="h-4 w-4 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <h4 className="mt-3 text-sm font-medium text-foreground">
                            QR codes
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            SVG and PNG download gallery
                        </p>
                    </Link>

                    <Link
                        href="/api-keys"
                        className="flex flex-col items-start rounded-xl border border-border bg-card p-4 text-left transition-colors duration-150 hover:bg-muted/40"
                    >
                        <KeyRound
                            className="h-4 w-4 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <h4 className="mt-3 text-sm font-medium text-foreground">
                            Developer access
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            REST API keys and quotas
                        </p>
                    </Link>
                </div>

                {/* 3. Metric Summary Cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total links
                                </span>
                                <Layers className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Created across account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total clicks
                                </span>
                                <MousePointerClick
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                All recorded engagements
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Active links
                                </span>
                                <Activity
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.active_links)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Live and redirecting
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Daily limit
                                </span>
                                <Calendar
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {user_limits?.daily_limit === null ? (
                                    'Unlimited'
                                ) : (
                                    <>
                                        {user_limits?.daily_used ?? 0}
                                        <span className="text-sm font-normal text-muted-foreground">
                                            /{user_limits?.daily_limit ?? 50}
                                        </span>
                                    </>
                                )}
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground tabular-nums">
                                {user_limits?.daily_limit === null
                                    ? 'No daily cap'
                                    : `${Math.max(0, (user_limits?.daily_limit ?? 50) - (user_limits?.daily_used ?? 0))} remaining today`}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* 4. Recent Links */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-medium text-foreground sm:text-lg">
                                Recent links
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Most recently created short URLs and click
                                totals
                            </p>
                        </div>
                        <Link
                            href="/links"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-ink)] hover:underline sm:text-sm"
                        >
                            <span>View all links</span>
                            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                        </Link>
                    </div>

                    {recent_links.length > 0 ? (
                        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                            {recent_links.map((link) => {
                                const isCopied = copiedId === link.id;
                                const shortUrl = `${window.location.origin}/${link.custom_slug || link.short_code}`;

                                return (
                                    <div
                                        key={link.id}
                                        className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/30">
                                                <LinkThumbnail
                                                    url={link.original_url}
                                                    ogImage={link.og_image_url}
                                                    title={link.title}
                                                />
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3
                                                        className="text-sm font-medium break-words text-foreground"
                                                        title={
                                                            link.title ||
                                                            link.short_code
                                                        }
                                                    >
                                                        {link.title ||
                                                            link.short_code}
                                                    </h3>
                                                    <span
                                                        className={`inline-flex h-2 w-2 rounded-full ${
                                                            link.is_active
                                                                ? 'bg-[var(--positive)]'
                                                                : 'bg-amber-500'
                                                        }`}
                                                        title={
                                                            link.is_active
                                                                ? 'Active'
                                                                : 'Paused'
                                                        }
                                                    />
                                                </div>

                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <span
                                                        className="max-w-[200px] truncate sm:max-w-md"
                                                        title={
                                                            link.original_url
                                                        }
                                                    >
                                                        {truncateUrl(
                                                            link.original_url,
                                                            45,
                                                        )}
                                                    </span>
                                                    <a
                                                        href={link.original_url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="hover:text-foreground"
                                                    >
                                                        <ExternalLink
                                                            className="h-3.5 w-3.5"
                                                            strokeWidth={1.5}
                                                        />
                                                    </a>
                                                </div>

                                                {link.tags &&
                                                    link.tags.length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                            {link.tags.map(
                                                                (t) => (
                                                                    <span
                                                                        key={
                                                                            t.id
                                                                        }
                                                                        className="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground"
                                                                    >
                                                                        #
                                                                        {t.name}
                                                                    </span>
                                                                ),
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2.5 pt-2 sm:justify-end sm:pt-0">
                                            <div className="flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                                                <MousePointerClick
                                                    className="h-3.5 w-3.5"
                                                    strokeWidth={1.5}
                                                />
                                                <span>
                                                    {formatNumber(
                                                        link.total_clicks,
                                                    )}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2 py-1">
                                                <span className="font-mono text-xs font-medium text-[var(--brand-ink)]">
                                                    {window.location.host}/
                                                    {link.custom_slug ||
                                                        link.short_code}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        copyToClipboard(
                                                            shortUrl,
                                                            false,
                                                            link.id,
                                                        )
                                                    }
                                                    className="rounded p-1 text-muted-foreground hover:bg-background hover:text-foreground"
                                                    title="Copy link"
                                                >
                                                    {isCopied ? (
                                                        <Check
                                                            className="h-3.5 w-3.5 text-[var(--positive)]"
                                                            strokeWidth={1.5}
                                                        />
                                                    ) : (
                                                        <Copy
                                                            className="h-3.5 w-3.5"
                                                            strokeWidth={1.5}
                                                        />
                                                    )}
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleShare(link)
                                                }
                                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                                title="Share link"
                                            >
                                                <Share2
                                                    className="h-4 w-4"
                                                    strokeWidth={1.5}
                                                />
                                            </button>

                                            {Boolean(link.has_qr) && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setQrModalLink(link)
                                                    }
                                                    className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                                    title="View QR code"
                                                >
                                                    <QrCode
                                                        className="h-4 w-4"
                                                        strokeWidth={1.5}
                                                    />
                                                </button>
                                            )}

                                            <Link
                                                href={`/analytics/${link.id}`}
                                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                                title="View analytics"
                                            >
                                                <BarChart3
                                                    className="h-4 w-4"
                                                    strokeWidth={1.5}
                                                />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-8 text-center">
                            <Link2
                                className="h-6 w-6 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            <h4 className="mt-3 text-sm font-medium text-foreground">
                                No links created yet
                            </h4>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Paste a destination URL above to create your
                                first short link and QR code.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Advanced Shorten Modal */}
            <ShortenModal
                isOpen={isAdvancedModalOpen}
                onClose={() => setIsAdvancedModalOpen(false)}
                availableTags={user_tags}
                userLimits={user_limits}
            />

            {/* QR Modal */}
            <QrModal
                link={qrModalLink}
                isOpen={Boolean(qrModalLink)}
                onClose={() => setQrModalLink(null)}
            />
        </>
    );
}
