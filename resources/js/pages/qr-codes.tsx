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
import { EditLinkModal } from '@/components/edit-link-modal';
import { DeleteLinkModal } from '@/components/delete-link-modal';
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
    Edit2,
    Trash2,
    Power,
    Share2,
    Calendar,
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
import { truncateUrl, formatNumber, formatDate } from '@/lib/format';
import { shareShortLink } from '@/lib/share';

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
    const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
    const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);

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
            toast.success('Short link copied to clipboard');
            setTimeout(() => setCopiedId(null), 2000);
        } catch {
            toast.error('Failed to copy link');
        }
    };

    const handleToggleActive = (link: LinkItem) => {
        router.patch(
            `/links/${link.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        link.is_active
                            ? 'Link paused successfully'
                            : 'Link activated successfully',
                    );
                },
                onError: () => {
                    toast.error('Failed to toggle link status');
                },
            },
        );
    };

    const handleShare = (link: LinkItem) => {
        void shareShortLink(link, () => copyShortUrl(link));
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
            <Head title="QR codes — yink.in" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 md:p-8">
                {/* Header & Primary Action */}
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4 sm:pb-5">
                    <div>
                        <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                            QR codes
                        </h1>
                        <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
                            Preview and download vector SVG and print-resolution
                            PNG QR codes
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                    >
                        <Plus className="h-4 w-4" strokeWidth={1.5} />
                        <span>New QR code</span>
                    </Button>
                </div>

                {/* Unified Filter Bar */}
                <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <form
                            onSubmit={handleSearchSubmit}
                            className="relative flex-1"
                        >
                            <Search
                                className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            <Input
                                type="search"
                                placeholder="Search"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-9 w-full bg-background pr-9 pl-9 text-sm"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={handleClearSearch}
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                    title="Clear search"
                                >
                                    <X
                                        className="h-3.5 w-3.5"
                                        strokeWidth={1.5}
                                    />
                                </button>
                            )}
                        </form>

                        <div className="flex flex-wrap items-center gap-2">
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
                                <SelectTrigger className="h-9 min-w-32 text-xs">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent align="end">
                                    <SelectItem value="all">
                                        <span>
                                            All statuses ({tabCounts.all})
                                        </span>
                                    </SelectItem>
                                    <SelectItem value="active">
                                        <div className="flex items-center gap-1.5">
                                            <span className="h-2 w-2 rounded-full bg-[var(--positive)]" />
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
                                            <span className="h-2 w-2 rounded-full bg-[var(--negative)]" />
                                            <span>
                                                Expired ({tabCounts.expired})
                                            </span>
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            {user_tags.length > 0 && (
                                <Select
                                    value={activeTag || 'all'}
                                    onValueChange={handleTagChange}
                                >
                                    <SelectTrigger className="h-9 min-w-32 text-xs">
                                        <Tag
                                            className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                            strokeWidth={1.5}
                                        />
                                        <SelectValue placeholder="All tags" />
                                    </SelectTrigger>
                                    <SelectContent
                                        align="end"
                                        className="max-h-64"
                                    >
                                        <SelectItem value="all">
                                            <span>
                                                All tags ({tabCounts.all})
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
                                                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                                            ({t.links_count})
                                                        </span>
                                                    )}
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            <Select
                                value={activeSort}
                                onValueChange={handleSortChange}
                            >
                                <SelectTrigger className="h-9 min-w-32 text-xs">
                                    <ArrowUpDown
                                        className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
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
                                        Most scans
                                    </SelectItem>
                                    <SelectItem value="least_clicks">
                                        Least scans
                                    </SelectItem>
                                    <SelectItem value="title_asc">
                                        Title (A → Z)
                                    </SelectItem>
                                    <SelectItem value="title_desc">
                                        Title (Z → A)
                                    </SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={String(activePerPage)}
                                onValueChange={handlePerPageChange}
                            >
                                <SelectTrigger className="h-9 w-28 text-xs">
                                    <SlidersHorizontal
                                        className="mr-1.5 h-3.5 w-3.5 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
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

                    {hasActiveFilters && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs">
                            <span className="text-xs font-medium text-muted-foreground">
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
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium text-[var(--brand-ink)]">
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
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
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
                                className="ml-auto h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <RotateCcw className="h-3 w-3" />
                                <span>Reset</span>
                            </Button>
                        </div>
                    )}
                </div>

                {/* QR Links List */}
                {links.data.length > 0 ? (
                    <div className="space-y-3">
                        {links.data.map((link) => {
                            const isCopied = copiedId === link.id;
                            const isLinkExpired =
                                link.expires_at &&
                                new Date(link.expires_at) <= new Date();

                            const qrPreviewUrl = `/links/${link.id}/qr?format=svg&size=300`;
                            const svgDownloadUrl = `/links/${link.id}/qr?format=svg&size=512&download=1`;
                            const pngDownloadUrl = `/links/${link.id}/qr?format=png&size=1024&download=1`;

                            return (
                                <Card
                                    key={link.id}
                                    className="border-border shadow-none transition-colors duration-150 hover:bg-muted/20"
                                >
                                    <CardContent className="p-4 sm:p-5">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                            <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-start">
                                                <div className="mx-auto shrink-0 sm:mx-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setZoomLink(link)
                                                        }
                                                        className="group/qr relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-xl border border-border bg-white p-3 transition-colors duration-150 hover:border-[var(--brand)]"
                                                        title="Enlarge QR code"
                                                    >
                                                        <img
                                                            src={qrPreviewUrl}
                                                            alt={`QR Code for ${link.title || link.short_code}`}
                                                            className="h-full w-full object-contain select-none"
                                                            loading="lazy"
                                                        />
                                                        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/45 opacity-0 transition-opacity duration-150 group-hover/qr:opacity-100">
                                                            <div className="flex items-center gap-1.5 rounded-md bg-black/75 px-2.5 py-1 text-xs font-medium text-white">
                                                                <Maximize2
                                                                    className="h-3.5 w-3.5"
                                                                    strokeWidth={
                                                                        1.5
                                                                    }
                                                                />
                                                                <span>
                                                                    Enlarge
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </button>
                                                </div>

                                                <div className="min-w-0 flex-1 space-y-2">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3
                                                            className="text-sm font-medium break-words text-foreground sm:text-base"
                                                            title={
                                                                link.title ||
                                                                link.display_code
                                                            }
                                                        >
                                                            {link.title ||
                                                                link.display_code}
                                                        </h3>

                                                        {!link.is_active ? (
                                                            <Badge
                                                                variant="outline"
                                                                className="border-border text-xs text-muted-foreground"
                                                            >
                                                                Paused
                                                            </Badge>
                                                        ) : isLinkExpired ? (
                                                            <Badge
                                                                variant="destructive"
                                                                className="text-xs"
                                                            >
                                                                Expired
                                                            </Badge>
                                                        ) : (
                                                            <Badge className="border-emerald-500/20 bg-emerald-500/10 text-xs text-emerald-600 dark:text-emerald-400">
                                                                Active
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <a
                                                            href={
                                                                link.short_url
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="flex items-center gap-1 font-mono text-xs font-medium text-[var(--brand-ink)] hover:underline sm:text-sm"
                                                        >
                                                            {link.short_url}
                                                            <ExternalLink
                                                                className="h-3.5 w-3.5"
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </a>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                copyShortUrl(
                                                                    link,
                                                                )
                                                            }
                                                            className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                                                            title="Copy short link"
                                                        >
                                                            {isCopied ? (
                                                                <Check className="h-3.5 w-3.5 text-[var(--positive)]" />
                                                            ) : (
                                                                <Copy className="h-3.5 w-3.5" />
                                                            )}
                                                        </button>
                                                    </div>

                                                    <div className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                                        <span className="shrink-0">
                                                            Destination:
                                                        </span>
                                                        <a
                                                            href={
                                                                link.original_url
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="truncate transition-colors hover:text-foreground"
                                                            title={
                                                                link.original_url
                                                            }
                                                        >
                                                            {truncateUrl(
                                                                link.original_url,
                                                                55,
                                                            )}
                                                        </a>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar
                                                                className="h-3.5 w-3.5"
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />{' '}
                                                            {formatDate(
                                                                link.created_at,
                                                            )}
                                                        </span>
                                                        {link.expires_at && (
                                                            <span className="flex items-center gap-1">
                                                                Expires{' '}
                                                                {formatDate(
                                                                    link.expires_at,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {link.tags &&
                                                        link.tags.length >
                                                            0 && (
                                                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                                {link.tags.map(
                                                                    (tag) => (
                                                                        <button
                                                                            key={
                                                                                tag.id
                                                                            }
                                                                            type="button"
                                                                            onClick={() =>
                                                                                updateQuery(
                                                                                    {
                                                                                        tag:
                                                                                            activeTag ===
                                                                                            tag.name
                                                                                                ? undefined
                                                                                                : tag.name,
                                                                                        page: undefined,
                                                                                    },
                                                                                )
                                                                            }
                                                                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-medium transition-colors duration-150 ${
                                                                                activeTag ===
                                                                                tag.name
                                                                                    ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                                                                                    : 'border-border bg-muted/50 text-foreground hover:bg-muted'
                                                                            }`}
                                                                        >
                                                                            <span>
                                                                                #
                                                                                {
                                                                                    tag.name
                                                                                }
                                                                            </span>
                                                                        </button>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-3 sm:flex-col sm:items-end sm:justify-start sm:border-t-0 sm:pt-0">
                                                <div className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs font-medium text-foreground tabular-nums">
                                                    <MousePointerClick
                                                        className="h-3.5 w-3.5 text-muted-foreground"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span>
                                                        {formatNumber(
                                                            link.total_clicks,
                                                        )}
                                                    </span>
                                                    <span className="font-sans font-normal text-muted-foreground">
                                                        scans
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <a
                                                        href={svgDownloadUrl}
                                                        download={`qr-${link.custom_slug || link.short_code}.svg`}
                                                        className="flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                                                        title="Download vector SVG"
                                                    >
                                                        <Download
                                                            className="h-3.5 w-3.5 text-muted-foreground"
                                                            strokeWidth={1.5}
                                                        />
                                                        <span>SVG</span>
                                                    </a>
                                                    <a
                                                        href={pngDownloadUrl}
                                                        download={`qr-${link.custom_slug || link.short_code}.png`}
                                                        className="flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                                                        title="Download 1024x1024 PNG"
                                                    >
                                                        <Download
                                                            className="h-3.5 w-3.5 text-muted-foreground"
                                                            strokeWidth={1.5}
                                                        />
                                                        <span>PNG</span>
                                                    </a>
                                                </div>

                                                <div className="flex items-center gap-1">
                                                    <Link
                                                        href={`/analytics/${link.id}`}
                                                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                                        title="View QR analytics"
                                                    >
                                                        <BarChart3
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Link>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setZoomLink(link)
                                                        }
                                                        title="Enlarge QR code"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <Maximize2
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleShare(link)
                                                        }
                                                        title="Share short link"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <Share2
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleToggleActive(
                                                                link,
                                                            )
                                                        }
                                                        title={
                                                            link.is_active
                                                                ? 'Pause QR'
                                                                : 'Activate QR'
                                                        }
                                                        className={`h-8 w-8 p-0 ${
                                                            link.is_active
                                                                ? 'text-[var(--positive)]'
                                                                : 'text-muted-foreground hover:text-foreground'
                                                        }`}
                                                    >
                                                        <Power
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setEditingLink(link)
                                                        }
                                                        title="Edit link"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <Edit2
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setDeletingLink(
                                                                link,
                                                            )
                                                        }
                                                        title="Delete link"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                                    >
                                                        <Trash2
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
                            <QrCodeIcon className="h-6 w-6" strokeWidth={1.5} />
                        </div>
                        <h3 className="mt-4 text-base font-medium text-foreground sm:text-lg">
                            {hasActiveFilters
                                ? 'No QR codes match your filters'
                                : 'No QR codes generated yet'}
                        </h3>
                        <p className="mt-1 max-w-md text-xs text-muted-foreground sm:text-sm">
                            {hasActiveFilters
                                ? 'Clear or relax your search query, status, or tag filters to view QR codes.'
                                : 'Create a short link to generate a vector SVG and PNG QR code.'}
                        </p>
                        <div className="mt-5 flex items-center gap-3">
                            {hasActiveFilters ? (
                                <Button
                                    variant="outline"
                                    onClick={handleResetAllFilters}
                                    className="gap-1.5"
                                >
                                    <RotateCcw
                                        className="h-4 w-4"
                                        strokeWidth={1.5}
                                    />
                                    <span>Reset filters</span>
                                </Button>
                            ) : (
                                <Button
                                    onClick={() => setIsCreateOpen(true)}
                                    className="gap-1.5 rounded-lg bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
                                >
                                    <Plus
                                        className="h-4 w-4"
                                        strokeWidth={1.5}
                                    />
                                    <span>Create short link &amp; QR</span>
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Pagination Controls */}
                {links.last_page > 1 && (
                    <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
                        <p className="text-xs text-muted-foreground tabular-nums">
                            Showing{' '}
                            <span className="font-medium text-foreground">
                                {links.from ?? 0}
                            </span>{' '}
                            to{' '}
                            <span className="font-medium text-foreground">
                                {links.to ?? 0}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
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
                                <ChevronsLeft
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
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
                                <ChevronLeft
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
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
                                                …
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
                                            className={`h-8 w-8 p-0 font-mono text-xs tabular-nums ${
                                                isCurrent
                                                    ? 'bg-[var(--brand)] font-medium text-white hover:bg-[var(--brand-hover)]'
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
                                <ChevronRight
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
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
                                <ChevronsRight
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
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

            {/* Edit Link Modal */}
            <EditLinkModal
                link={editingLink}
                isOpen={Boolean(editingLink)}
                onClose={() => setEditingLink(null)}
                availableTags={user_tags}
            />

            {/* Delete Link Modal */}
            <DeleteLinkModal
                link={deletingLink}
                isOpen={Boolean(deletingLink)}
                onClose={() => setDeletingLink(null)}
            />
        </>
    );
}
