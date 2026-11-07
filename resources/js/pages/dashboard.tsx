import React, { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
    Power,
    CheckCircle2,
    AlertCircle,
} from 'lucide-react';
import type { PaginatedLinks, DashboardStats, LinkItem } from '@/types';
import { truncateUrl, formatNumber, formatDate } from '@/lib/format';
import { dashboard } from '@/routes';

interface DashboardProps {
    links: PaginatedLinks;
    filters: {
        search?: string;
    };
    stats: DashboardStats;
}

export default function Dashboard({ links, filters, stats }: DashboardProps) {
    const [searchTerm, setSearchTerm] = useState<string>(filters?.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
    const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
    const [qrLink, setQrLink] = useState<LinkItem | null>(null);
    const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    // Client-side quick filter on current page items for immediate responsiveness
    const filteredLinks = useMemo(() => {
        if (!searchTerm.trim()) return links.data;
        const q = searchTerm.toLowerCase();
        return links.data.filter(
            (item) =>
                item.title?.toLowerCase().includes(q) ||
                item.short_code.toLowerCase().includes(q) ||
                item.custom_slug?.toLowerCase().includes(q) ||
                item.original_url.toLowerCase().includes(q)
        );
    }, [links.data, searchTerm]);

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
                        link.is_active ? 'Link deactivated' : 'Link activated'
                    );
                },
            }
        );
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/dashboard',
            { search: searchTerm },
            { preserveState: true, replace: true }
        );
    };

    return (
        <>
            <Head title="Dashboard - Link Management" />

            <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 max-w-7xl mx-auto w-full">
                {/* Header & Quick Action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b pb-5">
                    <div>
                        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                            Links & Analytics
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">
                            Create, manage, and track real-time performance of your short URLs.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-2 px-4 py-2 font-medium"
                    >
                        <Plus className="h-4 w-4" />
                        Create Short Link
                    </Button>
                </div>

                {/* Aggregate Metric Stats */}
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Links
                            </CardTitle>
                            <Link2 className="h-4 w-4 text-indigo-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.total_links)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Managed across your account
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Total Clicks
                            </CardTitle>
                            <MousePointerClick className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.total_clicks)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Real-time aggregate redirects
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs hover:border-border/80 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-muted-foreground">
                                Active Links
                            </CardTitle>
                            <Activity className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatNumber(stats.active_links)}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Currently routing live traffic
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Search Bar & Filters */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Filter by title, slug, or destination..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 pr-4 text-sm"
                        />
                    </form>

                    <div className="text-xs text-muted-foreground self-center">
                        Showing {filteredLinks.length} of {links.total} total links
                    </div>
                </div>

                {/* Link Feed / List */}
                <div className="space-y-3">
                    {filteredLinks.length === 0 ? (
                        <Card className="p-12 text-center border-dashed">
                            <div className="flex flex-col items-center justify-center space-y-3 max-w-sm mx-auto">
                                <div className="p-3 bg-muted rounded-full">
                                    <Link2 className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <h3 className="text-base font-semibold">No links found</h3>
                                <p className="text-xs text-muted-foreground">
                                    {searchTerm
                                        ? `No short links matching "${searchTerm}". Try a different search.`
                                        : 'You haven’t created any shortened links yet. Click below to create your first one!'}
                                </p>
                                <Button
                                    onClick={() => setIsCreateOpen(true)}
                                    size="sm"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white mt-2"
                                >
                                    <Plus className="h-4 w-4 mr-1.5" />
                                    Create Short Link
                                </Button>
                            </div>
                        </Card>
                    ) : (
                        filteredLinks.map((link) => {
                            const isExpired =
                                link.expires_at !== null &&
                                new Date(link.expires_at) < new Date();

                            return (
                                <Card
                                    key={link.id}
                                    className="overflow-hidden shadow-2xs hover:shadow-sm transition-shadow border border-border/70"
                                >
                                    <CardContent className="p-4 sm:p-5">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                            {/* Link Info */}
                                            <div className="space-y-1.5 min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-semibold text-base text-foreground truncate">
                                                        {link.title || link.display_code}
                                                    </span>

                                                    {/* Status Badges */}
                                                    {!link.is_active ? (
                                                        <Badge variant="outline" className="text-muted-foreground border-border text-xs">
                                                            Paused
                                                        </Badge>
                                                    ) : isExpired ? (
                                                        <Badge variant="destructive" className="text-xs">
                                                            Expired
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-xs">
                                                            Active
                                                        </Badge>
                                                    )}
                                                </div>

                                                {/* Short URL & Copy */}
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <a
                                                        href={link.short_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                                                    >
                                                        {link.short_url}
                                                        <ExternalLink className="h-3 w-3" />
                                                    </a>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopy(link)}
                                                        className="p-1 text-muted-foreground hover:text-foreground rounded transition-colors"
                                                        title="Copy short link"
                                                    >
                                                        {copiedId === link.id ? (
                                                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3.5 w-3.5" />
                                                        )}
                                                    </button>
                                                </div>

                                                {/* Destination URL */}
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
                                                    <span className="font-medium text-foreground/70 shrink-0">Destination:</span>
                                                    <a
                                                        href={link.original_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="truncate hover:text-foreground transition-colors"
                                                        title={link.original_url}
                                                    >
                                                        {truncateUrl(link.original_url, 60)}
                                                    </a>
                                                </div>

                                                {/* Metadata footer */}
                                                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted-foreground">
                                                    <span className="flex items-center gap-1">
                                                        <Calendar className="h-3 w-3" /> {formatDate(link.created_at)}
                                                    </span>
                                                    {link.expires_at && (
                                                        <span className="flex items-center gap-1">
                                                            Expires: {formatDate(link.expires_at)}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Metrics & Actions */}
                                            <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0">
                                                {/* Click Counter Pill */}
                                                <Link
                                                    href={`/analytics/${link.id}`}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted text-xs font-semibold text-foreground transition-colors border"
                                                    title="View detailed analytics"
                                                >
                                                    <BarChart3 className="h-3.5 w-3.5 text-indigo-500" />
                                                    <span>{formatNumber(link.total_clicks)}</span>
                                                    <span className="text-muted-foreground font-normal">clicks</span>
                                                </Link>

                                                {/* Action Buttons */}
                                                <div className="flex items-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setQrLink(link)}
                                                        title="QR Code & Download"
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <QrCode className="h-4 w-4" />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleToggleActive(link)}
                                                        title={link.is_active ? 'Pause link' : 'Activate link'}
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
                                                        onClick={() => setEditingLink(link)}
                                                        title="Edit destination"
                                                        className="h-8 w-8 p-0"
                                                    >
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setDeletingLink(link)}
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

                {/* Pagination Controls */}
                {links.last_page > 1 && (
                    <div className="flex items-center justify-between border-t pt-4">
                        <div className="text-xs text-muted-foreground">
                            Page {links.current_page} of {links.last_page}
                        </div>
                        <div className="flex items-center gap-2">
                            {links.prev_page_url ? (
                                <Link href={links.prev_page_url} preserveScroll>
                                    <Button variant="outline" size="sm" className="h-8 gap-1">
                                        <ChevronLeft className="h-4 w-4" /> Prev
                                    </Button>
                                </Link>
                            ) : (
                                <Button variant="outline" size="sm" disabled className="h-8 gap-1">
                                    <ChevronLeft className="h-4 w-4" /> Prev
                                </Button>
                            )}

                            {links.next_page_url ? (
                                <Link href={links.next_page_url} preserveScroll>
                                    <Button variant="outline" size="sm" className="h-8 gap-1">
                                        Next <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </Link>
                            ) : (
                                <Button variant="outline" size="sm" disabled className="h-8 gap-1">
                                    Next <ChevronRight className="h-4 w-4" />
                                </Button>
                            )}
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
