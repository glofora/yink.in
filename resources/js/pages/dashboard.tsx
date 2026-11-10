import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ShortenModal } from '@/components/shorten-modal';
import { QrModal } from '@/components/qr-modal';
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
    Globe,
} from 'lucide-react';
import type { DashboardStats, LinkItem, UserLimits, TagItem } from '@/types';
import { truncateUrl, formatNumber } from '@/lib/format';

interface LinkThumbnailProps {
    url: string;
    ogImage?: string | null;
    title?: string | null;
}

function LinkThumbnail({ url, ogImage, title }: LinkThumbnailProps) {
    const [imgError, setImgError] = useState(false);
    const [faviconError, setFaviconError] = useState(false);

    const domain = React.useMemo(() => {
        try {
            const trimmed = url.trim();
            const withProto =
                trimmed.startsWith('http://') || trimmed.startsWith('https://')
                    ? trimmed
                    : `https://${trimmed}`;
            const parsed = new URL(withProto);
            return parsed.hostname.replace(/^www\./, '');
        } catch {
            return '';
        }
    }, [url]);

    const faviconUrl = domain
        ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
        : null;

    if (ogImage && !imgError) {
        return (
            <img
                src={ogImage}
                alt={title || domain || 'Preview'}
                loading="lazy"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
            />
        );
    }

    if (faviconUrl && !faviconError) {
        return (
            <div className="flex h-full w-full items-center justify-center bg-muted/40 p-2">
                <img
                    src={faviconUrl}
                    alt={domain}
                    loading="lazy"
                    onError={() => setFaviconError(true)}
                    className="h-6 w-6 rounded-xs object-contain transition-transform duration-200 group-hover/thumb:scale-110 sm:h-7 sm:w-7"
                />
            </div>
        );
    }

    return (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500/10 to-purple-500/10 text-indigo-500">
            <Globe className="h-5 w-5 transition-transform duration-200 group-hover/thumb:scale-110 sm:h-6 sm:w-6" />
        </div>
    );
}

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
            { original_url: url },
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
                            ? 'Short link & QR code generated successfully!'
                            : 'Short link generated successfully!',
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
            toast.success('Short link copied to clipboard!');
        } catch {
            toast.error('Failed to copy short link.');
        }
    };

    const handleShare = async (link: LinkItem) => {
        const shortUrl = `${window.location.origin}/${link.custom_slug || link.short_code}`;
        const shareData = {
            title: link.title || link.custom_slug || link.short_code,
            text: `Short link for ${link.title || link.custom_slug || link.short_code}: ${shortUrl}`,
            url: shortUrl,
        };

        if (
            typeof navigator !== 'undefined' &&
            navigator.share &&
            navigator.canShare &&
            navigator.canShare(shareData)
        ) {
            try {
                await navigator.share(shareData);
                return;
            } catch (err: unknown) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return;
                }
            }
        }

        try {
            await navigator.clipboard.writeText(shortUrl);
            toast.success('Link copied to clipboard for sharing!', {
                description: shortUrl,
            });
        } catch {
            toast.error('Failed to copy link to clipboard');
        }
    };

    return (
        <>
            <Head title="Dashboard - Quick Shortener & QR Studio" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-3 pt-4 sm:p-6 md:p-8">
                {/* 1. HERO SECTION (FIRST PRIORITY): Two Tabs - Short Link & QR Code */}
                <div className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-linear-to-b from-indigo-500/10 via-indigo-500/5 to-transparent p-4 shadow-sm sm:p-7 md:p-8 dark:from-indigo-950/40 dark:via-background dark:to-background">
                    <div className="relative z-10 mx-auto max-w-3xl text-center">
                        {/* Two Tabs: Short Link & QR Code */}
                        <div className="inline-flex items-center rounded-xl border border-border/70 bg-background/90 p-1 shadow-2xs backdrop-blur-md">
                            <button
                                type="button"
                                onClick={() => {
                                    setHeroTab('link');
                                    if (quickError) setQuickError(null);
                                }}
                                className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                                    heroTab === 'link'
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Link2 className="h-4 w-4" />
                                <span>Short Link</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setHeroTab('qr');
                                    if (quickError) setQuickError(null);
                                }}
                                className={`flex items-center gap-2 rounded-lg px-4 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                                    heroTab === 'qr'
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <QrCode className="h-4 w-4" />
                                <span>QR Code</span>
                            </button>
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                            {heroTab === 'link'
                                ? 'Paste a Link, Get Short URL Instantly'
                                : 'Paste a Link, Generate QR Code Instantly'}
                        </h1>
                        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                            {heroTab === 'link'
                                ? 'Generate clean, trackable short URLs in one click. Fast, reliable, and share-ready.'
                                : 'Generate crisp vector SVG and high-resolution PNG QR codes ready for print and packaging.'}
                        </p>

                        {/* Quick Shorten Input Form */}
                        <form
                            onSubmit={handleQuickShorten}
                            className="mt-5 sm:mt-6"
                        >
                            <div className="relative flex flex-col gap-2 rounded-xl border border-border/80 bg-background/95 p-1.5 shadow-md backdrop-blur-md transition-all focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 sm:flex-row sm:items-center">
                                <div className="relative flex flex-1 items-center">
                                    {heroTab === 'link' ? (
                                        <Link2 className="absolute left-3.5 h-5 w-5 text-muted-foreground" />
                                    ) : (
                                        <QrCode className="absolute left-3.5 h-5 w-5 text-muted-foreground" />
                                    )}
                                    <Input
                                        type="text"
                                        placeholder={
                                            heroTab === 'link'
                                                ? 'Paste destination URL to shorten (e.g. https://...)'
                                                : 'Paste destination URL to generate QR code (e.g. https://...)'
                                        }
                                        value={quickUrl}
                                        onChange={(e) => {
                                            setQuickUrl(e.target.value);
                                            if (quickError) setQuickError(null);
                                        }}
                                        disabled={isSubmitting}
                                        className="h-12 border-0 bg-transparent pr-4 pl-11 text-sm shadow-none focus-visible:ring-0 sm:text-base"
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isSubmitting || !quickUrl.trim()}
                                    className="h-11 shrink-0 gap-2 bg-indigo-600 px-6 font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <RefreshCw className="h-4 w-4 animate-spin" />
                                            <span>
                                                {heroTab === 'qr'
                                                    ? 'Generating QR...'
                                                    : 'Shortening...'}
                                            </span>
                                        </>
                                    ) : heroTab === 'qr' ? (
                                        <>
                                            <QrCode className="h-4 w-4" />
                                            <span>Generate QR Code</span>
                                        </>
                                    ) : (
                                        <>
                                            <Link2 className="h-4 w-4" />
                                            <span>Shorten Link</span>
                                        </>
                                    )}
                                </Button>
                            </div>

                            {/* Domain Auto-Tag Preview */}
                            {autoTagPreview && (
                                <div className="mt-2.5 flex items-center justify-start gap-1.5 px-2 text-xs text-muted-foreground">
                                    <Tag className="h-3 w-3 text-indigo-500" />
                                    <span>Auto-domain tag:</span>
                                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                        #{autoTagPreview}
                                    </span>
                                </div>
                            )}

                            {/* Validation error message */}
                            {quickError && (
                                <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-500">
                                    <AlertCircle className="h-4 w-4 shrink-0" />
                                    <span>{quickError}</span>
                                </div>
                            )}
                        </form>

                        {/* Modal trigger for advanced link settings */}
                        <div className="mt-3.5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                            <span>
                                Need custom slug, specific tags, or expiration
                                date?
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsAdvancedModalOpen(true)}
                                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                                Open Advanced Shortener &rarr;
                            </button>
                        </div>
                    </div>

                    {/* Instant Result Box (shown immediately when a link is created) */}
                    {latestCreated && (
                        <div className="relative z-10 mx-auto mt-6 max-w-3xl rounded-xl border border-emerald-500/30 bg-background/95 p-4 shadow-lg backdrop-blur-md sm:p-6 dark:bg-card/95">
                            <div className="flex items-center justify-between border-b border-border/60 pb-3">
                                <div className="flex items-center gap-2">
                                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                                        <Check className="h-4 w-4" />
                                    </div>
                                    <span className="text-sm font-bold text-foreground">
                                        {createdWithQr
                                            ? 'Short Link & QR Code Generated Successfully!'
                                            : 'Short Link Created Successfully!'}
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

                            {/* Result Content: 2-column if QR opted-in, or clean 1-column if Link only */}
                            {createdWithQr ? (
                                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-center">
                                    {/* QR Code Preview */}
                                    <div className="flex flex-col items-center justify-center rounded-lg border border-border/60 bg-white p-3 shadow-2xs">
                                        <img
                                            src={`/links/${latestCreated.id}/qr?format=svg&size=200`}
                                            alt="Generated QR Code"
                                            className="h-32 w-32 object-contain"
                                        />
                                        <div className="mt-2 flex w-full gap-1.5">
                                            <a
                                                href={`/links/${latestCreated.id}/qr?format=svg&size=512&download=1`}
                                                download={`qr-${latestCreated.custom_slug || latestCreated.short_code}.svg`}
                                                className="flex flex-1 items-center justify-center gap-1 rounded border border-border bg-background py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                                            >
                                                <Download className="h-3 w-3 text-indigo-500" />
                                                <span>SVG</span>
                                            </a>
                                            <a
                                                href={`/links/${latestCreated.id}/qr?format=png&size=1024&download=1`}
                                                download={`qr-${latestCreated.custom_slug || latestCreated.short_code}.png`}
                                                className="flex flex-1 items-center justify-center gap-1 rounded border border-border bg-background py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
                                            >
                                                <Download className="h-3 w-3 text-emerald-500" />
                                                <span>PNG</span>
                                            </a>
                                        </div>
                                    </div>

                                    {/* Short URL Details & Copy */}
                                    <div className="space-y-3 sm:col-span-2">
                                        <div>
                                            <h4
                                                className="truncate text-sm font-bold text-foreground"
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
                                                title={
                                                    latestCreated.original_url
                                                }
                                            >
                                                {truncateUrl(
                                                    latestCreated.original_url,
                                                    50,
                                                )}
                                            </p>
                                        </div>

                                        {/* Copyable Short URL bar */}
                                        <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/5 px-3 py-2">
                                            <span className="truncate font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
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
                                                className="h-8 shrink-0 gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                                            >
                                                {isCopiedLatest ? (
                                                    <>
                                                        <Check className="h-3.5 w-3.5" />
                                                        <span>Copied!</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="h-3.5 w-3.5" />
                                                        <span>Copy URL</span>
                                                    </>
                                                )}
                                            </Button>
                                        </div>

                                        {/* Tags & Quick action navigation */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                            {latestCreated.tags &&
                                            latestCreated.tags.length > 0 ? (
                                                <div className="flex flex-wrap gap-1">
                                                    {latestCreated.tags.map(
                                                        (t) => (
                                                            <Badge
                                                                key={t.id}
                                                                variant="secondary"
                                                                className="text-[10px]"
                                                            >
                                                                #{t.name}
                                                            </Badge>
                                                        ),
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-muted-foreground">
                                                    No custom tags assigned
                                                </span>
                                            )}

                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/analytics/${latestCreated.id}`}
                                                    className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                                                >
                                                    View Live Analytics &rarr;
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* Clean 1-Column Short URL Card (No QR generated unless opted in) */
                                <div className="mt-4 space-y-3">
                                    <div>
                                        <h4
                                            className="truncate text-sm font-bold text-foreground"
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
                                                65,
                                            )}
                                        </p>
                                    </div>

                                    {/* Copyable Short URL bar */}
                                    <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/5 px-3 py-2">
                                        <span className="truncate font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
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
                                            className="h-8 shrink-0 gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                                        >
                                            {isCopiedLatest ? (
                                                <>
                                                    <Check className="h-3.5 w-3.5" />
                                                    <span>Copied!</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="h-3.5 w-3.5" />
                                                    <span>Copy URL</span>
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    {/* Bottom controls: Tags, Analytics, and View QR button */}
                                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                                        {latestCreated.tags &&
                                        latestCreated.tags.length > 0 ? (
                                            <div className="flex flex-wrap gap-1">
                                                {latestCreated.tags.map((t) => (
                                                    <Badge
                                                        key={t.id}
                                                        variant="secondary"
                                                        className="text-[10px]"
                                                    >
                                                        #{t.name}
                                                    </Badge>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-[11px] text-muted-foreground">
                                                No custom tags assigned
                                            </span>
                                        )}

                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setQrModalLink(
                                                        latestCreated,
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                                            >
                                                <QrCode className="h-3.5 w-3.5" />
                                                <span>
                                                    View / Download QR &rarr;
                                                </span>
                                            </button>

                                            <Link
                                                href={`/analytics/${latestCreated.id}`}
                                                className="font-medium text-muted-foreground hover:text-foreground"
                                            >
                                                Analytics &rarr;
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* 2. QUICK ACTIONS & PLATFORM SHORTCUTS */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
                    <button
                        type="button"
                        onClick={() => setIsAdvancedModalOpen(true)}
                        className="group flex flex-col items-start rounded-xl border border-border/70 bg-card p-3 text-left transition-all hover:border-indigo-500/50 hover:bg-muted/30 sm:p-4"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/20 dark:text-indigo-400">
                            <SlidersHorizontal className="h-4 w-4" />
                        </div>
                        <h4 className="mt-2.5 text-xs font-bold text-foreground sm:text-sm">
                            Advanced Shortener
                        </h4>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Custom slug, tags & expiry
                        </p>
                    </button>

                    <Link
                        href="/links"
                        className="group flex flex-col items-start rounded-xl border border-border/70 bg-card p-3 text-left transition-all hover:border-indigo-500/50 hover:bg-muted/30 sm:p-4"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/20 dark:text-indigo-400">
                            <Link2 className="h-4 w-4" />
                        </div>
                        <h4 className="mt-2.5 text-xs font-bold text-foreground sm:text-sm">
                            Links List
                        </h4>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Search, tag filters & edit
                        </p>
                    </Link>

                    <Link
                        href="/qr-codes"
                        className="group flex flex-col items-start rounded-xl border border-border/70 bg-card p-3 text-left transition-all hover:border-indigo-500/50 hover:bg-muted/30 sm:p-4"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/20 dark:text-indigo-400">
                            <QrCode className="h-4 w-4" />
                        </div>
                        <h4 className="mt-2.5 text-xs font-bold text-foreground sm:text-sm">
                            QR Codes Studio
                        </h4>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            High-res SVG & PNG gallery
                        </p>
                    </Link>

                    <Link
                        href="/api-keys"
                        className="group flex flex-col items-start rounded-xl border border-border/70 bg-card p-3 text-left transition-all hover:border-indigo-500/50 hover:bg-muted/30 sm:p-4"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/20 dark:text-indigo-400">
                            <KeyRound className="h-4 w-4" />
                        </div>
                        <h4 className="mt-2.5 text-xs font-bold text-foreground sm:text-sm">
                            API & Dev Access
                        </h4>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                            REST endpoints & quotas
                        </p>
                    </Link>
                </div>

                {/* 3. METRIC STATISTICS & LIMIT CARDS */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    <Card className="border-border/70 shadow-xs">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total Links
                                </span>
                                <Layers className="h-4 w-4 text-indigo-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-foreground sm:text-2xl">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Active across account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-xs">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total Clicks
                                </span>
                                <MousePointerClick className="h-4 w-4 text-emerald-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-foreground sm:text-2xl">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Real-time engagements
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-xs">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Active Links
                                </span>
                                <Activity className="h-4 w-4 text-indigo-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-foreground sm:text-2xl">
                                {formatNumber(stats.active_links)}
                            </div>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                Live & redirecting
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-xs">
                        <CardContent className="p-3 sm:p-4">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Daily Limit
                                </span>
                                <Calendar className="h-4 w-4 text-amber-500" />
                            </div>
                            <div className="mt-1 text-lg font-extrabold text-foreground sm:text-2xl">
                                {user_limits?.daily_limit === null ? (
                                    'Unlimited'
                                ) : (
                                    <>
                                        {user_limits?.daily_used ?? 0}
                                        <span className="text-xs font-normal text-muted-foreground sm:text-sm">
                                            /{user_limits?.daily_limit ?? 50}
                                        </span>
                                    </>
                                )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                {user_limits?.daily_limit === null
                                    ? 'Unlimited quota'
                                    : `${Math.max(0, (user_limits?.daily_limit ?? 50) - (user_limits?.daily_used ?? 0))} remaining today`}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* 4. RECENT ACTIVITY / LINKS STREAM */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-foreground sm:text-lg">
                                Recent Links & Activity
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                Your most recently created shortened links and
                                their engagement
                            </p>
                        </div>
                        <Link
                            href="/links"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 sm:text-sm dark:text-indigo-400"
                        >
                            <span>View all links</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>

                    {recent_links.length > 0 ? (
                        <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card">
                            {recent_links.map((link) => {
                                const isCopied = copiedId === link.id;
                                const shortUrl = `${window.location.origin}/${link.custom_slug || link.short_code}`;

                                return (
                                    <div
                                        key={link.id}
                                        className="flex flex-col gap-3 p-3 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                                    >
                                        {/* Left: OG Image/Favicon Thumbnail + Title, Destination, Tags */}
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            {/* Thumbnail */}
                                            <div className="group/thumb relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted/30 shadow-2xs sm:h-14 sm:w-14">
                                                <LinkThumbnail
                                                    url={link.original_url}
                                                    ogImage={link.og_image_url}
                                                    title={link.title}
                                                />
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <h3
                                                        className="truncate text-xs font-bold text-foreground sm:text-sm"
                                                        title={
                                                            link.title ||
                                                            link.short_code
                                                        }
                                                    >
                                                        {link.title ||
                                                            link.short_code}
                                                    </h3>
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
                                                        <ExternalLink className="h-3 w-3" />
                                                    </a>
                                                </div>

                                                {/* Tags */}
                                                {link.tags &&
                                                    link.tags.length > 0 && (
                                                        <div className="flex flex-wrap gap-1 pt-0.5">
                                                            {link.tags.map(
                                                                (t) => (
                                                                    <span
                                                                        key={
                                                                            t.id
                                                                        }
                                                                        className="py-0.2 inline-flex items-center rounded bg-indigo-500/10 px-1.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-400"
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

                                        {/* Right: Short URL pill, clicks, and action shortcuts */}
                                        <div className="flex items-center justify-between gap-2.5 pt-2 sm:justify-end sm:pt-0">
                                            <div className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                                                <MousePointerClick className="h-3.5 w-3.5 text-indigo-500" />
                                                <span>
                                                    {formatNumber(
                                                        link.total_clicks,
                                                    )}
                                                </span>
                                            </div>

                                            {/* Short URL with copy */}
                                            <div className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 py-1">
                                                <span className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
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
                                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="h-3.5 w-3.5" />
                                                    )}
                                                </button>
                                            </div>

                                            {/* Share button */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleShare(link)
                                                }
                                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                title="Share link"
                                            >
                                                <Share2 className="h-4 w-4" />
                                            </button>

                                            {/* QR button */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setQrModalLink(link)
                                                }
                                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                title="View QR Code"
                                            >
                                                <QrCode className="h-4 w-4" />
                                            </button>

                                            {/* Analytics link */}
                                            <Link
                                                href={`/analytics/${link.id}`}
                                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                                title="View Analytics"
                                            >
                                                <BarChart3 className="h-4 w-4" />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/10 p-8 text-center">
                            <Link2 className="h-8 w-8 text-muted-foreground/60" />
                            <h4 className="mt-2 text-sm font-bold text-foreground">
                                No links created yet
                            </h4>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Paste any long URL into the generator above to
                                create your first short link and QR code!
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
