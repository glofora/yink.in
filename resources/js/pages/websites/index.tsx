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
            <Head title="Web analytics — yink.in" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 md:p-8">
                {/* Header Toolbar */}
                <div className="flex flex-col gap-4 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between sm:pb-5">
                    <div>
                        <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                            Web analytics
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Embed cookie-free telemetry on any domain and
                            inspect live traffic.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setIsHelpOpen(true)}
                            className="h-9 gap-2 border-border text-sm font-medium"
                        >
                            <BookOpen
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            <span>Setup guide</span>
                        </Button>

                        <Button
                            type="button"
                            onClick={() => setIsCreateOpen(true)}
                            className="h-9 gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                        >
                            <Plus className="h-4 w-4" strokeWidth={1.5} />
                            <span>Register website</span>
                        </Button>
                    </div>
                </div>

                {/* 4 Summary Metric Cards */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Tracked domains
                                </span>
                                <Globe className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(totalWebsites)}
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {activeWebsites} active tracking
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Total pageviews
                                </span>
                                <Eye className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(totalPageviews)}
                            </div>
                            <span className="text-xs text-muted-foreground">
                                All-time telemetry events
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Today&apos;s pageviews
                                </span>
                                <Activity
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-2xl font-medium tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
                                {formatNumber(todayPageviews)}
                            </div>
                            <span className="text-xs text-[var(--positive)]">
                                Recorded since midnight
                            </span>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardContent className="p-4 sm:p-5">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span className="text-xs font-medium">
                                    Privacy mode
                                </span>
                                <ShieldCheck
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </div>
                            <div className="mt-2 text-lg font-medium text-foreground">
                                Zero-cookie
                            </div>
                            <span className="text-xs text-muted-foreground">
                                GDPR &amp; PECR compliant
                            </span>
                        </CardContent>
                    </Card>
                </div>

                {/* Filter and Search Bar */}
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                        <Search
                            className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        <Input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search domains"
                            className="h-9 pl-9 text-sm"
                        />
                    </div>
                </div>

                {/* Websites List */}
                <div className="space-y-3">
                    {filteredWebsites.length === 0 ? (
                        <Card className="border-dashed border-border p-8 text-center shadow-none sm:p-12">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
                                <Globe className="h-5 w-5" strokeWidth={1.5} />
                            </div>
                            <h3 className="mt-4 text-base font-medium text-foreground">
                                {websites.length === 0
                                    ? 'No tracked websites registered yet'
                                    : 'No websites match your search'}
                            </h3>
                            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                                Register your website to get the ~1.5 KB
                                telemetry snippet and view live traffic.
                            </p>
                            {websites.length === 0 && (
                                <Button
                                    type="button"
                                    onClick={() => setIsCreateOpen(true)}
                                    className="mt-4 gap-1.5 rounded-lg bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
                                >
                                    <Plus
                                        className="h-4 w-4"
                                        strokeWidth={1.5}
                                    />
                                    <span>Register website</span>
                                </Button>
                            )}
                        </Card>
                    ) : (
                        filteredWebsites.map((website) => (
                            <Card
                                key={website.id}
                                className="border-border shadow-none transition-colors duration-150 hover:bg-muted/20"
                            >
                                <CardContent className="p-4 sm:p-5">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        {/* Website Identity */}
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Globe
                                                    className="h-4 w-4 shrink-0 text-muted-foreground"
                                                    strokeWidth={1.5}
                                                />
                                                <Link
                                                    href={`/websites/${website.id}/analytics`}
                                                    className="truncate text-sm font-medium text-foreground transition-colors duration-150 hover:text-[var(--brand-ink)] sm:text-base"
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
                                                            ? 'bg-emerald-500/10 text-xs text-emerald-600 dark:text-emerald-400'
                                                            : 'bg-amber-500/10 text-xs text-amber-600'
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
                                                    className="inline-flex items-center gap-1 font-mono font-medium text-foreground/80 transition-colors hover:text-[var(--brand-ink)]"
                                                >
                                                    <span>
                                                        {website.domain}
                                                    </span>
                                                    <ExternalLink
                                                        className="h-3 w-3"
                                                        strokeWidth={1.5}
                                                    />
                                                </a>
                                                <span>·</span>
                                                <span className="flex items-center gap-1">
                                                    <Clock
                                                        className="h-3.5 w-3.5"
                                                        strokeWidth={1.5}
                                                    />
                                                    Last hit:{' '}
                                                    <span className="font-medium text-foreground">
                                                        {
                                                            website.last_activity_at
                                                        }
                                                    </span>
                                                </span>
                                                {website.last_pathname && (
                                                    <span className="hidden font-mono text-xs text-muted-foreground md:inline">
                                                        ({website.last_pathname}
                                                        )
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Metrics & Action Buttons */}
                                        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                                            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-xs">
                                                <div className="flex items-center gap-1.5 tabular-nums">
                                                    <Eye
                                                        className="h-3.5 w-3.5 text-muted-foreground"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span className="font-mono font-medium text-foreground">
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
                                                <div className="flex items-center gap-1.5 tabular-nums">
                                                    <Users
                                                        className="h-3.5 w-3.5 text-muted-foreground"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span className="font-mono font-medium text-foreground">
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
                                                    <Code
                                                        className="h-3.5 w-3.5 text-muted-foreground"
                                                        strokeWidth={1.5}
                                                    />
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
                                                        className="h-8 gap-1.5 rounded-md bg-[var(--brand)] text-xs font-medium text-white hover:bg-[var(--brand-hover)]"
                                                    >
                                                        <BarChart3
                                                            className="h-3.5 w-3.5"
                                                            strokeWidth={1.5}
                                                        />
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
                                                        className={`h-4 w-4 ${website.is_active ? 'text-[var(--positive)]' : 'text-muted-foreground'}`}
                                                        strokeWidth={1.5}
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
                <DialogContent className="max-h-[90vh] w-full max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto p-5 sm:max-w-md sm:p-6">
                    <form
                        onSubmit={handleCreateWebsite}
                        className="space-y-4 px-0.5"
                    >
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
                                className="bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]"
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
