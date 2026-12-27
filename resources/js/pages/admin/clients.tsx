import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Users,
    Search,
    KeyRound,
    Sliders,
    Link2,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Shield,
    Check,
    Pause,
    Play,
    Building2,
    Activity,
    Layers,
    Filter,
} from 'lucide-react';
import { toast } from 'sonner';

interface ApiKeySummary {
    id: number;
    name: string;
    key_preview: string;
    daily_limit: number | null;
    monthly_limit: number | null;
    yearly_limit: number | null;
    is_active: boolean;
    is_expired: boolean;
    last_used_at: string;
    created_at: string;
}

interface ClientItem {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    api_keys_count: number;
    links_count: number;
    created_at: string;
    api_keys: ApiKeySummary[];
}

interface PaginatedClients {
    data: ClientItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

interface ClientsPageProps {
    clients: PaginatedClients;
    filters: {
        search: string;
        filter: string;
    };
    stats: {
        total_clients: number;
        clients_with_api: number;
        total_api_keys: number;
        active_api_keys: number;
    };
}

export default function AdminClients({
    clients,
    filters,
    stats,
}: ClientsPageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedClient, setSelectedClient] = useState<ClientItem | null>(
        null,
    );
    const [editingKey, setEditingKey] = useState<ApiKeySummary | null>(null);

