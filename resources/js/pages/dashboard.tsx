import React, { useState, useEffect, useMemo } from 'react';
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
    MousePointerClick,
    Activity,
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
    Clock,
    Share2,
    Tag,
    Globe,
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
import { dashboard } from '@/routes';

interface DashboardProps {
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

interface LinkThumbnailProps {
    url: string;
    ogImage?: string | null;
    title?: string | null;
}

function LinkThumbnail({ url, ogImage, title }: LinkThumbnailProps) {
    const [imgError, setImgError] = useState(false);
    const [faviconError, setFaviconError] = useState(false);

    const domain = useMemo(() => {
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

export default function Dashboard({
    links,
    filters,
    counts,
    stats,
    user_limits,
    user_tags = [],
}: DashboardProps) {
    const [searchTerm, setSearchTerm] = useState<string>(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
    const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
    const [qrLink, setQrLink] = useState<LinkItem | null>(null);
    const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    // Keep searchTerm in sync with props
    useEffect(() => {
        setSearchTerm(filters?.search || '');
    }, [filters?.search]);

    const activeStatus = filters?.status || 'all';
    const activeSort = filters?.sort || 'newest';
    const activePerPage = filters?.per_page || 10;
    const activeTag = filters?.tag;

    const hasActiveFilters = Boolean(
        searchTerm.trim() ||
        (activeStatus && activeStatus !== 'all') ||
        activeTag ||
        (activeSort && activeSort !== 'newest') ||
        (activePerPage && Number(activePerPage) !== 10),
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
        if (perPage && Number(perPage) !== 10) query.per_page = Number(perPage);
        if (page && Number(page) > 1) query.page = Number(page);

        router.get('/dashboard', query, {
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
            '/dashboard',
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleCopy = (link: LinkItem) => {
        navigator.clipboard.writeText(link.short_url);
        setCopiedId(link.id);
        toast.success('Short link copied to clipboard!', {
            description: link.short_url,
        });
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleShare = async (link: LinkItem) => {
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
                return;
            } catch (err: unknown) {
                if (err instanceof Error && err.name === 'AbortError') {
                    return;
                }
            }
        }

        // Fallback to copy if Web Share API is not supported or was cancelled
        handleCopy(link);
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
            <Head title="Dashboard - Link Management" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 p-3 pt-4 sm:space-y-6 sm:p-6 md:p-8">
                {/* Header & Quick Action */}
                <div className="flex items-center justify-between gap-3 border-b pb-3 sm:pb-5">
                    <div>
                        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl md:text-3xl">
                            Links & Analytics
                        </h1>
                        <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block sm:text-sm">
                            Create, manage, filter, and track real-time
                            performance of your short URLs.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex shrink-0 items-center gap-1.5 bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-indigo-700 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create Short Link</span>
                    </Button>
                </div>

                {/* Aggregate Metric Stats (Mobile-friendly 3-col row) */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                    <Card className="border border-border/70 shadow-2xs transition-colors hover:border-border/80">
                        <CardContent className="p-2.5 sm:p-5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-muted-foreground sm:text-sm">
                                    Total Links
                                </span>
                                <Link2 className="h-3.5 w-3.5 text-indigo-500 sm:h-4 sm:w-4" />
                            </div>
                            <div className="mt-1 text-base font-bold sm:mt-2 sm:text-2xl">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                                Managed across your account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/70 shadow-2xs transition-colors hover:border-border/80">
                        <CardContent className="p-2.5 sm:p-5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-muted-foreground sm:text-sm">
                                    Total Clicks
                                </span>
                                <MousePointerClick className="h-3.5 w-3.5 text-emerald-500 sm:h-4 sm:w-4" />
                            </div>
                            <div className="mt-1 text-base font-bold sm:mt-2 sm:text-2xl">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                                Real-time aggregate redirects
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border border-border/70 shadow-2xs transition-colors hover:border-border/80">
                        <CardContent className="p-2.5 sm:p-5">
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-muted-foreground sm:text-sm">
                                    Active Links
                                </span>
                                <Activity className="h-3.5 w-3.5 text-blue-500 sm:h-4 sm:w-4" />
                            </div>
                            <div className="mt-1 text-base font-bold sm:mt-2 sm:text-2xl">
                                {formatNumber(stats.active_links)}
                            </div>
                            <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                                Currently routing live traffic
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex scrollbar-none items-center gap-1.5 overflow-x-auto border-b pb-2 sm:flex-wrap sm:gap-2 sm:pb-3">
                    <button
                        type="button"
                        onClick={() => handleStatusChange('all')}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                            activeStatus === 'all'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <span>All Links</span>
                        <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                activeStatus === 'all'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-background text-foreground/70'
                            }`}
                        >
                            {tabCounts.all}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleStatusChange('active')}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                            activeStatus === 'active'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 sm:h-2 sm:w-2" />
                        <span>Active</span>
                        <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                activeStatus === 'active'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-background text-foreground/70'
                            }`}
                        >
                            {tabCounts.active}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleStatusChange('paused')}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                            activeStatus === 'paused'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <span className="flex h-1.5 w-1.5 rounded-full bg-amber-400 sm:h-2 sm:w-2" />
                        <span>Paused</span>
                        <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                activeStatus === 'paused'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-background text-foreground/70'
                            }`}
                        >
                            {tabCounts.paused}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleStatusChange('expired')}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${
                            activeStatus === 'expired'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <Clock className="h-3 w-3" />
                        <span>Expired</span>
                        <span
                            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                activeStatus === 'expired'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-background text-foreground/70'
                            }`}
                        >
                            {tabCounts.expired}
                        </span>
                    </button>

                    {hasActiveFilters && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleResetAllFilters}
                            className="ml-auto h-7 shrink-0 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                            <RotateCcw className="h-3 w-3" />
                            <span className="xs:inline hidden">
                                Reset filters
                            </span>
                            <span className="xs:hidden">Reset</span>
                        </Button>
                    )}
                </div>

                {/* Quick Tag Pills Horizontal Filter Bar */}
                {user_tags.length > 0 && (
                    <div className="flex scrollbar-none items-center gap-1.5 overflow-x-auto pb-1">
                        <span className="flex shrink-0 items-center gap-1 pr-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                            <Tag className="h-3 w-3 text-indigo-500" />
                            Tags:
                        </span>
                        <button
                            type="button"
                            onClick={() =>
                                updateQuery({ tag: undefined, page: undefined })
                            }
                            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                !activeTag
                                    ? 'bg-indigo-600 font-semibold text-white shadow-2xs'
                                    : 'border border-border/50 bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            All Tags
                        </button>
                        {user_tags.map((t) => {
                            const isSelected = activeTag === t.name;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() =>
                                        updateQuery({
                                            tag: isSelected
                                                ? undefined
                                                : t.name,
                                            page: undefined,
                                        })
                                    }
                                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                                        isSelected
                                            ? 'bg-indigo-600 font-semibold text-white shadow-2xs'
                                            : 'border border-border/50 bg-card text-foreground hover:border-indigo-500/40 hover:bg-muted/60'
                                    }`}
                                >
                                    <span>{t.name}</span>
                                    {typeof t.links_count === 'number' && (
                                        <span
                                            className={`py-0.2 rounded-full px-1.5 text-[10px] font-semibold ${
                                                isSelected
                                                    ? 'bg-white/20 text-white'
                                                    : 'bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            {t.links_count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Filter Toolbar: Search, Sort, Per-Page */}
                <div className="flex flex-col items-stretch justify-between gap-2.5 md:flex-row md:items-center">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative max-w-lg min-w-0 flex-1"
                    >
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search by title, slug, destination, or tag..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-9 pr-9 pl-9 text-xs sm:text-sm"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={handleClearSearch}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                                title="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </form>

                    <div className="flex flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
                        {/* Tag Selector Dropdown */}
                        {user_tags.length > 0 && (
                            <div className="flex min-w-[130px] flex-1 items-center gap-1.5 sm:flex-initial">
                                <span className="hidden text-xs text-muted-foreground lg:inline-block">
                                    <Tag className="mr-1 inline h-3.5 w-3.5 text-indigo-500" />
                                    Tag:
                                </span>
                                <Select
                                    value={activeTag || 'all'}
                                    onValueChange={(val) =>
                                        updateQuery({
                                            tag:
                                                val === 'all' ? undefined : val,
                                            page: undefined,
                                        })
                                    }
                                >
                                    <SelectTrigger className="h-9 w-full text-xs sm:w-[150px]">
                                        <SelectValue placeholder="All Tags" />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-64">
                                        <SelectItem value="all">
                                            <span className="font-medium">
                                                All Tags ({tabCounts.all})
                                            </span>
                                        </SelectItem>
                                        {user_tags.map((t) => (
                                            <SelectItem
                                                key={t.id}
                                                value={t.name}
                                            >
                                                <div className="flex w-full items-center justify-between gap-2">
                                                    <span className="max-w-[120px] truncate">
                                                        {t.name}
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
                            </div>
                        )}

                        {/* Sort Selector */}
                        <div className="flex min-w-[130px] flex-1 items-center gap-1.5 sm:flex-initial">
                            <span className="hidden text-xs text-muted-foreground lg:inline-block">
                                <ArrowUpDown className="mr-1 inline h-3.5 w-3.5" />
                                Sort:
                            </span>
                            <Select
                                value={activeSort}
                                onValueChange={handleSortChange}
                            >
                                <SelectTrigger className="h-9 w-full text-xs sm:w-[150px]">
                                    <SelectValue placeholder="Sort links..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="newest">
                                        Newest First
                                    </SelectItem>
                                    <SelectItem value="oldest">
                                        Oldest First
                                    </SelectItem>
                                    <SelectItem value="most_clicks">
                                        Most Clicks
                                    </SelectItem>
                                    <SelectItem value="least_clicks">
                                        Least Clicks
                                    </SelectItem>
                                    <SelectItem value="title_asc">
                                        Title (A → Z)
                                    </SelectItem>
                                    <SelectItem value="title_desc">
                                        Title (Z → A)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Per Page Selector */}
                        <div className="flex min-w-[90px] flex-1 items-center gap-1.5 sm:flex-initial">
                            <span className="hidden text-xs text-muted-foreground lg:inline-block">
                                <SlidersHorizontal className="mr-1 inline h-3.5 w-3.5" />
                                Show:
                            </span>
                            <Select
                                value={String(activePerPage)}
                                onValueChange={handlePerPageChange}
                            >
                                <SelectTrigger className="h-9 w-full text-xs sm:w-[110px]">
                                    <SelectValue placeholder="Rows" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">
                                        10 / page
                                    </SelectItem>
                                    <SelectItem value="25">
                                        25 / page
                                    </SelectItem>
                                    <SelectItem value="50">
                                        50 / page
                                    </SelectItem>
                                    <SelectItem value="100">
                                        100 / page
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Active Tag Filter Pill */}
                {activeTag && (
                    <div className="flex items-center gap-2 pt-0.5">
                        <span className="text-xs text-muted-foreground">
                            Filtered by tag:
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                            <Tag className="h-3 w-3" />
                            <span>{activeTag}</span>
                            <button
                                type="button"
                                onClick={() =>
                                    updateQuery({
                                        tag: undefined,
                                        page: undefined,
                                    })
                                }
                                className="ml-1 rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-destructive"
                                title="Clear tag filter"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    </div>
                )}

                {/* Active filter summary pill */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div>
                        Showing{' '}
                        <span className="font-semibold text-foreground">
                            {links.total === 0 ? 0 : (links.from ?? 1)}
                        </span>{' '}
                        to{' '}
                        <span className="font-semibold text-foreground">
                            {links.to ?? links.data.length}
                        </span>{' '}
                        of{' '}
                        <span className="font-semibold text-foreground">
                            {formatNumber(links.total)}
                        </span>{' '}
                        total links
                    </div>

                    {hasActiveFilters && (
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                                Filters active
                            </span>
                        </div>
                    )}
                </div>

                {/* Link Feed / List */}
                <div className="space-y-3">
                    {links.data.length === 0 ? (
                        <Card className="border-dashed p-12 text-center">
                            <div className="mx-auto flex max-w-sm flex-col items-center justify-center space-y-3">
                                <div className="rounded-full bg-muted p-3">
                                    <Link2 className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <h3 className="text-base font-semibold">
                                    No links found
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    {hasActiveFilters
                                        ? 'No shortened links match your active filters and search criteria.'
                                        : 'You haven’t created any shortened links yet. Click below to create your first one!'}
                                </p>
                                {hasActiveFilters ? (
                                    <Button
                                        onClick={handleResetAllFilters}
                                        variant="outline"
                                        size="sm"
                                        className="mt-2"
                                    >
                                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                        Clear all filters
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={() => setIsCreateOpen(true)}
                                        size="sm"
                                        className="mt-2 bg-indigo-600 text-white hover:bg-indigo-700"
                                    >
                                        <Plus className="mr-1.5 h-4 w-4" />
                                        Create Short Link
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
                                    className="overflow-hidden border border-border/70 shadow-2xs transition-shadow hover:shadow-sm"
                                >
                                    <CardContent className="p-3.5 sm:p-5">
                                        <div className="flex flex-col justify-between gap-3 sm:gap-4 md:flex-row md:items-center">
                                            {/* Link Info with Thumbnail Wrapper */}
                                            <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-3.5">
                                                {/* Destination Thumbnail Preview */}
                                                <a
                                                    href={link.original_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="group/thumb relative mt-0.5 h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-muted/30 shadow-2xs transition-all hover:border-indigo-500/50 hover:shadow-xs sm:h-14 sm:w-14"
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

                                                {/* Link Info */}
                                                <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
                                                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                        <span className="truncate text-sm font-semibold text-foreground sm:text-base">
                                                            {link.title ||
                                                                link.display_code}
                                                        </span>

                                                        {/* Status Badges */}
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

                                                    {/* Short URL & Copy */}
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <a
                                                            href={
                                                                link.short_url
                                                            }
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="flex items-center gap-1 font-mono text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                                        >
                                                            {link.short_url}
                                                            <ExternalLink className="h-3 w-3" />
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
                                                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                            ) : (
                                                                <Copy className="h-3.5 w-3.5" />
                                                            )}
                                                        </button>
                                                    </div>

                                                    {/* Destination URL */}
                                                    <div className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                                        <span className="shrink-0 font-medium text-foreground/70">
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

                                                    {/* Metadata footer */}
                                                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="h-3 w-3" />{' '}
                                                            {formatDate(
                                                                link.created_at,
                                                            )}
                                                        </span>
                                                        {link.expires_at && (
                                                            <span className="flex items-center gap-1">
                                                                Expires:{' '}
                                                                {formatDate(
                                                                    link.expires_at,
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {/* Link Tags */}
                                                    {link.tags &&
                                                        link.tags.length >
                                                            0 && (
                                                            <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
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
                                                                            title={`Filter links tagged "${tag.name}"`}
                                                                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-all ${
                                                                                activeTag ===
                                                                                tag.name
                                                                                    ? 'bg-indigo-600 font-semibold text-white shadow-2xs'
                                                                                    : 'border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 dark:bg-indigo-500/20 dark:text-indigo-400'
                                                                            }`}
                                                                        >
                                                                            <Tag className="h-2.5 w-2.5" />
                                                                            <span>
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

                                            {/* Metrics & Actions */}
                                            <div className="flex items-center justify-between gap-3 border-t pt-3 md:justify-end md:border-t-0 md:pt-0">
                                                {/* Click Counter Pill */}
                                                <Link
                                                    href={`/analytics/${link.id}`}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/60 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                                                    title="View detailed analytics"
                                                >
                                                    <BarChart3 className="h-3.5 w-3.5 text-indigo-500" />
                                                    <span>
                                                        {formatNumber(
                                                            link.total_clicks,
                                                        )}
                                                    </span>
                                                    <span className="font-normal text-muted-foreground">
                                                        clicks
                                                    </span>
                                                </Link>

                                                {/* Action Buttons */}
                                                <div className="flex items-center gap-0.5 sm:gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleShare(link)
                                                        }
                                                        title="Share short link"
                                                        className="h-8 w-8 p-0 text-muted-foreground hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/30"
                                                    >
                                                        <Share2 className="h-4 w-4" />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setQrLink(link)
                                                        }
                                                        title="QR Code & Download"
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <QrCode className="h-4 w-4" />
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
                                                                ? 'Pause link'
                                                                : 'Activate link'
                                                        }
                                                        className={`h-8 w-8 p-0 ${
                                                            link.is_active
                                                                ? 'text-emerald-600 hover:text-emerald-700'
                                                                : 'text-muted-foreground hover:text-foreground'
                                                        }`}
                                                    >
                                                        <Power className="h-4 w-4" />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() =>
                                                            setEditingLink(link)
                                                        }
                                                        title="Edit destination"
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Edit2 className="h-4 w-4" />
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
                                                        <Trash2 className="h-4 w-4" />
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

                {/* Enhanced Pagination Controls */}
                {links.total > 0 && (
                    <div className="flex flex-col items-center justify-between gap-4 border-t pt-5 sm:flex-row">
                        {/* Status text */}
                        <div className="text-xs text-muted-foreground">
                            Page{' '}
                            <span className="font-semibold text-foreground">
                                {links.current_page}
                            </span>{' '}
                            of{' '}
                            <span className="font-semibold text-foreground">
                                {links.last_page}
                            </span>{' '}
                            ({links.total}{' '}
                            {links.total === 1 ? 'item' : 'total items'})
                        </div>

                        {/* Page navigation buttons */}
                        <div className="flex flex-wrap items-center gap-1.5">
                            {/* First page button */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handlePageChange(1)}
                                disabled={links.current_page <= 1}
                                className="h-8 w-8 p-0"
                                title="First Page"
                            >
                                <ChevronsLeft className="h-4 w-4" />
                            </Button>

                            {/* Previous button */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    handlePageChange(links.current_page - 1)
                                }
                                disabled={links.current_page <= 1}
                                className="h-8 gap-1 px-2.5 text-xs"
                                title="Previous Page"
                            >
                                <ChevronLeft className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Prev</span>
                            </Button>

                            {/* Numbered Page Buttons */}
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
                                            className={`h-8 min-w-[32px] px-2 text-xs font-medium transition-all ${
                                                isCurrent
                                                    ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                                                    : 'hover:bg-muted'
                                            }`}
                                        >
                                            {pageNum}
                                        </Button>
                                    );
                                })}
                            </div>

                            {/* Next button */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    handlePageChange(links.current_page + 1)
                                }
                                disabled={links.current_page >= links.last_page}
                                className="h-8 gap-1 px-2.5 text-xs"
                                title="Next Page"
                            >
                                <span className="hidden sm:inline">Next</span>
                                <ChevronRight className="h-3.5 w-3.5" />
                            </Button>

                            {/* Last page button */}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    handlePageChange(links.last_page)
                                }
                                disabled={links.current_page >= links.last_page}
                                className="h-8 w-8 p-0"
                                title="Last Page"
                            >
                                <ChevronsRight className="h-4 w-4" />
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
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
