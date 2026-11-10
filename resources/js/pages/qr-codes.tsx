import React, { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ShortenModal } from '@/components/shorten-modal';
import { QrModal } from '@/components/qr-modal';
import { toast } from 'sonner';
import {
    Search,
    Copy,
    Check,
    BarChart3,
    QrCode as QrCodeIcon,
    Download,
    ExternalLink,
    MousePointerClick,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    X,
    RotateCcw,
    SlidersHorizontal,
    ArrowUpDown,
    Tag,
    Plus,
    Maximize2,
} from 'lucide-react';
import type {
    PaginatedLinks,
    DashboardStats,
    LinkItem,
    DashboardFilters,
    DashboardCounts,
    UserLimits,
    TagItem,
} from '@/types';
import { truncateUrl, formatNumber } from '@/lib/format';

interface QrCodesPageProps {
    links: PaginatedLinks;
    filters: DashboardFilters;
    counts?: DashboardCounts;
    stats: DashboardStats;
    user_limits?: UserLimits;
    user_tags?: TagItem[];
}

function getPaginationPages(
    currentPage: number,
    lastPage: number,
): (number | string)[] {
    if (lastPage <= 7) {
        return Array.from({ length: lastPage }, (_, i) => i + 1);
    }
    if (currentPage <= 4) {
        return [1, 2, 3, 4, 5, '...', lastPage];
    }
    if (currentPage >= lastPage - 3) {
        return [
            1,
            '...',
            lastPage - 4,
            lastPage - 3,
            lastPage - 2,
            lastPage - 1,
            lastPage,
        ];
    }
    return [
        1,
        '...',
        currentPage - 1,
        currentPage,
        currentPage + 1,
        '...',
        lastPage,
    ];
}

function getSortLabel(sort: string): string {
    switch (sort) {
        case 'oldest':
            return 'Oldest';
        case 'most_clicks':
            return 'Most Scans';
        case 'least_clicks':
            return 'Least Scans';
        case 'title_asc':
            return 'Title (A → Z)';
        case 'title_desc':
            return 'Title (Z → A)';
        case 'newest':
        default:
            return 'Newest';
    }
}

