import { copyToClipboard } from '@/lib/clipboard';
import React, { useState, useEffect } from 'react';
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
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog';
import { ShortenModal } from '@/components/shorten-modal';
import { EditLinkModal } from '@/components/edit-link-modal';
import { QrModal } from '@/components/qr-modal';
import { DeleteLinkModal } from '@/components/delete-link-modal';
import { toast } from 'sonner';
import {
    Plus,
    Search,
    Copy,
    Check,
    BarChart3,
    QrCode,
    Edit2,
    Trash2,
    ExternalLink,
    Link2,
    Calendar,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Power,
    X,
    RotateCcw,
    SlidersHorizontal,
    ArrowUpDown,
    Share2,
    Tag,
    Users,
    MousePointerClick,
} from 'lucide-react';
import { LinkThumbnail } from '@/components/link-thumbnail';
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

interface LinksProps {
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
            return 'Most Clicks';
        case 'least_clicks':
            return 'Least Clicks';
        case 'title_asc':
            return 'Title (A → Z)';
        case 'title_desc':
            return 'Title (Z → A)';
        case 'newest':
        default:
            return 'Newest';
    }
}

export default function LinksPage({
    links,
    filters,
    counts,
    stats,
    user_limits,
    user_tags = [],
}: LinksProps) {
    const [searchTerm, setSearchTerm] = useState<string>(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
    const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
    const [qrLink, setQrLink] = useState<LinkItem | null>(null);
    const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    // Filter Modals
    const [isDateModalOpen, setIsDateModalOpen] = useState<boolean>(false);
    const [isAddFilterModalOpen, setIsAddFilterModalOpen] =
        useState<boolean>(false);

    // Modal Temporary Working State
    const [tempDatePreset, setTempDatePreset] = useState<string>(
        filters?.date_preset || '',
    );
    const [tempDateFrom, setTempDateFrom] = useState<string>(
        filters?.date_from || '',
    );
    const [tempDateTo, setTempDateTo] = useState<string>(
        filters?.date_to || '',
    );

    const [tempStatus, setTempStatus] = useState<
        'all' | 'active' | 'paused' | 'expired'
    >(filters?.status || 'all');
    const [tempTag, setTempTag] = useState<string>(filters?.tag || 'all');
    const [tempSort, setTempSort] = useState<string>(filters?.sort || 'newest');
    const [tempPerPage, setTempPerPage] = useState<string>(
        String(filters?.per_page || 10),
    );

    const filterableTags = user_tags.filter((t) => (t.links_count ?? 0) > 0);

    // Keep searchTerm in sync with props
    useEffect(() => {
        setSearchTerm(filters?.search || '');
    }, [filters?.search]);

    const activeStatus = filters?.status || 'all';
    const activeSort = filters?.sort || 'newest';
    const activePerPage = filters?.per_page || 10;
    const activeTag = filters?.tag;
    const activeDatePreset = filters?.date_preset;
    const activeDateFrom = filters?.date_from;
    const activeDateTo = filters?.date_to;

    const isDateFilterActive = Boolean(
        activeDatePreset || activeDateFrom || activeDateTo,
    );

    const extraFiltersActiveCount =
        (activeStatus !== 'all' ? 1 : 0) +
        (activeTag ? 1 : 0) +
        (activeSort !== 'newest' ? 1 : 0) +
        (Number(activePerPage) !== 10 ? 1 : 0);

    const hasActiveFilters = Boolean(
        searchTerm.trim() ||
        isDateFilterActive ||
        activeStatus !== 'all' ||
        activeTag ||
        activeSort !== 'newest' ||
        Number(activePerPage) !== 10,
    );

    const getDatePresetLabel = (preset?: string) => {
        switch (preset) {
            case 'last_hour':
                return 'Last hour';
            case 'today':
                return 'Today';
            case '7d':
                return 'Last 7 days';
            case '30d':
                return 'Last 30 days';
            case '60d':
                return 'Last 60 days';
            case '90d':
                return 'Last 90 days';
            case 'custom':
                if (activeDateFrom && activeDateTo) {
                    return activeDateFrom === activeDateTo
                        ? activeDateFrom
                        : `${activeDateFrom} to ${activeDateTo}`;
                }
                if (activeDateFrom) return `From ${activeDateFrom}`;
                if (activeDateTo) return `Until ${activeDateTo}`;
                return 'Custom range';
            default:
                if (activeDateFrom && activeDateTo) {
                    return activeDateFrom === activeDateTo
                        ? activeDateFrom
                        : `${activeDateFrom} to ${activeDateTo}`;
                }
                return 'Date filter';
        }
    };

    const getDateFilterButtonLabel = () => {
        if (!isDateFilterActive) return 'Filter by date';
        return getDatePresetLabel(activeDatePreset);
    };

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
        const datePreset =
            newParams.date_preset !== undefined
                ? newParams.date_preset
                : activeDatePreset;
        const dateFrom =
            newParams.date_from !== undefined
                ? newParams.date_from
                : activeDateFrom;
        const dateTo =
            newParams.date_to !== undefined ? newParams.date_to : activeDateTo;

        if (search && String(search).trim())
            query.search = String(search).trim();
        if (status && status !== 'all') query.status = String(status);
        if (tag && String(tag).trim()) query.tag = String(tag).trim();
        if (sort && sort !== 'newest') query.sort = String(sort);
        if (perPage && Number(perPage) !== 10) query.per_page = Number(perPage);
        if (page && Number(page) > 1) query.page = Number(page);
        if (datePreset) query.date_preset = String(datePreset);
        if (dateFrom) query.date_from = String(dateFrom);
        if (dateTo) query.date_to = String(dateTo);

        router.get('/links', query, {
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

    const handleApplyDateFilter = () => {
        updateQuery({
            date_preset: tempDatePreset || undefined,
            date_from:
                tempDatePreset === 'custom' || !tempDatePreset
                    ? tempDateFrom || undefined
                    : undefined,
            date_to:
                tempDatePreset === 'custom' || !tempDatePreset
                    ? tempDateTo || undefined
                    : undefined,
            page: undefined,
        });
        setIsDateModalOpen(false);
    };

    const handleClearDateFilter = () => {
        setTempDatePreset('');
        setTempDateFrom('');
        setTempDateTo('');
        updateQuery({
            date_preset: undefined,
            date_from: undefined,
            date_to: undefined,
            page: undefined,
        });
        setIsDateModalOpen(false);
    };

    const handleApplyAddFilter = () => {
        updateQuery({
            status: tempStatus === 'all' ? undefined : tempStatus,
            tag: tempTag === 'all' ? undefined : tempTag,
            sort: tempSort === 'newest' ? undefined : tempSort,
            per_page: Number(tempPerPage) === 10 ? undefined : tempPerPage,
            page: undefined,
        });
        setIsAddFilterModalOpen(false);
    };

    const handleClearExtraFilters = () => {
        setTempStatus('all');
        setTempTag('all');
        setTempSort('newest');
        setTempPerPage('10');
        updateQuery({
            status: undefined,
            tag: undefined,
            sort: undefined,
            per_page: undefined,
            page: undefined,
        });
        setIsAddFilterModalOpen(false);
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

    const handlePerPageChange = (perPage: string) => {
        updateQuery({
            per_page: Number(perPage) === 10 ? undefined : perPage,
            page: undefined,
        });
    };

    const handlePageChange = (page: number) => {
        updateQuery({ page: page <= 1 ? undefined : page });
    };

    const handleResetAllFilters = () => {
        setSearchTerm('');
        router.get(
            '/links',
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleCopy = async (link: LinkItem) => {
        if (!(await copyToClipboard(link.short_url))) {
            toast.error('Could not copy to clipboard.');
            return;
        }
        setCopiedId(link.id);
        toast.success('Short link copied to clipboard', {
            description: link.short_url,
        });
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleShare = (link: LinkItem) => {
        void shareShortLink(link, () => handleCopy(link));
    };

    const handleToggleActive = (link: LinkItem) => {
        router.patch(
            `/links/${link.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        link.is_active ? 'Link deactivated' : 'Link activated',
                    );
                },
            },
        );
    };

    const tabCounts = {
        all: counts?.all ?? stats.total_links,
        active: counts?.active ?? stats.active_links,
        paused: counts?.paused ?? stats.total_links - stats.active_links,
        expired: counts?.expired ?? 0,
    };

    const paginationPages = getPaginationPages(
        links.current_page,
        links.last_page,
    );

    return (
        <>
            <Head title="Links — yink.in" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 md:p-8">
                {/* Header & Primary Action */}
                <div className="flex items-center justify-between gap-4 border-b border-border pb-4 sm:pb-5">
                    <div>
                        <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                            Links
                        </h1>
                        <p className="mt-1 hidden text-sm text-muted-foreground sm:block">
                            Create, filter, and measure clicks across your short
                            URLs
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                    >
                        <Plus className="h-4 w-4" strokeWidth={1.5} />
                        <span>Create short link</span>
                    </Button>
                </div>

                {/* Unified Filter Bar */}
                <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        {/* Search Input */}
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

                        {/* Filter Controls Row */}
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setTempDatePreset(activeDatePreset || '');
                                    setTempDateFrom(activeDateFrom || '');
                                    setTempDateTo(activeDateTo || '');
                                    setIsDateModalOpen(true);
                                }}
                                className={`h-9 gap-1.5 rounded-lg text-xs font-medium ${
                                    isDateFilterActive
                                        ? 'border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand-ink)]'
                                        : ''
                                }`}
                            >
                                <Calendar
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    strokeWidth={1.5}
                                />
                                <span>{getDateFilterButtonLabel()}</span>
                            </Button>

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setTempStatus(activeStatus);
                                    setTempTag(activeTag || 'all');
                                    setTempSort(activeSort);
                                    setTempPerPage(String(activePerPage));
                                    setIsAddFilterModalOpen(true);
                                }}
                                className={`h-9 gap-1.5 rounded-lg text-xs font-medium ${
                                    extraFiltersActiveCount > 0
                                        ? 'border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand-ink)]'
                                        : ''
                                }`}
                            >
                                <SlidersHorizontal
                                    className="h-3.5 w-3.5 text-muted-foreground"
                                    strokeWidth={1.5}
                                />
                                <span>
                                    Filter
                                    {extraFiltersActiveCount > 0
                                        ? ` (${extraFiltersActiveCount})`
                                        : ''}
                                </span>
                            </Button>

                            {activeTag ? (
                                <Link
                                    href={`/analytics/tags/${encodeURIComponent(activeTag)}`}
                                    title={`View analytics for #${activeTag}`}
                                    className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 text-xs font-medium text-[var(--brand-ink)] transition-colors duration-150 hover:bg-muted"
                                >
                                    <BarChart3
                                        className="h-4 w-4"
                                        strokeWidth={1.5}
                                    />
                                    <span className="hidden sm:inline">
                                        #{activeTag} analytics
                                    </span>
                                </Link>
                            ) : links.data.length > 0 ? (
                                <Link
                                    href={`/analytics/${links.data[0].id}`}
                                    title="View analytics for latest link"
                                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                >
                                    <BarChart3
                                        className="h-4 w-4"
                                        strokeWidth={1.5}
                                    />
                                </Link>
                            ) : null}
                        </div>
                    </div>

                    {/* Active Filter Chips */}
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

                            {isDateFilterActive && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                                    <Calendar className="h-3 w-3 text-muted-foreground" />
                                    <span>
                                        Date:{' '}
                                        {getDatePresetLabel(activeDatePreset)}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleClearDateFilter}
                                        className="ml-0.5 rounded p-0.5 hover:bg-background"
                                        title="Clear date filter"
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
                                <div className="flex flex-wrap items-center gap-1.5">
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
                                </div>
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

                            {Number(activePerPage) !== 10 && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    <span>{activePerPage} / page</span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handlePerPageChange('10')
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

                {/* Metric Summary Cards */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-2 text-muted-foreground">
                                <span className="truncate text-xs font-medium">
                                    Unique visitors
                                </span>
                                <Users
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.unique_visitors ?? 0)}
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                                {hasActiveFilters
                                    ? 'Filtered unique hashes'
                                    : 'Distinct visitors'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-2 text-muted-foreground">
                                <span className="truncate text-xs font-medium">
                                    Total links
                                </span>
                                <Link2
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                                {hasActiveFilters
                                    ? 'Matching current filter'
                                    : 'Shortened URLs'}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between gap-2 text-muted-foreground">
                                <span className="truncate text-xs font-medium">
                                    Total clicks
                                </span>
                                <MousePointerClick
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                                {hasActiveFilters
                                    ? 'Clicks on filtered links'
                                    : 'All-time clicks'}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Result count summary */}
                <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <div>
                        Showing{' '}
                        <span className="font-medium text-foreground">
                            {links.total === 0 ? 0 : (links.from ?? 1)}
                        </span>{' '}
                        to{' '}
                        <span className="font-medium text-foreground">
                            {links.to ?? links.data.length}
                        </span>{' '}
                        of{' '}
                        <span className="font-medium text-foreground">
                            {formatNumber(links.total)}
                        </span>{' '}
                        links
                    </div>

                    {hasActiveFilters && (
                        <span className="text-xs font-medium text-[var(--brand-ink)]">
                            Filters active
                        </span>
                    )}
                </div>

                {/* Link Feed / List */}
                <div className="space-y-3">
                    {links.data.length === 0 ? (
                        <Card className="border-dashed p-12 text-center shadow-none">
                            <div className="mx-auto flex max-w-sm flex-col items-center justify-center space-y-3">
                                <div className="rounded-lg border border-border bg-muted p-3">
                                    <Link2
                                        className="h-5 w-5 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
                                </div>
                                <h3 className="text-base font-medium">
                                    No links found
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {hasActiveFilters
                                        ? 'No shortened links match your active filters.'
                                        : 'Create your first shortened link to start tracking clicks.'}
                                </p>
                                {hasActiveFilters ? (
                                    <Button
                                        onClick={handleResetAllFilters}
                                        variant="outline"
                                        size="sm"
                                        className="mt-2"
                                    >
                                        <RotateCcw
                                            className="mr-1.5 h-3.5 w-3.5"
                                            strokeWidth={1.5}
                                        />
                                        Clear filters
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={() => setIsCreateOpen(true)}
                                        size="sm"
                                        className="mt-2 rounded-lg bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
                                    >
                                        <Plus
                                            className="mr-1.5 h-4 w-4"
                                            strokeWidth={1.5}
                                        />
                                        Create short link
                                    </Button>
                                )}
                            </div>
                        </Card>
                    ) : (
                        links.data.map((link) => {
                            const isExpired =
                                link.expires_at !== null &&
                                new Date(link.expires_at) < new Date();

                            return (
                                <Card
                                    key={link.id}
                                    className="overflow-hidden border border-border shadow-none transition-colors duration-150 hover:bg-muted/20"
                                >
                                    <CardContent className="p-4 sm:p-5">
                                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                                            <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                                <a
                                                    href={link.original_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="relative mt-0.5 h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted/30 sm:h-16 sm:w-16"
                                                    title="Open destination in new tab"
                                                >
                                                    <LinkThumbnail
                                                        url={link.original_url}
                                                        ogImage={
                                                            link.og_image_url
                                                        }
                                                        title={
                                                            link.title ||
                                                            link.display_code
                                                        }
                                                    />
                                                </a>

                                                <div className="min-w-0 flex-1 space-y-1.5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-medium break-words text-foreground sm:text-base">
                                                            {link.title ||
                                                                link.display_code}
                                                        </span>

                                                        {!link.is_active ? (
                                                            <Badge
                                                                variant="outline"
                                                                className="border-border text-xs text-muted-foreground"
                                                            >
                                                                Paused
                                                            </Badge>
                                                        ) : isExpired ? (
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
                                                            className="flex items-center gap-1 font-mono text-sm font-medium text-[var(--brand-ink)] hover:underline"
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
                                                                handleCopy(link)
                                                            }
                                                            className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                                                            title="Copy short link"
                                                        >
                                                            {copiedId ===
                                                            link.id ? (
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
                                                                60,
                                                            )}
                                                        </a>
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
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
                                                                        <div
                                                                            key={
                                                                                tag.id
                                                                            }
                                                                            className={`inline-flex items-center rounded-md border text-xs font-medium transition-colors duration-150 ${
                                                                                activeTag ===
                                                                                tag.name
                                                                                    ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                                                                                    : 'border-border bg-muted/50 text-foreground hover:bg-muted'
                                                                            }`}
                                                                        >
                                                                            <button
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
                                                                                title={`Filter links tagged "${tag.name}"`}
                                                                                className="inline-flex items-center gap-1 px-2 py-0.5 font-mono"
                                                                            >
                                                                                <span>
                                                                                    #
                                                                                    {
                                                                                        tag.name
                                                                                    }
                                                                                </span>
                                                                            </button>
                                                                            <Link
                                                                                href={`/analytics/tags/${encodeURIComponent(tag.name)}`}
                                                                                title={`View #${tag.name} analytics`}
                                                                                className={`border-l px-1.5 py-0.5 transition-colors ${
                                                                                    activeTag ===
                                                                                    tag.name
                                                                                        ? 'border-white/25 text-white hover:bg-white/15'
                                                                                        : 'border-border text-muted-foreground hover:text-foreground'
                                                                                }`}
                                                                            >
                                                                                <BarChart3
                                                                                    className="h-3 w-3"
                                                                                    strokeWidth={
                                                                                        1.5
                                                                                    }
                                                                                />
                                                                            </Link>
                                                                        </div>
                                                                    ),
                                                                )}
                                                            </div>
                                                        )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-3 border-t border-border pt-3 md:justify-end md:border-t-0 md:pt-0">
                                                <div
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs font-medium text-foreground tabular-nums"
                                                    title={`${formatNumber(link.total_clicks)} total clicks`}
                                                >
                                                    <MousePointerClick
                                                        className="h-3.5 w-3.5 text-muted-foreground"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span>
                                                        {formatNumber(
                                                            link.total_clicks,
                                                        )}
                                                    </span>
                                                    <span className="hidden font-sans font-normal text-muted-foreground sm:inline">
                                                        clicks
                                                    </span>
                                                </div>

                                                <div className="flex items-center gap-1">
                                                    <Link
                                                        href={`/analytics/${link.id}`}
                                                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
                                                        title="View link analytics"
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

                                                    {Boolean(link.has_qr) && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                setQrLink(link)
                                                            }
                                                            title="QR code"
                                                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                        >
                                                            <QrCode
                                                                className="h-4 w-4"
                                                                strokeWidth={
                                                                    1.5
                                                                }
                                                            />
                                                        </Button>
                                                    )}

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
                                                                ? 'Pause link'
                                                                : 'Activate link'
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
                        })
                    )}
                </div>

                {/* Pagination */}
                {links.total > 0 && (
                    <div className="flex flex-col items-center justify-between gap-4 border-t border-border pt-5 sm:flex-row">
                        <div className="text-xs text-muted-foreground tabular-nums">
                            Page{' '}
                            <span className="font-medium text-foreground">
                                {links.current_page}
                            </span>{' '}
                            of{' '}
                            <span className="font-medium text-foreground">
                                {links.last_page}
                            </span>{' '}
                            ({links.total}{' '}
                            {links.total === 1 ? 'link' : 'links'})
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(1)}
                                disabled={links.current_page <= 1}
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
                                onClick={() =>
                                    handlePageChange(links.current_page - 1)
                                }
                                disabled={links.current_page <= 1}
                                className="h-8 gap-1 px-2.5 text-xs"
                                title="Previous page"
                            >
                                <ChevronLeft
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.5}
                                />
                                <span className="hidden sm:inline">Prev</span>
                            </Button>

                            <div className="flex items-center gap-1">
                                {paginationPages.map((page, index) => {
                                    if (page === '...') {
                                        return (
                                            <span
                                                key={`ellipsis-${index}`}
                                                className="px-2 text-xs text-muted-foreground select-none"
                                            >
                                                …
                                            </span>
                                        );
                                    }

                                    const pageNum = Number(page);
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
                                                handlePageChange(pageNum)
                                            }
                                            className={`h-8 min-w-8 px-2 font-mono text-xs font-medium tabular-nums transition-colors duration-150 ${
                                                isCurrent
                                                    ? 'bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
                                                    : 'hover:bg-muted'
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
                                onClick={() =>
                                    handlePageChange(links.current_page + 1)
                                }
                                disabled={links.current_page >= links.last_page}
                                className="h-8 gap-1 px-2.5 text-xs"
                                title="Next page"
                            >
                                <span className="hidden sm:inline">Next</span>
                                <ChevronRight
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.5}
                                />
                            </Button>

                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    handlePageChange(links.last_page)
                                }
                                disabled={links.current_page >= links.last_page}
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

            {/* Modals */}
            <ShortenModal
                isOpen={isCreateOpen}
                onClose={() => setIsCreateOpen(false)}
                userLimits={user_limits}
                availableTags={user_tags}
            />

            <EditLinkModal
                link={editingLink}
                isOpen={Boolean(editingLink)}
                onClose={() => setEditingLink(null)}
                availableTags={user_tags}
            />

            <QrModal
                link={qrLink}
                isOpen={Boolean(qrLink)}
                onClose={() => setQrLink(null)}
            />

            <DeleteLinkModal
                link={deletingLink}
                isOpen={Boolean(deletingLink)}
                onClose={() => setDeletingLink(null)}
            />

            {/* Filter by Date Modal */}
            <Dialog open={isDateModalOpen} onOpenChange={setIsDateModalOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-medium text-foreground">
                            <Calendar
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            Filter by date
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Filter links by preset window, single date, or
                            custom range
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div>
                            <label className="text-xs font-medium text-muted-foreground">
                                Quick presets
                            </label>
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {[
                                    { id: 'last_hour', label: 'Last hour' },
                                    { id: 'today', label: 'Today' },
                                    { id: '7d', label: 'Last 7 days' },
                                    { id: '30d', label: 'Last 30 days' },
                                    { id: '60d', label: 'Last 60 days' },
                                    { id: '90d', label: 'Last 90 days' },
                                ].map((preset) => (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => {
                                            setTempDatePreset(preset.id);
                                            setTempDateFrom('');
                                            setTempDateTo('');
                                        }}
                                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                                            tempDatePreset === preset.id
                                                ? 'border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand-ink)]'
                                                : 'border-border bg-card text-foreground hover:bg-muted/60'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="border-t border-border pt-3">
                            <label className="text-xs font-medium text-muted-foreground">
                                Specific day
                            </label>
                            <div className="mt-2">
                                <Input
                                    type="date"
                                    value={
                                        tempDatePreset === 'custom' &&
                                        tempDateFrom === tempDateTo
                                            ? tempDateFrom
                                            : ''
                                    }
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val) {
                                            setTempDatePreset('custom');
                                            setTempDateFrom(val);
                                            setTempDateTo(val);
                                        }
                                    }}
                                    className="h-9 text-xs"
                                />
                            </div>
                        </div>

                        <div className="border-t border-border pt-3">
                            <label className="text-xs font-medium text-muted-foreground">
                                Custom range
                            </label>
                            <div className="mt-2 grid grid-cols-2 gap-3">
                                <div>
                                    <span className="text-xs text-muted-foreground">
                                        From
                                    </span>
                                    <Input
                                        type="date"
                                        value={tempDateFrom}
                                        onChange={(e) => {
                                            setTempDatePreset('custom');
                                            setTempDateFrom(e.target.value);
                                        }}
                                        className="mt-1 h-9 text-xs"
                                    />
                                </div>
                                <div>
                                    <span className="text-xs text-muted-foreground">
                                        To
                                    </span>
                                    <Input
                                        type="date"
                                        value={tempDateTo}
                                        onChange={(e) => {
                                            setTempDatePreset('custom');
                                            setTempDateTo(e.target.value);
                                        }}
                                        className="mt-1 h-9 text-xs"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex items-center justify-between gap-2 border-t border-border pt-3 sm:justify-between">
                        <div>
                            {(tempDatePreset || tempDateFrom || tempDateTo) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleClearDateFilter}
                                    className="h-8 text-xs text-muted-foreground hover:text-foreground"
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsDateModalOpen(false)}
                                className="h-8 text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleApplyDateFilter}
                                className="h-8 rounded-md bg-[var(--brand)] text-xs font-medium text-white hover:bg-[var(--brand-hover)]"
                            >
                                Apply
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add Filter Modal */}
            <Dialog
                open={isAddFilterModalOpen}
                onOpenChange={setIsAddFilterModalOpen}
            >
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-base font-medium text-foreground">
                            <SlidersHorizontal
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            Filter options
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground">
                            Filter by link status, tag, sort order, and page
                            size
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <div>
                            <label className="text-xs font-medium text-muted-foreground">
                                Link status
                            </label>
                            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    {
                                        id: 'all',
                                        label: 'All',
                                        count: tabCounts.all,
                                        color: 'bg-muted-foreground',
                                    },
                                    {
                                        id: 'active',
                                        label: 'Active',
                                        count: tabCounts.active,
                                        color: 'bg-[var(--positive)]',
                                    },
                                    {
                                        id: 'paused',
                                        label: 'Paused',
                                        count: tabCounts.paused,
                                        color: 'bg-amber-500',
                                    },
                                    {
                                        id: 'expired',
                                        label: 'Expired',
                                        count: tabCounts.expired,
                                        color: 'bg-[var(--negative)]',
                                    },
                                ].map((s) => (
                                    <button
                                        key={s.id}
                                        type="button"
                                        onClick={() =>
                                            setTempStatus(s.id as any)
                                        }
                                        className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors duration-150 ${
                                            tempStatus === s.id
                                                ? 'border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand-ink)]'
                                                : 'border-border bg-card hover:bg-muted/60'
                                        }`}
                                    >
                                        <div className="flex items-center gap-1.5 text-xs font-medium">
                                            <span
                                                className={`h-2 w-2 rounded-full ${s.color}`}
                                            />
                                            <span>{s.label}</span>
                                        </div>
                                        <span className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                                            {s.count} links
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filterableTags.length > 0 && (
                            <div className="border-t border-border pt-3">
                                <label className="text-xs font-medium text-muted-foreground">
                                    Tag
                                </label>
                                <div className="mt-2">
                                    <Select
                                        value={tempTag}
                                        onValueChange={setTempTag}
                                    >
                                        <SelectTrigger className="h-9 w-full text-xs">
                                            <Tag className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                            <SelectValue placeholder="All tags" />
                                        </SelectTrigger>
                                        <SelectContent className="max-h-56">
                                            <SelectItem value="all">
                                                All tags ({tabCounts.all})
                                            </SelectItem>
                                            {filterableTags.map((t) => (
                                                <SelectItem
                                                    key={t.id}
                                                    value={t.name}
                                                >
                                                    <div className="flex w-full items-center justify-between gap-3">
                                                        <span>#{t.name}</span>
                                                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                                            ({t.links_count})
                                                        </span>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        )}

                        <div className="border-t border-border pt-3">
                            <label className="text-xs font-medium text-muted-foreground">
                                Sort order
                            </label>
                            <div className="mt-2">
                                <Select
                                    value={tempSort}
                                    onValueChange={setTempSort}
                                >
                                    <SelectTrigger className="h-9 w-full text-xs">
                                        <ArrowUpDown className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                        <SelectValue placeholder="Sort" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="newest">
                                            Newest first
                                        </SelectItem>
                                        <SelectItem value="oldest">
                                            Oldest first
                                        </SelectItem>
                                        <SelectItem value="most_clicks">
                                            Most clicks
                                        </SelectItem>
                                        <SelectItem value="least_clicks">
                                            Least clicks
                                        </SelectItem>
                                        <SelectItem value="title_asc">
                                            Title (A &rarr; Z)
                                        </SelectItem>
                                        <SelectItem value="title_desc">
                                            Title (Z &rarr; A)
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="border-t border-border pt-3">
                            <label className="text-xs font-medium text-muted-foreground">
                                Links per page
                            </label>
                            <div className="mt-2 grid grid-cols-4 gap-2">
                                {['10', '25', '50', '100'].map((num) => (
                                    <button
                                        key={num}
                                        type="button"
                                        onClick={() => setTempPerPage(num)}
                                        className={`rounded-lg border py-2 text-center text-xs font-medium tabular-nums transition-colors duration-150 ${
                                            tempPerPage === num
                                                ? 'border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--brand-ink)]'
                                                : 'border-border bg-card text-foreground hover:bg-muted/60'
                                        }`}
                                    >
                                        {num}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="flex items-center justify-between gap-2 border-t border-border pt-3 sm:justify-between">
                        <div>
                            {(tempStatus !== 'all' ||
                                tempTag !== 'all' ||
                                tempSort !== 'newest' ||
                                tempPerPage !== '10') && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleClearExtraFilters}
                                    className="h-8 text-xs text-muted-foreground hover:text-foreground"
                                >
                                    Reset
                                </Button>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsAddFilterModalOpen(false)}
                                className="h-8 text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleApplyAddFilter}
                                className="h-8 rounded-md bg-[var(--brand)] text-xs font-medium text-white hover:bg-[var(--brand-hover)]"
                            >
                                Apply
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

LinksPage.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: '/dashboard',
        },
        {
            title: 'Links',
            href: '/links',
        },
    ],
};
