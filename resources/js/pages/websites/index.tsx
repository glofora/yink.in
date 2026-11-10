import React, { useState, useEffect } from 'react';
import { Head, Link, useForm, router, usePage } from '@inertiajs/react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    TrackerScriptModal,
    type TrackedWebsiteItem,
} from '@/components/tracker-script-modal';
import { WebsiteHelpModal } from '@/components/website-help-modal';
import {
    Globe,
    Plus,
    Code,
    BarChart3,
    Trash2,
    Power,
    Activity,
    ExternalLink,
    Search,
    Eye,
    Users,
    Clock,
    Sparkles,
    ShieldCheck,
    BookOpen,
} from 'lucide-react';
import { formatNumber } from '@/lib/format';
import { toast } from 'sonner';

interface WebsitesIndexProps {
    websites: TrackedWebsiteItem[];
    app_url: string;
}

export default function WebsitesIndexPage({
    websites,
    app_url,
}: WebsitesIndexProps) {
    const { flash } = usePage<{
        flash?: { success?: string; new_website_id?: number };
    }>().props;

    const [search, setSearch] = useState('');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const [selectedSnippetWebsite, setSelectedSnippetWebsite] =
        useState<TrackedWebsiteItem | null>(null);
    const [deleteWebsite, setDeleteWebsite] =
        useState<TrackedWebsiteItem | null>(null);

    // Auto-open snippet modal if a new website was just registered
    useEffect(() => {
        if (flash?.new_website_id) {
            const found = websites.find((w) => w.id === flash.new_website_id);
            if (found) {
                setSelectedSnippetWebsite(found);
            }
        }
    }, [flash, websites]);

    // Create Website Form
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        domain: '',
    });

    const handleCreateWebsite = (e: React.FormEvent) => {
        e.preventDefault();
        post('/websites', {
            onSuccess: () => {
                setIsCreateOpen(false);
                reset();
            },
        });
    };

    const handleToggleActive = (w: TrackedWebsiteItem) => {
        router.patch(
            `/websites/${w.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        `Tracking ${w.is_active ? 'paused' : 'resumed'} for ${w.name}`,
                    );
                },
            },
        );
    };

    const handleDeleteConfirm = () => {
        if (!deleteWebsite) return;
        router.delete(`/websites/${deleteWebsite.id}`, {
            onSuccess: () => {
                toast.success(`Deleted ${deleteWebsite.name}`);
                setDeleteWebsite(null);
            },
        });
    };

    // Filter websites
    const filteredWebsites = websites.filter(
        (w) =>
            w.name.toLowerCase().includes(search.toLowerCase()) ||
            w.domain.toLowerCase().includes(search.toLowerCase()),
    );

    // Aggregate statistics
    const totalWebsites = websites.length;
    const totalPageviews = websites.reduce(
        (acc, w) => acc + (w.total_pageviews || 0),
        0,
    );
    const todayPageviews = websites.reduce(
        (acc, w) => acc + (w.today_pageviews || 0),
        0,
    );
    const activeWebsites = websites.filter((w) => w.is_active).length;

    return (
        <>
            <Head title="Web Analytics & Telemetry - Yink.in" />

            <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
                {/* Header Toolbar */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                                <BarChart3 className="h-5 w-5" />
                            </div>
                            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                                Web Analytics & Telemetry
                            </h1>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                            Embed privacy-friendly analytics on any website,
                            inspect live traffic, and monitor audience
                            telemetry.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsHelpOpen(true)}
                            className="gap-2 border-border"
                        >
                            <BookOpen className="h-4 w-4 text-indigo-500" />
                            <span>Setup Guide</span>
                        </Button>

                        <Button
                            type="button"
                            onClick={() => setIsCreateOpen(true)}
                            className="gap-2 bg-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Register Website</span>
                        </Button>
                    </div>
                </div>

                {/* 4 Summary Metric Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Tracked Domains
                                </span>
                                <Globe className="h-4 w-4 text-indigo-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {formatNumber(totalWebsites)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                {activeWebsites} active tracking
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total Pageviews
                                </span>
                                <Eye className="h-4 w-4 text-indigo-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {formatNumber(totalPageviews)}
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                All-time telemetry events
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Today's Pageviews
                                </span>
                                <Activity className="h-4 w-4 text-emerald-500" />
                            </div>
                            <div className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                {formatNumber(todayPageviews)}
                            </div>
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Recorded since midnight
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border/70 shadow-2xs">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Privacy Guarantee
                                </span>
                                <ShieldCheck className="h-4 w-4 text-cyan-500" />
                            </div>
                            <div className="mt-2 text-base font-bold text-foreground sm:text-lg">
                                Zero-Cookie
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                                GDPR & PECR compliant
                            </span>
                        </CardContent>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Filter by name or domain (e.g. al-suhail.ae)..."
                            className="pl-9 h-9 text-xs sm:text-sm"
                        />
                    </div>
                </div>

                {/* Websites List */}
                <div className="space-y-3">
                    {filteredWebsites.length === 0 ? (
                        <Card className="border-dashed border-border/80 p-8 text-center sm:p-12">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20">
                                <Globe className="h-6 w-6" />
                            </div>
                            <h3 className="mt-4 text-sm font-bold text-foreground sm:text-base">
                                {websites.length === 0
                                    ? 'No tracked websites registered yet'
                                    : 'No websites match your filter'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                                Register your website to get a lightweight
                                telemetry snippet and inspect live visitor
                                activity.
                            </p>
                            {websites.length === 0 && (
                                <Button
                                    type="button"
                                    onClick={() => setIsCreateOpen(true)}
                                    className="mt-4 gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700"
                                >
                                    <Plus className="h-4 w-4" />
                                    <span>Register First Website</span>
                                </Button>
                            )}
                        </Card>
                    ) : (
                        filteredWebsites.map((website) => (
                            <Card
                                key={website.id}
                                className="group border-border/70 shadow-2xs transition-all hover:border-indigo-500/40 hover:shadow-xs"
                            >
                                <CardContent className="p-4 sm:p-5">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        {/* Website Identity */}
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20">
                                                    <Globe className="h-4 w-4" />
                                                </div>
                                                <Link
                                                    href={`/websites/${website.id}/analytics`}
                                                    className="truncate text-sm font-bold text-foreground hover:text-indigo-600 sm:text-base dark:hover:text-indigo-400"
                                                >
                                                    {website.name}
                                                </Link>
                                                <Badge
                                                    variant={
                                                        website.is_active
                                                            ? 'default'
                                                            : 'secondary'
                                                    }
                                                    className={
                                                        website.is_active
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px]'
                                                            : 'bg-amber-500/10 text-amber-600 text-[11px]'
                                                    }
                                                >
                                                    {website.is_active
                                                        ? 'Active'
                                                        : 'Paused'}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                                <a
                                                    href={`https://${website.domain}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 font-mono font-medium text-foreground/80 hover:text-indigo-600 dark:hover:text-indigo-400"
                                                >
                                                    <span>
                                                        {website.domain}
                                                    </span>
                                                    <ExternalLink className="h-3 w-3" />
                                                </a>
                                                <span>•</span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    Last hit:{' '}
                                                    <strong className="font-semibold text-foreground">
                                                        {
                                                            website.last_activity_at
                                                        }
                                                    </strong>
                                                </span>
                                                {website.last_pathname && (
                                                    <span className="hidden font-mono text-[11px] text-muted-foreground/80 md:inline">
                                                        (
                                                        {website.last_pathname})
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Metrics Pill & Action Buttons */}
                                        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                                            {/* Quick metrics */}
                                            <div className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-1.5 text-xs">
                                                <div className="flex items-center gap-1">
                                                    <Eye className="h-3.5 w-3.5 text-indigo-500" />
                                                    <span className="font-semibold text-foreground">
                                                        {formatNumber(
                                                            website.total_pageviews ||
                                                                0,
                                                        )}
                                                    </span>
                                                    <span className="hidden text-muted-foreground sm:inline">
                                                        views
                                                    </span>
                                                </div>
                                                <div className="h-3 w-px bg-border" />
                                                <div className="flex items-center gap-1">
                                                    <Users className="h-3.5 w-3.5 text-cyan-500" />
                                                    <span className="font-semibold text-foreground">
                                                        {formatNumber(
                                                            website.unique_visitors ||
                                                                0,
                                                        )}
                                                    </span>
                                                    <span className="hidden text-muted-foreground sm:inline">
                                                        visitors
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center gap-1.5">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setSelectedSnippetWebsite(
                                                            website,
                                                        )
                                                    }
                                                    className="h-8 gap-1.5 text-xs"
                                                    title="View install script snippet"
                                                >
                                                    <Code className="h-3.5 w-3.5 text-indigo-500" />
                                                    <span className="hidden sm:inline">
                                                        Script
                                                    </span>
                                                </Button>

                                                <Link
                                                    href={`/websites/${website.id}/analytics`}
                                                >
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        className="h-8 gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                                                    >
                                                        <BarChart3 className="h-3.5 w-3.5" />
                                                        <span>Analytics</span>
                                                    </Button>
                                                </Link>

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleToggleActive(
                                                            website,
                                                        )
                                                    }
                                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                    title={
                                                        website.is_active
                                                            ? 'Pause tracking'
                                                            : 'Resume tracking'
                                                    }
                                                >
                                                    <Power
                                                        className={`h-4 w-4 ${website.is_active ? 'text-emerald-500' : 'text-muted-foreground'}`}
                                                    />
                                                </Button>

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setDeleteWebsite(
                                                            website,
                                                        )
                                                    }
                                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                                    title="Delete website"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            </div>

            {/* Create Website Modal */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="w-full max-w-[calc(100vw-2rem)] overflow-hidden p-5 sm:max-w-md sm:p-6">
                    <form onSubmit={handleCreateWebsite} className="space-y-4">
                        <DialogHeader className="pr-6 text-left">
                            <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                                <Globe className="h-5 w-5 text-indigo-500" />
                                <span>Register New Website</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
                                Enter your website details to generate an
                                embeddable JavaScript tracker script.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-3.5 py-1">
                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="web-name"
                                    className="text-xs font-semibold"
                                >
                                    Website Friendly Name
                                </Label>
                                <Input
                                    id="web-name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    placeholder="e.g. Al Suhail Dubai or UAE Vartha"
                                    required
                                    className="text-xs sm:text-sm"
                                />
                                {errors.name && (
                                    <p className="text-[11px] text-destructive">
                                        {errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="web-domain"
                                    className="text-xs font-semibold"
                                >
                                    Domain Name
                                </Label>
                                <Input
                                    id="web-domain"
                                    type="text"
                                    value={data.domain}
                                    onChange={(e) =>
                                        setData('domain', e.target.value)
                                    }
                                    placeholder="e.g. al-suhail.ae or uaevartha.com"
                                    required
                                    className="text-xs sm:text-sm"
                                />
                                <span className="block text-[11px] text-muted-foreground">
                                    Protocols (https://) and www are stripped
                                    automatically.
                                </span>
                                {errors.domain && (
                                    <p className="text-[11px] text-destructive">
                                        {errors.domain}
                                    </p>
                                )}
                            </div>
                        </div>

                        <DialogFooter className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreateOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="bg-indigo-600 text-white hover:bg-indigo-700"
                            >
                                {processing
                                    ? 'Registering...'
                                    : 'Create & Get Tracker'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Tracker Script Snippet Modal */}
            <TrackerScriptModal
                website={selectedSnippetWebsite}
                isOpen={Boolean(selectedSnippetWebsite)}
                onClose={() => setSelectedSnippetWebsite(null)}
                appUrl={app_url}
            />

            {/* Delete Confirmation Modal */}
            <Dialog
                open={Boolean(deleteWebsite)}
                onOpenChange={(open) => !open && setDeleteWebsite(null)}
            >
                <DialogContent className="w-full max-w-[calc(100vw-2rem)] p-5 sm:max-w-md sm:p-6">
                    <DialogHeader className="pr-6 text-left">
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <Trash2 className="h-5 w-5" />
                            <span>Delete Tracked Website</span>
                        </DialogTitle>
                        <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
                            Are you sure you want to delete{' '}
                            <strong>{deleteWebsite?.name}</strong> (
                            {deleteWebsite?.domain})? All historical pageviews,
                            telemetry events, and analytics will be permanently
                            removed.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeleteWebsite(null)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDeleteConfirm}
                        >
                            Delete Website
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Integration Help & FAQ Guide Modal */}
            <WebsiteHelpModal
                isOpen={isHelpOpen}
                onClose={() => setIsHelpOpen(false)}
                appUrl={app_url}
            />
        </>
    );
}

WebsitesIndexPage.layout = {
    breadcrumbs: [
        {
            title: 'Analytics',
            href: '/websites',
        },
    ],
};