export default function QrCodesPage({
    links,
    filters,
    counts,
    user_limits,
    user_tags = [],
}: QrCodesPageProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [zoomLink, setZoomLink] = useState<LinkItem | null>(null);

    const activeStatus = filters.status || 'all';
    const activeSort = filters.sort || 'newest';
    const activeTag = filters.tag || '';
    const activePerPage = filters.per_page || 12;

    const hasActiveFilters = Boolean(
        searchTerm.trim() ||
        (activeStatus && activeStatus !== 'all') ||
        activeTag ||
        (activeSort && activeSort !== 'newest') ||
        (activePerPage && Number(activePerPage) !== 12),
    );

    const updateQuery = (
        newParams: Record<string, string | number | undefined | null>,
    ) => {
        const query: Record<string, string | number> = {};

        const search =
            newParams.search !== undefined
                ? newParams.search
                : searchTerm.trim();
        const status =
            newParams.status !== undefined ? newParams.status : activeStatus;
        const tag = newParams.tag !== undefined ? newParams.tag : activeTag;
        const sort = newParams.sort !== undefined ? newParams.sort : activeSort;
        const perPage =
            newParams.per_page !== undefined
                ? newParams.per_page
                : activePerPage;
        const page = newParams.page !== undefined ? newParams.page : undefined;

        if (search && String(search).trim())
            query.search = String(search).trim();
        if (status && status !== 'all') query.status = String(status);
        if (tag && String(tag).trim()) query.tag = String(tag).trim();
        if (sort && sort !== 'newest') query.sort = String(sort);
        if (perPage && Number(perPage) !== 12) query.per_page = Number(perPage);
        if (page && Number(page) > 1) query.page = Number(page);

        router.get('/qr-codes', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateQuery({
            search: searchTerm.trim() || undefined,
            page: undefined,
        });
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        updateQuery({ search: undefined, page: undefined });
    };

    const handleStatusChange = (
        status: 'all' | 'active' | 'paused' | 'expired',
    ) => {
        updateQuery({
            status: status === 'all' ? undefined : status,
            page: undefined,
        });
    };

    const handleSortChange = (sort: string) => {
        updateQuery({
            sort: sort === 'newest' ? undefined : sort,
            page: undefined,
        });
    };

    const handleTagChange = (tag: string) => {
        updateQuery({
            tag: tag === 'all' || !tag ? undefined : tag,
            page: undefined,
        });
    };

    const handlePerPageChange = (perPage: string) => {
        updateQuery({
            per_page: Number(perPage) === 12 ? undefined : perPage,
            page: undefined,
        });
    };

    const handleResetAllFilters = () => {
        setSearchTerm('');
        router.get(
            '/qr-codes',
            {},
            { preserveState: false, preserveScroll: true },
        );
    };

    const copyShortUrl = async (link: LinkItem) => {
        const shortUrl = `${window.location.origin}/${link.custom_slug || link.short_code}`;
        try {
            await navigator.clipboard.writeText(shortUrl);
            setCopiedId(link.id);
            toast.success('Short link copied to clipboard!');
            setTimeout(() => setCopiedId(null), 2000);
        } catch {
            toast.error('Failed to copy link.');
        }
    };

    const tabCounts = useMemo(() => {
        return {
            all: counts?.all ?? links.total,
            active: counts?.active ?? 0,
            paused: counts?.paused ?? 0,
            expired: counts?.expired ?? 0,
        };
    }, [counts, links.total]);

    return (
        <>
            <Head title="QR Codes Studio - High-Resolution SVG & PNG Codes" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 p-3 pt-4 sm:space-y-6 sm:p-6 md:p-8">
                {/* Header & Primary Action */}
                <div className="flex items-center justify-between gap-3 border-b pb-3 sm:pb-5">
                    <div>
                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                                <QrCodeIcon className="h-5 w-5" />
                            </div>
                            <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                                QR Codes Studio
                            </h1>
                        </div>
                        <p className="mt-1 hidden text-xs text-muted-foreground sm:block sm:text-sm">
                            Browse, filter, preview, and download crisp vector
                            SVG and high-resolution PNG QR codes for your short
                            links.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex shrink-0 items-center gap-1.5 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                        <Plus className="h-4 w-4" />
                        <span>New QR Code</span>
                    </Button>
                </div>

                {/* Bitly-Style Unified Filter Bar */}
                <div className="rounded-xl border border-border/70 bg-card p-3 shadow-2xs">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        {/* Search Input */}
                        <form
                            onSubmit={handleSearchSubmit}
                            className="relative flex-1"
                        >
                            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Search QR codes by title, URL, slug, or tag..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-9 w-full bg-background pr-9 pl-9 text-xs sm:text-sm"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={handleClearSearch}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    title="Clear search"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </form>

                        {/* Filter Controls Row */}
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Status Dropdown */}
                            <Select
                                value={activeStatus}
                                onValueChange={(val) =>
                                    handleStatusChange(
                                        val as
                                            | 'all'
                                            | 'active'
                                            | 'paused'
                                            | 'expired',
                                    )
                                }
                            >
                                <SelectTrigger className="h-9 min-w-[125px] text-xs">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    <SelectItem value="all">
                                        <span>
                                            All Statuses ({tabCounts.all})
                                        </span>
                                    </SelectItem>
                                    <SelectItem value="active">
                                        <div className="flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                            <span>
                                                Active ({tabCounts.active})
                                            </span>
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="paused">
                                        <div className="flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                                            <span>
                                                Paused ({tabCounts.paused})
                                            </span>
                                        </div>
                                    </SelectItem>
                                    <SelectItem value="expired">
                                        <div className="flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full bg-rose-500" />
                                            <span>
                                                Expired ({tabCounts.expired})
                                            </span>
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Tag Dropdown (Only dropdown kept, repeat pills removed) */}
                            {user_tags.length > 0 && (
                                <Select
                                    value={activeTag || 'all'}
                                    onValueChange={handleTagChange}
                                >
                                    <SelectTrigger className="h-9 min-w-[125px] text-xs">
                                        <Tag className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                        <SelectValue placeholder="All Tags" />
                                    </SelectTrigger>
                                    <SelectContent
                                        align="end"
                                        className="max-h-64"
                                    >
                                        <SelectItem value="all">
                                            <span>
                                                All Tags ({tabCounts.all})
                                            </span>
                                        </SelectItem>
                                        {user_tags.map((t) => (
                                            <SelectItem
                                                key={t.id}
                                                value={t.name}
                                            >
                                                <div className="flex w-full items-center justify-between gap-3">
                                                    <span className="truncate">
                                                        #{t.name}
                                                    </span>
                                                    {typeof t.links_count ===
                                                        'number' && (
                                                        <span className="text-[10px] text-muted-foreground">
                                                            ({t.links_count})
                                                        </span>
                                                    )}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            {/* Sort Selector */}
                            <Select
                                value={activeSort}
                                onValueChange={handleSortChange}
                            >
                                <SelectTrigger className="h-9 min-w-[125px] text-xs">
                                    <ArrowUpDown className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                    <SelectValue placeholder="Sort" />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    <SelectItem value="newest">
                                        Newest first
                                    </SelectItem>
                                    <SelectItem value="oldest">
                                        Oldest first
                                    </SelectItem>
                                    <SelectItem value="most_clicks">
                                        Most scans / clicks
                                    </SelectItem>
                                    <SelectItem value="least_clicks">
                                        Least clicks
                                    </SelectItem>
                                    <SelectItem value="title_asc">
                                        Title (A → Z)
                                    </SelectItem>
                                    <SelectItem value="title_desc">
                                        Title (Z → A)
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Per-Page Selector */}
                            <Select
                                value={String(activePerPage)}
                                onValueChange={handlePerPageChange}
                            >
                                <SelectTrigger className="h-9 w-[100px] text-xs">
                                    <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                    <SelectValue placeholder="Rows" />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    <SelectItem value="12">
                                        12 / page
                                    </SelectItem>
                                    <SelectItem value="24">
                                        24 / page
                                    </SelectItem>
                                    <SelectItem value="48">
                                        48 / page
                                    </SelectItem>
                                    <SelectItem value="96">
                                        96 / page
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Active Filter Chips (Bitly-style, only shown when filtered) */}
                    {hasActiveFilters && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border/50 pt-2.5 text-xs">
                            <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                                Filters:
                            </span>

                            {searchTerm.trim() && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    <span>
                                        Search: &ldquo;{searchTerm.trim()}
                                        &rdquo;
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearSearch}
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
                                        title="Clear search"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}

                            {activeStatus !== 'all' && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    <span className="capitalize">
                                        Status: {activeStatus}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleStatusChange('all')
                                        }
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
                                        title="Clear status filter"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}

                            {activeTag && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                    <Tag className="h-3 w-3" />
                                    <span>#{activeTag}</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateQuery({
                                                tag: undefined,
                                                page: undefined,
                                            })
                                        }
                                        className="ml-0.5 rounded p-0.5 hover:bg-indigo-500/20"
                                        title="Clear tag filter"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}

                            {activeSort !== 'newest' && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    <span>
                                        Sort: {getSortLabel(activeSort)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSortChange('newest')
                                        }
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
                                        title="Reset sort"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}

                            {Number(activePerPage) !== 12 && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    <span>{activePerPage} / page</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handlePerPageChange('12')
                                        }
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
                                        title="Reset per page"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleResetAllFilters}
                                className="ml-auto h-6 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reset all</span>
                            </Button>
                        </div>
                    )}
                </div>

                {/* QR Cards Grid */}
                {links.data.length > 0 ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
                        {links.data.map((link) => {
                            const isCopied = copiedId === link.id;
                            const isLinkExpired =
                                link.expires_at &&
                                new Date(link.expires_at) <= new Date();
                            const isPaused = !link.is_active;

                            const qrPreviewUrl = `/links/${link.id}/qr?format=svg&size=240`;
                            const svgDownloadUrl = `/links/${link.id}/qr?format=svg&size=512&download=1`;
                            const pngDownloadUrl = `/links/${link.id}/qr?format=png&size=1024&download=1`;

                            return (
                                <Card
                                    key={link.id}
                                    className="group relative flex flex-col justify-between overflow-hidden border border-border/70 bg-card transition-all hover:border-indigo-400/60 hover:shadow-md dark:hover:border-indigo-500/40"
                                >
                                    <CardContent className="flex h-full flex-col justify-between p-2.5 sm:p-5">
                                        {/* Top Meta: Status Badge & Clicks */}
                                        <div className="flex items-center justify-between gap-1 pb-2 sm:pb-3">
                                            {isLinkExpired ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600 sm:text-[11px] dark:text-rose-400"
                                                >
                                                    Expired
                                                </Badge>
                                            ) : isPaused ? (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 sm:text-[11px] dark:text-amber-400"
                                                >
                                                    Paused
                                                </Badge>
                                            ) : (
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 sm:text-[11px] dark:text-emerald-400"
                                                >
                                                    Active
                                                </Badge>
                                            )}

                                            <div className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground sm:text-xs">
                                                <MousePointerClick className="h-3 w-3 text-indigo-500 sm:h-3.5 sm:w-3.5" />
                                                <span>
                                                    {formatNumber(
                                                        link.total_clicks,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Center QR Code Image with Zoom button */}
                                        <div className="relative mx-auto my-1 flex aspect-square w-full max-w-[125px] items-center justify-center overflow-hidden rounded-lg border border-border/50 bg-white p-1.5 shadow-2xs sm:max-w-none sm:rounded-xl sm:p-3 dark:border-border/60">
                                            <img
                                                src={qrPreviewUrl}
                                                alt={`QR Code for ${link.title || link.short_code}`}
                                                className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                                                loading="lazy"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setZoomLink(link)
                                                }
                                                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-md bg-black/60 text-white opacity-70 shadow-sm backdrop-blur-xs transition-opacity hover:bg-black/80 sm:h-7 sm:w-7 sm:opacity-0 sm:group-hover:opacity-100"
                                                title="Enlarge QR Code"
                                            >
                                                <Maximize2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                            </button>
                                        </div>

                                        {/* Link Title */}
                                        <h3
                                            className="mt-2 truncate text-xs font-bold text-foreground sm:mt-3 sm:text-sm"
                                            title={
                                                link.title || link.short_code
                                            }
                                        >
                                            {link.title || link.short_code}
                                        </h3>

                                        {/* Short URL with 1-click copy */}
                                        <div className="mt-1 flex items-center justify-between gap-1 rounded-md border border-border/40 bg-muted/50 px-1.5 py-0.5 sm:mt-1.5 sm:px-2 sm:py-1">
                                            <span className="truncate font-mono text-[10px] font-medium text-indigo-600 sm:text-xs dark:text-indigo-400">
                                                {window.location.host}/
                                                {link.custom_slug ||
                                                    link.short_code}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    copyShortUrl(link)
                                                }
                                                className="shrink-0 rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground sm:p-1"
                                                title="Copy short link"
                                            >
                                                {isCopied ? (
                                                    <Check className="h-3 w-3 text-emerald-600 sm:h-3.5 sm:w-3.5" />
                                                ) : (
                                                    <Copy className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                                )}
                                            </button>
                                        </div>

                                        {/* Original Destination URL */}
                                        <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground sm:mt-1.5 sm:text-[11px]">
                                            <span
                                                className="truncate"
                                                title={link.original_url}
                                            >
                                                {truncateUrl(
                                                    link.original_url,
                                                    26,
                                                )}
                                            </span>
                                            <a
                                                href={link.original_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="shrink-0 hover:text-foreground"
                                            >
                                                <ExternalLink className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                            </a>
                                        </div>

                                        {/* Tags */}
                                        {link.tags && link.tags.length > 0 && (
                                            <div className="mt-1.5 flex flex-wrap gap-1 sm:mt-2">
                                                {link.tags.map((t) => (
                                                    <button
                                                        key={t.id}
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuery({
                                                                tag: t.name,
                                                                page: undefined,
                                                            })
                                                        }
                                                        className="inline-flex items-center gap-0.5 rounded bg-indigo-500/10 px-1 py-0.5 text-[9px] font-medium text-indigo-600 hover:bg-indigo-500/20 sm:px-1.5 sm:text-[10px] dark:text-indigo-400"
                                                    >
                                                        <span>#{t.name}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {/* Action Buttons: Download SVG, Download PNG, Analytics */}
                                        <div className="mt-2.5 border-t border-border/50 pt-2 sm:mt-4 sm:pt-3">
                                            <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                                                <a
                                                    href={svgDownloadUrl}
                                                    download={`qr-${link.custom_slug || link.short_code}.svg`}
                                                    className="flex items-center justify-center gap-1 rounded-md border border-border bg-background px-1.5 py-1 text-[10px] font-semibold text-foreground transition-colors hover:bg-muted sm:px-2.5 sm:py-1.5 sm:text-xs"
                                                    title="Download Vector SVG (lossless scaling)"
                                                >
                                                    <Download className="h-3 w-3 text-indigo-500 sm:h-3.5 sm:w-3.5" />
                                                    <span>SVG</span>
                                                </a>
                                                <a
                                                    href={pngDownloadUrl}
                                                    download={`qr-${link.custom_slug || link.short_code}.png`}
                                                    className="flex items-center justify-center gap-1 rounded-md border border-border bg-background px-1.5 py-1 text-[10px] font-semibold text-foreground transition-colors hover:bg-muted sm:px-2.5 sm:py-1.5 sm:text-xs"
                                                    title="Download High-Res PNG (1024x1024)"
                                                >
                                                    <Download className="h-3 w-3 text-emerald-500 sm:h-3.5 sm:w-3.5" />
                                                    <span>PNG</span>
                                                </a>
                                            </div>

                                            <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                                <Link
                                                    href={`/analytics/${link.id}`}
                                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-indigo-600 sm:text-xs dark:hover:text-indigo-400"
                                                >
                                                    <BarChart3 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                                    <span className="truncate">
                                                        Analytics
                                                    </span>
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setZoomLink(link)
                                                    }
                                                    className="text-left text-[10px] font-medium text-indigo-600 hover:underline sm:text-right sm:text-xs dark:text-indigo-400"
                                                >
                                                    Studio &rarr;
                                                </button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                ) : (
                    /* Empty State */
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/10 p-8 text-center sm:p-12">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                            <QrCodeIcon className="h-7 w-7" />
                        </div>
                        <h3 className="mt-4 text-base font-bold text-foreground sm:text-lg">
                            {hasActiveFilters
                                ? 'No QR codes match your filters'
                                : 'No QR codes generated yet'}
                        </h3>
                        <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
                            {hasActiveFilters
                                ? 'Try clearing or relaxing your search query, status, or tag filters to see your QR codes.'
                                : 'Create your first short link and an instant vector QR code will automatically be generated!'}
                        </p>
                        <div className="mt-5 flex items-center gap-3">
                            {hasActiveFilters ? (
                                <Button
                                    variant="outline"
                                    onClick={handleResetAllFilters}
                                    className="gap-1.5"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    <span>Reset All Filters</span>
                                </Button>
                            ) : (
                                <Button
                                    onClick={() => setIsCreateOpen(true)}
                                    className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700"
                                >
                                    <Plus className="h-4 w-4" />
                                    <span>Create Short Link & QR</span>
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Pagination Controls */}
                {links.last_page > 1 && (
                    <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-4 sm:flex-row">
                        <p className="text-xs text-muted-foreground">
                            Showing{' '}
                            <span className="font-semibold text-foreground">
                                {links.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-semibold text-foreground">
                                {links.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-semibold text-foreground">
                                {links.total}
                            </span>{' '}
                            QR codes
                        </p>

                        <div className="flex items-center gap-1">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={links.current_page <= 1}
                                onClick={() => updateQuery({ page: 1 })}
                                className="h-8 w-8 p-0"
                                title="First page"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={links.current_page <= 1}
                                onClick={() =>
                                    updateQuery({
                                        page: links.current_page - 1,
                                    })
                                }
                                className="h-8 w-8 p-0"
                                title="Previous page"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>

                            <div className="flex items-center gap-1 px-1">
                                {getPaginationPages(
                                    links.current_page,
                                    links.last_page,
                                ).map((p, idx) => {
                                    if (p === '...') {
                                        return (
                                            <span
                                                key={`ellipsis-${idx}`}
                                                className="px-1 text-xs text-muted-foreground"
                                            >
                                                ...
                                            </span>
                                        );
                                    }
                                    const pageNum = Number(p);
                                    const isCurrent =
                                        pageNum === links.current_page;
                                    return (
                                        <Button
                                            key={`page-${pageNum}`}
                                            variant={
                                                isCurrent
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            size="sm"
                                            onClick={() =>
                                                updateQuery({ page: pageNum })
                                            }
                                            className={`h-8 w-8 p-0 text-xs ${
                                                isCurrent
                                                    ? 'bg-indigo-600 font-bold text-white hover:bg-indigo-700'
                                                    : ''
                                            }`}
                                        >
                                            {pageNum}
                                        </Button>
                                    );
                                })}
                            </div>

                            <Button
                                variant="outline"
                                size="sm"
                                disabled={links.current_page >= links.last_page}
                                onClick={() =>
                                    updateQuery({
                                        page: links.current_page + 1,
                                    })
                                }
                                className="h-8 w-8 p-0"
                                title="Next page"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={links.current_page >= links.last_page}
                                onClick={() =>
                                    updateQuery({ page: links.last_page })
                                }
                                className="h-8 w-8 p-0"
                                title="Last page"
                            >
                                <ChevronsRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Short Link Modal */}
            <ShortenModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                availableTags={user_tags}
                userLimits={user_limits}
                defaultGenerateQr={true}
            />

            {/* QR Code Detail / Zoom Studio Modal */}
            <QrModal
                link={zoomLink}
                isOpen={Boolean(zoomLink)}
                onClose={() => setZoomLink(null)}
            />
        </>
    );
}