    // Form for adjusting an API key's quotas
    const {
        data: limitsData,
        setData: setLimitsData,
        patch: patchLimits,
        processing: limitsProcessing,
        errors: limitsErrors,
        reset: resetLimits,
    } = useForm({
        daily_limit: '',
        monthly_limit: '',
        yearly_limit: '',
    });

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/clients',
            { search, filter: filters.filter },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleFilterChange = (newFilter: string) => {
        router.get(
            '/admin/clients',
            { search, filter: newFilter },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleOpenEditLimits = (key: ApiKeySummary) => {
        setEditingKey(key);
        setLimitsData({
            daily_limit: key.daily_limit ? String(key.daily_limit) : '',
            monthly_limit: key.monthly_limit ? String(key.monthly_limit) : '',
            yearly_limit: key.yearly_limit ? String(key.yearly_limit) : '',
        });
    };

    const handleSaveLimits = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingKey) return;

        patchLimits(`/admin/clients/keys/${editingKey.id}/limits`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingKey(null);
                resetLimits();
                toast.success('Key limits successfully updated!');
                // Update local state if client modal open
                if (selectedClient) {
                    setSelectedClient((prev) => {
                        if (!prev) return null;
                        return {
                            ...prev,
                            api_keys: prev.api_keys.map((k) =>
                                k.id === editingKey.id
                                    ? {
                                          ...k,
                                          daily_limit: limitsData.daily_limit
                                              ? Number(limitsData.daily_limit)
                                              : null,
                                          monthly_limit:
                                              limitsData.monthly_limit
                                                  ? Number(
                                                        limitsData.monthly_limit,
                                                    )
                                                  : null,
                                          yearly_limit: limitsData.yearly_limit
                                              ? Number(limitsData.yearly_limit)
                                              : null,
                                      }
                                    : k,
                            ),
                        };
                    });
                }
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    const handleToggleKey = (key: ApiKeySummary) => {
        router.patch(
            `/admin/clients/keys/${key.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        key.is_active ? 'API key paused' : 'API key activated',
                    );
                    if (selectedClient) {
                        setSelectedClient((prev) => {
                            if (!prev) return null;
                            return {
                                ...prev,
                                api_keys: prev.api_keys.map((k) =>
                                    k.id === key.id
                                        ? { ...k, is_active: !k.is_active }
                                        : k,
                                ),
                            };
                        });
                    }
                },
            },
        );
    };

    return (
        <>
            <Head title="Admin - Clients & API Management" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pt-6 md:p-8">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl font-medium tracking-tight">
                                Clients &amp; API management
                            </h1>
                            <Badge className="border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-400">
                                <Shield
                                    className="mr-1 inline h-3 w-3"
                                    strokeWidth={1.5}
                                />
                                Admin
                            </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review registered clients, API keys, and link
                            generation quotas.
                        </p>
                    </div>
                </div>

                {/* Metric Summary Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Total clients
                            </CardTitle>
                            <Building2
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {stats.total_clients.toLocaleString()}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Registered user accounts
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                API-enabled clients
                            </CardTitle>
                            <KeyRound
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {stats.clients_with_api.toLocaleString()}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                With at least 1 API key
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Total API keys
                            </CardTitle>
                            <Layers
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {stats.total_api_keys.toLocaleString()}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                                Active: {stats.active_api_keys}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Limit requests
                            </CardTitle>
                            <Activity
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <Link
                                href="/admin/limit-requests"
                                className="mt-1 flex items-center gap-1.5 text-sm font-medium text-[var(--brand-ink)] hover:underline"
                            >
                                Review requests
                            </Link>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Handle quota upgrade requests
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Search & Filter Toolbar */}
                <div className="flex flex-col items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative w-full sm:w-80"
                    >
                        <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by client name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-9 pl-9 text-xs"
                        />
                    </form>

                    <div className="flex w-full items-center gap-1.5 self-start overflow-x-auto sm:w-auto sm:self-auto">
                        <span className="mr-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <Filter className="h-3 w-3" /> Filter:
                        </span>
                        {[
                            { key: 'all', label: 'All Clients' },
                            { key: 'has_keys', label: 'With API Keys' },
                            { key: 'has_links', label: 'With Links' },
                            { key: 'admins', label: 'Administrators' },
                        ].map((tab) => (
                            <Button
                                key={tab.key}
                                size="sm"
                                variant={
                                    filters.filter === tab.key
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => handleFilterChange(tab.key)}
                                className={`h-8 text-xs ${
                                    filters.filter === tab.key
                                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                        : ''
                                }`}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Clients Table Card */}
                <Card className="shadow-xs">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base font-semibold">
                                    Registered Clients ({clients.total})
                                </CardTitle>
                                <CardDescription className="mt-0.5 text-xs">
                                    Page {clients.current_page} of{' '}
                                    {clients.last_page} &bull; Showing{' '}
                                    {clients.from ?? 0} to {clients.to ?? 0} of{' '}
                                    {clients.total}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        {clients.data.length === 0 ? (
                            <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                                No clients found matching your query or filter.
                            </div>
                        ) : (
                            <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card text-xs">
                                {clients.data.map((client) => (
                                    <div
                                        key={client.id}
                                        className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-muted/30 sm:p-5 lg:flex-row lg:items-center"
                                    >
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-semibold text-foreground">
                                                    {client.name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    ({client.email})
                                                </span>
                                                {client.is_admin && (
                                                    <Badge className="border-amber-500/30 bg-amber-500/15 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-400">
                                                        Admin
                                                    </Badge>
                                                )}
                                                {client.api_keys_count > 0 ? (
                                                    <Badge className="border-indigo-500/30 bg-indigo-500/15 px-2 py-0 text-[10px] text-indigo-700 dark:text-indigo-400">
                                                        {client.api_keys_count}{' '}
                                                        API{' '}
                                                        {client.api_keys_count ===
                                                        1
                                                            ? 'Key'
                                                            : 'Keys'}
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="secondary"
                                                        className="px-2 py-0 text-[10px]"
                                                    >
                                                        No API Keys
                                                    </Badge>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
                                                <span>
                                                    Joined:{' '}
                                                    <strong>
                                                        {client.created_at}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Total Links:{' '}
                                                    <strong>
                                                        {client.links_count.toLocaleString()}
                                                    </strong>
                                                </span>
                                                {client.api_keys.length > 0 && (
                                                    <span>
                                                        Recent Key:{' '}
                                                        <strong>
                                                            {
                                                                client
                                                                    .api_keys[0]
                                                                    .name
                                                            }
                                                        </strong>{' '}
                                                        (
                                                        {
                                                            client.api_keys[0]
                                                                .key_preview
                                                        }
                                                        )
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2 self-start lg:self-center">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    setSelectedClient(client)
                                                }
                                                className="h-8 gap-1.5 border-indigo-200 text-xs text-indigo-700 hover:bg-indigo-50 dark:border-indigo-900/50 dark:text-indigo-400 dark:hover:bg-indigo-950/30"
                                            >
                                                <KeyRound className="h-3.5 w-3.5" />
                                                <span>
                                                    Manage Keys & Quotas (
                                                    {client.api_keys_count})
                                                </span>
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination Controls */}
                        {clients.last_page > 1 && (
                            <div className="flex items-center justify-between border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {clients.current_page} of{' '}
                                    {clients.last_page} ({clients.total} total)
                                </div>
                                <div className="flex items-center gap-2">
                                    {clients.prev_page_url ? (
                                        <Link
                                            href={clients.prev_page_url}
                                            preserveScroll
                                        >
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 gap-1 text-xs"
                                            >
                                                <ChevronLeft className="h-3.5 w-3.5" />{' '}
                                                Prev
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled
                                            className="h-8 gap-1 text-xs"
                                        >
                                            <ChevronLeft className="h-3.5 w-3.5" />{' '}
                                            Prev
                                        </Button>
                                    )}

                                    {clients.next_page_url ? (
                                        <Link
                                            href={clients.next_page_url}
                                            preserveScroll
                                        >
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 gap-1 text-xs"
                                            >
                                                Next{' '}
                                                <ChevronRight className="h-3.5 w-3.5" />
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled
                                            className="h-8 gap-1 text-xs"
                                        >
                                            Next{' '}
                                            <ChevronRight className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* MODAL 1: Client API Keys & Limits Detail Modal */}
            <Dialog
                open={Boolean(selectedClient)}
                onOpenChange={(open) => !open && setSelectedClient(null)}
            >
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <KeyRound className="h-5 w-5 text-indigo-600" />
                            Manage Keys for {selectedClient?.name}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {selectedClient?.email} &bull; Joined{' '}
                            {selectedClient?.created_at} &bull; Total{' '}
                            {selectedClient?.api_keys.length} API keys
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 pt-2">
                        {selectedClient?.api_keys.length === 0 ? (
                            <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                                This client has not generated any API keys yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {selectedClient?.api_keys.map((key) => (
                                    <div
                                        key={key.id}
                                        className="space-y-2 rounded-xl border bg-muted/20 p-3.5 text-xs"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-semibold text-foreground">
                                                    {key.name}
                                                </span>
                                                <span className="rounded border bg-muted px-2 py-0.5 font-mono text-[11px]">
                                                    {key.key_preview}
                                                </span>
                                                {key.is_active ? (
                                                    <Badge className="border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0 text-[10px] text-emerald-700 dark:text-emerald-400">
                                                        Active
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="secondary"
                                                        className="px-1.5 py-0 text-[10px]"
                                                    >
                                                        Paused
                                                    </Badge>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleToggleKey(key)
                                                    }
                                                    className="h-7 gap-1 text-[11px]"
                                                >
                                                    {key.is_active ? (
                                                        <Pause className="h-3 w-3" />
                                                    ) : (
                                                        <Play className="h-3 w-3" />
                                                    )}
                                                    {key.is_active
                                                        ? 'Pause'
                                                        : 'Activate'}
                                                </Button>

                                                <Button
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() =>
                                                        handleOpenEditLimits(
                                                            key,
                                                        )
                                                    }
                                                    className="h-7 gap-1 bg-indigo-50 text-[11px] text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-400"
                                                >
                                                    <Sliders className="h-3 w-3" />
                                                    Set Limits
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 pt-1">
                                            <div className="rounded border bg-background p-2">
                                                <div className="text-[10px] text-muted-foreground">
                                                    Daily Quota
                                                </div>
                                                <div className="mt-0.5 font-semibold text-foreground">
                                                    {key.daily_limit
                                                        ? `${key.daily_limit.toLocaleString()} /day`
                                                        : 'Unlimited'}
                                                </div>
                                            </div>
                                            <div className="rounded border bg-background p-2">
                                                <div className="text-[10px] text-muted-foreground">
                                                    Monthly Quota
                                                </div>
                                                <div className="mt-0.5 font-semibold text-foreground">
                                                    {key.monthly_limit
                                                        ? `${key.monthly_limit.toLocaleString()} /mo`
                                                        : 'Unlimited'}
                                                </div>
                                            </div>
                                            <div className="rounded border bg-background p-2">
                                                <div className="text-[10px] text-muted-foreground">
                                                    Yearly Quota
                                                </div>
                                                <div className="mt-0.5 font-semibold text-foreground">
                                                    {key.yearly_limit
                                                        ? `${key.yearly_limit.toLocaleString()} /yr`
                                                        : 'Unlimited'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedClient(null)}
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODAL 2: Adjust Quota Limits Dialog */}
            <Dialog
                open={Boolean(editingKey)}
                onOpenChange={(open) => !open && setEditingKey(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Sliders className="h-5 w-5 text-indigo-600" />
                            Edit Quotas for {editingKey?.name}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Directly adjust the daily, monthly, and yearly
                            limits for key {editingKey?.key_preview}.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSaveLimits}
                        className="space-y-4 pt-2"
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit_daily" className="text-xs">
                                    Daily Limit
                                </Label>
                                <Input
                                    id="edit_daily"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={limitsData.daily_limit}
                                    onChange={(e) =>
                                        setLimitsData(
                                            'daily_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    Leave empty for unlimited
                                </span>
                                {limitsErrors.daily_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {limitsErrors.daily_limit}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="edit_monthly"
                                    className="text-xs"
                                >
                                    Monthly Limit
                                </Label>
                                <Input
                                    id="edit_monthly"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={limitsData.monthly_limit}
                                    onChange={(e) =>
                                        setLimitsData(
                                            'monthly_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    Leave empty for unlimited
                                </span>
                                {limitsErrors.monthly_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {limitsErrors.monthly_limit}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="edit_yearly" className="text-xs">
                                Yearly Limit
                            </Label>
                            <Input
                                id="edit_yearly"
                                type="number"
                                min="1"
                                placeholder="Unlimited"
                                value={limitsData.yearly_limit}
                                onChange={(e) =>
                                    setLimitsData(
                                        'yearly_limit',
                                        e.target.value,
                                    )
                                }
                                className="text-xs"
                            />
                            <span className="text-[10px] text-muted-foreground">
                                Leave empty for unlimited
                            </span>
                            {limitsErrors.yearly_limit && (
                                <p className="text-[11px] text-rose-500">
                                    {limitsErrors.yearly_limit}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingKey(null)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={limitsProcessing}
                                className="gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                            >
                                <Check className="h-4 w-4" />
                                {limitsProcessing ? 'Saving...' : 'Save Quotas'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminClients.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/admin/clients',
        },
        {
            title: 'Clients',
            href: '/admin/clients',
        },
    ],
};
