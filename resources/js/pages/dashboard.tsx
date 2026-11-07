import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
} from 'lucide-react';
import type {
    PaginatedLinks,
    DashboardStats,
    LinkItem,
    DashboardFilters,
    DashboardCounts,
} from '@/types';
import { truncateUrl, formatNumber, formatDate } from '@/lib/format';
import { dashboard } from '@/routes';

interface DashboardProps {
    links: PaginatedLinks;
    filters: DashboardFilters;
    counts?: DashboardCounts;
    stats: DashboardStats;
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

export default function Dashboard({
    links,
    filters,
    counts,
    stats,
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

    const hasActiveFilters = Boolean(
        searchTerm.trim() ||
        (activeStatus && activeStatus !== 'all') ||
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
        const sort = newParams.sort !== undefined ? newParams.sort : activeSort;
        const perPage =
            newParams.per_page !== undefined
                ? newParams.per_page
                : activePerPage;
        const page = newParams.page !== undefined ? newParams.page : undefined;

        if (search && String(search).trim())
            query.search = String(search).trim();
        if (status && status !== 'all') query.status = String(status);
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

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pt-6 md:p-8">
                {/* Header & Quick Action */}
                <div className="flex flex-col items-start justify-between gap-4 border-b pb-5 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
                            Links & Analytics
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Create, manage, filter, and track real-time
                            performance of your short URLs.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="flex items-center gap-2 bg-indigo-600 px-4 py-2 font-medium text-white shadow-sm hover:bg-indigo-700"
                    >
                        <Plus className="h-4 w-4" />
                        Create Short Link
                    </Button>
                </div>

                {/* Aggregate Metric Stats */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Links
                            </CardTitle>
                            <Link2 className="h-4 w-4 text-indigo-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Managed across your account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Clicks
                            </CardTitle>
                            <MousePointerClick className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Real-time aggregate redirects
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs transition-colors hover:border-border/80">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Active Links
                            </CardTitle>
                            <Activity className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.active_links)}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Currently routing live traffic
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2 border-b pb-3">
                    <button
                        type="button"
                        onClick={() => handleStatusChange('all')}
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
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
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                            activeStatus === 'active'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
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
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                            activeStatus === 'paused'
                                ? 'bg-amber-600 text-white shadow-xs'
                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                    >
                        <span className="flex h-2 w-2 rounded-full bg-amber-400" />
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
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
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
                            className="ml-auto h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                            <RotateCcw className="h-3 w-3" />
                            Reset filters
                        </Button>
                    )}
                </div>

                {/* Filter Toolbar: Search, Sort, Per-Page */}
                <div className="flex flex-col items-stretch justify-between gap-3 md:flex-row md:items-center">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative max-w-lg min-w-[280px] flex-1"
                    >
                        <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search by title, short slug, or destination..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pr-9 pl-9 text-sm"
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

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Sort Selector */}
                        <div className="flex items-center gap-1.5">
                            <span className="hidden text-xs text-muted-foreground sm:inline-block">
                                <ArrowUpDown className="mr-1 inline h-3.5 w-3.5" />
                                Sort:
                            </span>
                            <Select
                                value={activeSort}
                                onValueChange={handleSortChange}
                            >
                                <SelectTrigger className="h-9 w-[170px] text-xs">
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
                        <div className="flex items-center gap-1.5">
                            <span className="hidden text-xs text-muted-foreground sm:inline-block">
                                <SlidersHorizontal className="mr-1 inline h-3.5 w-3.5" />
                                Show:
                            </span>
                            <Select
                                value={String(activePerPage)}
                                onValueChange={handlePerPageChange}
                            >
                                <SelectTrigger className="h-9 w-[110px] text-xs">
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
                                    <CardContent className="p-4 sm:p-5">
                                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                                            {/* Link Info */}
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate text-base font-semibold text-foreground">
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
                                                        href={link.short_url}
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
                                                        href={link.original_url}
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
                                                <div className="flex items-center gap-1">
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
            />

            <EditLinkModal
                link={editingLink}
                isOpen={Boolean(editingLink)}
                onClose={() => setEditingLink(null)}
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
