import React, { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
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
    KeyRound,
    Plus,
    Copy,
    Check,
    Trash2,
    Pause,
    Play,
    AlertCircle,
    Calendar,
    Shield,
    Code2,
    Terminal,
    CheckCircle2,
    Activity,
    Layers,
    Cpu,
    ArrowUpRight,
    Clock,
    FileText,
    Sliders,
    XCircle,
    User,
    CheckSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ApiKeyItem, ApiKeyLimitRequestItem } from '@/types';
import { formatDate } from '@/lib/format';

interface ApiKeysPageProps {
    api_keys: ApiKeyItem[];
    new_key?: {
        id: number;
        name: string;
        secret: string;
    } | null;
    is_admin: boolean;
    limit_requests: ApiKeyLimitRequestItem[];
    max_defaults: {
        normal_max_daily: number;
        normal_max_monthly: number;
    };
}

export default function ApiKeys({
    api_keys = [],
    new_key = null,
    is_admin = false,
    limit_requests = [],
    max_defaults = { normal_max_daily: 100, normal_max_monthly: 3000 },
}: ApiKeysPageProps) {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [activeSnippetTab, setActiveSnippetTab] = useState<
        'curl' | 'node' | 'python' | 'php'
    >('curl');

    // Limit Extension Request state (user)
    const [extensionKey, setExtensionKey] = useState<ApiKeyItem | null>(null);

    // Admin direct edit state
    const [adminEditKey, setAdminEditKey] = useState<ApiKeyItem | null>(null);

    // 1. Create API Key Form
    const {
        data: createData,
        setData: setCreateData,
        post: postCreate,
        processing: createProcessing,
        errors: createErrors,
        reset: resetCreate,
    } = useForm({
        name: '',
        daily_limit: is_admin ? '' : '50',
        monthly_limit: is_admin ? '' : '1500',
        yearly_limit: '',
        expires_at: '',
    });

    // 2. Request Extension Form (User)
    const {
        data: requestData,
        setData: setRequestData,
        post: postRequest,
        processing: requestProcessing,
        errors: requestErrors,
        reset: resetRequest,
    } = useForm({
        requested_daily_limit: '500',
        requested_monthly_limit: '15000',
        reason: '',
    });

    // 3. Admin Direct Limits Form
    const {
        data: directLimitsData,
        setData: setDirectLimitsData,
        patch: patchDirectLimits,
        processing: directLimitsProcessing,
        errors: directLimitsErrors,
        reset: resetDirectLimits,
    } = useForm({
        daily_limit: '',
        monthly_limit: '',
        yearly_limit: '',
    });

    const handleCreateKey = (e: React.FormEvent) => {
        e.preventDefault();
        postCreate('/api-keys', {
            onSuccess: () => {
                setIsCreateOpen(false);
                resetCreate();
                toast.success('API key created');
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    const handleOpenExtensionModal = (key: ApiKeyItem) => {
        setExtensionKey(key);
        setRequestData({
            requested_daily_limit: String((key.daily_limit || 50) * 5),
            requested_monthly_limit: String((key.monthly_limit || 1500) * 5),
            reason: '',
        });
    };

    const handleSubmitExtensionRequest = (e: React.FormEvent) => {
        e.preventDefault();
        if (!extensionKey) return;

        postRequest(`/api-keys/${extensionKey.id}/request-extension`, {
            onSuccess: () => {
                setExtensionKey(null);
                resetRequest();
                toast.success(
                    'Limit extension request submitted for admin review',
                );
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    const handleOpenAdminDirectEdit = (key: ApiKeyItem) => {
        setAdminEditKey(key);
        setDirectLimitsData({
            daily_limit: key.daily_limit ? String(key.daily_limit) : '',
            monthly_limit: key.monthly_limit ? String(key.monthly_limit) : '',
            yearly_limit: key.yearly_limit ? String(key.yearly_limit) : '',
        });
    };

    const handleSubmitAdminDirectEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!adminEditKey) return;

        patchDirectLimits(`/api-keys/${adminEditKey.id}/limits`, {
            onSuccess: () => {
                setAdminEditKey(null);
                resetDirectLimits();
                toast.success('API key limits updated');
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    const handleCopy = (text: string, identifier: string) => {
        navigator.clipboard.writeText(text);
        setCopiedKey(identifier);
        toast.success('Copied to clipboard!');
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const handleToggle = (key: ApiKeyItem) => {
        router.patch(
            `/api-keys/${key.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(
                        key.is_active ? 'API key paused' : 'API key activated',
                    );
                },
            },
        );
    };

    const handleDelete = (key: ApiKeyItem) => {
        if (
            !confirm(
                `Are you sure you want to revoke API key "${key.name}"? External apps using this key will immediately lose access.`,
            )
        ) {
            return;
        }

        router.delete(`/api-keys/${key.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('API key revoked.');
            },
        });
    };

    const activeKeysCount = api_keys.filter(
        (k) => k.is_active && !k.is_expired,
    ).length;
    const totalDailyUsed = api_keys.reduce(
        (acc, k) => acc + (k.usage?.daily_used || 0),
        0,
    );
    const totalMonthlyUsed = api_keys.reduce(
        (acc, k) => acc + (k.usage?.monthly_used || 0),
        0,
    );
    const pendingRequestsCount = limit_requests.filter(
        (r) => r.status === 'pending',
    ).length;

    const sampleKey = new_key ? new_key.secret : 'yink_live_your_api_key_here';
    const baseUrl =
        typeof window !== 'undefined'
            ? window.location.origin
            : 'https://yink.in';

    const snippets = {
        curl: `curl -X POST "${baseUrl}/api/v1/links" \\
  -H "Authorization: Bearer ${sampleKey}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{
    "url": "https://external-app.com/blog/sample-post",
    "custom_slug": "my-promo-link",
    "title": "Campaign Launch"
  }'`,

        node: `// Node.js (Fetch API)
const response = await fetch("${baseUrl}/api/v1/links", {
  method: "POST",
  headers: {
    "Authorization": "Bearer ${sampleKey}",
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
  body: JSON.stringify({
    url: "https://external-app.com/blog/sample-post",
    custom_slug: "my-promo-link",
    title: "Campaign Launch",
  }),
});

const data = await response.json();
console.log("Shortened URL:", data.data.short_url);`,

        python: `# Python (Requests)
import requests

response = requests.post(
    "${baseUrl}/api/v1/links",
    headers={
        "Authorization": "Bearer ${sampleKey}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    },
    json={
        "url": "https://external-app.com/blog/sample-post",
        "custom_slug": "my-promo-link",
        "title": "Campaign Launch",
    },
)

data = response.json()
print("Shortened URL:", data["data"]["short_url"])`,

        php: `// PHP (cURL / Guzzle)
$response = Http::withToken('${sampleKey}')
    ->post('${baseUrl}/api/v1/links', [
        'url' => 'https://external-app.com/blog/sample-post',
        'custom_slug' => 'my-promo-link',
        'title' => 'Campaign Launch',
    ]);

$shortUrl = $response->json('data.short_url');`,
    };

    return (
        <>
            <Head title="Developer Access" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pt-6 md:p-8">
                {/* Header with Title and Action Button */}
                <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl font-medium tracking-tight sm:text-3xl">
                                Developer access &amp; API keys
                            </h1>
                            {is_admin && (
                                <Badge className="border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-400">
                                    <Shield
                                        className="mr-1 inline h-3 w-3"
                                        strokeWidth={1.5}
                                    />
                                    Admin
                                </Badge>
                            )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                            Generate and manage programmatic API keys. Standard
                            accounts start with{' '}
                            <strong className="font-medium text-foreground">
                                {max_defaults.normal_max_daily} links/day
                            </strong>{' '}
                            and{' '}
                            <strong className="font-medium text-foreground">
                                {max_defaults.normal_max_monthly.toLocaleString()}{' '}
                                links/month
                            </strong>
                            .
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="h-9 shrink-0 gap-2 self-start rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)] sm:self-auto"
                    >
                        <Plus className="h-4 w-4" strokeWidth={1.5} />
                        Create API key
                    </Button>
                </div>

                {/* Newly Generated Secret One-Time Banner */}
                {new_key && (
                    <div className="animate-in space-y-3 rounded-xl border-2 border-emerald-500/40 bg-emerald-500/10 p-4 duration-300 fade-in sm:p-5">
                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-5 w-5" />
                            <span>
                                API Key Created Successfully:{' '}
                                <strong>{new_key.name}</strong>
                            </span>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Copy this secret key right now. For security
                            purposes, you will not be able to view it again
                            after leaving this page.
                        </p>

                        <div className="flex max-w-2xl items-center gap-2 rounded-lg border bg-background/90 p-2.5 font-mono text-xs">
                            <span className="flex-1 truncate font-semibold text-foreground select-all">
                                {new_key.secret}
                            </span>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                    handleCopy(new_key.secret, 'new_secret')
                                }
                                className="h-8 shrink-0 gap-1.5"
                            >
                                {copiedKey === 'new_secret' ? (
                                    <>
                                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                                        <span>Copied</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Copy Secret</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Metric Overview Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Active keys
                            </CardTitle>
                            <KeyRound
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {activeKeysCount}{' '}
                                <span className="text-xs font-normal text-muted-foreground">
                                    / {api_keys.length} total
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Authorized for API access
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Today&apos;s activity
                            </CardTitle>
                            <Clock
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {totalDailyUsed}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Links created today
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                Monthly volume
                            </CardTitle>
                            <Activity
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-medium tabular-nums">
                                {totalMonthlyUsed}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Links generated this month
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="border-border shadow-none">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">
                                API status
                            </CardTitle>
                            <Cpu
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2 text-2xl font-medium text-[var(--positive)]">
                                <span className="h-2 w-2 rounded-full bg-[var(--positive)]" />
                                Operational
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                REST API v1 active
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* API Keys List */}
                <Card className="shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <KeyRound className="h-4 w-4 text-indigo-500" />
                                Your API Keys ({api_keys.length})
                            </CardTitle>
                            <CardDescription className="mt-0.5 text-xs">
                                Each key enforces its daily, monthly, and yearly
                                link creation limits.
                            </CardDescription>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        {api_keys.length === 0 ? (
                            <div className="flex flex-col items-center justify-center space-y-3 rounded-xl border border-dashed bg-muted/20 p-8 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-600">
                                    <KeyRound className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-sm font-semibold">
                                        No API keys created yet
                                    </h3>
                                    <p className="max-w-sm text-xs text-muted-foreground">
                                        Generate an API key to start shortening
                                        links programmatically from your
                                        applications, tools, and scripts.
                                    </p>
                                </div>
                                <Button
                                    onClick={() => setIsCreateOpen(true)}
                                    size="sm"
                                    className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700"
                                >
                                    <Plus className="h-4 w-4" />
                                    Generate Your First API Key
                                </Button>
                            </div>
                        ) : (
                            <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card">
                                {api_keys.map((key) => (
                                    <div
                                        key={key.id}
                                        className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-muted/30 sm:p-5 lg:flex-row lg:items-center"
                                    >
                                        {/* Key Info */}
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate text-sm font-semibold">
                                                    {key.name}
                                                </h3>

                                                {key.is_expired ? (
                                                    <Badge
                                                        variant="destructive"
                                                        className="px-1.5 py-0 text-[10px]"
                                                    >
                                                        Expired
                                                    </Badge>
                                                ) : key.is_active ? (
                                                    <Badge className="border-emerald-500/30 bg-emerald-500/15 px-2 py-0 text-[10px] text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400">
                                                        Active
                                                    </Badge>
                                                ) : (
                                                    <Badge
                                                        variant="secondary"
                                                        className="px-2 py-0 text-[10px]"
                                                    >
                                                        Paused
                                                    </Badge>
                                                )}

                                                {key.has_pending_request && (
                                                    <Badge className="border-amber-500/30 bg-amber-500/15 px-2 py-0 text-[10px] text-amber-700 dark:text-amber-400">
                                                        Extension Pending
                                                    </Badge>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1.5 rounded border bg-muted/60 px-2 py-0.5 font-mono text-[11px]">
                                                    <span>
                                                        {key.key_preview}
                                                    </span>
                                                    <button
                                                        onClick={() =>
                                                            handleCopy(
                                                                key.key_preview,
                                                                `preview-${key.id}`,
                                                            )
                                                        }
                                                        className="ml-1 text-muted-foreground transition-colors hover:text-foreground"
                                                        title="Copy preview"
                                                    >
                                                        {copiedKey ===
                                                        `preview-${key.id}` ? (
                                                            <Check className="h-3 w-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3 w-3" />
                                                        )}
                                                    </button>
                                                </div>

                                                <span className="whitespace-nowrap">
                                                    Created:{' '}
                                                    <strong>
                                                        {formatDate(
                                                            key.created_at,
                                                        )}
                                                    </strong>
                                                </span>

                                                <span className="whitespace-nowrap">
                                                    Last used:{' '}
                                                    <strong>
                                                        {key.last_used_at}
                                                    </strong>
                                                </span>

                                                {key.expires_at && (
                                                    <span className="whitespace-nowrap text-amber-600 dark:text-amber-400">
                                                        Expires:{' '}
                                                        <strong>
                                                            {formatDate(
                                                                key.expires_at,
                                                            )}
                                                        </strong>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quota Progress Indicators (Daily & Monthly & Yearly) */}
                                            <div className="grid max-w-3xl grid-cols-1 gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                                                {/* Daily Meter */}
                                                <div className="space-y-1 rounded-lg border bg-muted/30 p-2.5 text-[11px]">
                                                    <div className="flex items-center justify-between text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Daily Quota
                                                        </span>
                                                        <span>
                                                            {key.daily_limit ? (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.daily_used
                                                                        }
                                                                    </strong>{' '}
                                                                    /{' '}
                                                                    {
                                                                        key.daily_limit
                                                                    }
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.daily_used
                                                                        }
                                                                    </strong>{' '}
                                                                    (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.daily_limit && (
                                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className={`h-full ${
                                                                    (key.usage
                                                                        ?.daily_percentage ||
                                                                        0) >= 90
                                                                        ? 'bg-[var(--negative)]'
                                                                        : (key
                                                                                .usage
                                                                                ?.daily_percentage ||
                                                                                0) >=
                                                                            70
                                                                          ? 'bg-amber-500'
                                                                          : 'bg-[var(--brand)]'
                                                                }`}
                                                                style={{
                                                                    width: `${key.usage?.daily_percentage || 0}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Monthly Meter */}
                                                <div className="space-y-1 rounded-lg border bg-muted/30 p-2.5 text-[11px]">
                                                    <div className="flex items-center justify-between text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Monthly Quota
                                                        </span>
                                                        <span>
                                                            {key.monthly_limit ? (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.monthly_used
                                                                        }
                                                                    </strong>{' '}
                                                                    /{' '}
                                                                    {
                                                                        key.monthly_limit
                                                                    }
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.monthly_used
                                                                        }
                                                                    </strong>{' '}
                                                                    (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.monthly_limit && (
                                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className={`h-full ${
                                                                    (key.usage
                                                                        ?.monthly_percentage ||
                                                                        0) >= 90
                                                                        ? 'bg-[var(--negative)]'
                                                                        : (key
                                                                                .usage
                                                                                ?.monthly_percentage ||
                                                                                0) >=
                                                                            70
                                                                          ? 'bg-amber-500'
                                                                          : 'bg-[var(--brand)]'
                                                                }`}
                                                                style={{
                                                                    width: `${key.usage?.monthly_percentage || 0}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Yearly Meter */}
                                                <div className="space-y-1 rounded-lg border bg-muted/30 p-2.5 text-[11px]">
                                                    <div className="flex items-center justify-between text-muted-foreground">
                                                        <span className="font-medium text-foreground">
                                                            Yearly Quota
                                                        </span>
                                                        <span>
                                                            {key.yearly_limit ? (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.yearly_used
                                                                        }
                                                                    </strong>{' '}
                                                                    /{' '}
                                                                    {
                                                                        key.yearly_limit
                                                                    }
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>
                                                                        {
                                                                            key
                                                                                .usage
                                                                                ?.yearly_used
                                                                        }
                                                                    </strong>{' '}
                                                                    (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.yearly_limit && (
                                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className="h-full bg-indigo-600"
                                                                style={{
                                                                    width: `${key.usage?.yearly_percentage || 0}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start pt-2 lg:self-center lg:pt-0">
                                            {/* Request Extension Button (For Normal Users) */}
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                onClick={() =>
                                                    handleOpenExtensionModal(
                                                        key,
                                                    )
                                                }
                                                disabled={
                                                    key.has_pending_request
                                                }
                                                className="h-8 gap-1 text-xs"
                                                title={
                                                    key.has_pending_request
                                                        ? 'A limit extension request is already under review'
                                                        : 'Request higher daily or monthly link creation limits'
                                                }
                                            >
                                                <ArrowUpRight className="h-3.5 w-3.5 text-indigo-600" />
                                                <span>Request Extension</span>
                                            </Button>

                                            {/* Admin Direct Limit Edit */}
                                            {is_admin && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        handleOpenAdminDirectEdit(
                                                            key,
                                                        )
                                                    }
                                                    className="h-8 gap-1 border-amber-500/40 text-xs text-amber-700 dark:text-amber-400"
                                                >
                                                    <Sliders className="h-3.5 w-3.5" />
                                                    <span>Set Limits</span>
                                                </Button>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    handleToggle(key)
                                                }
                                                className="h-8 gap-1.5 text-xs"
                                            >
                                                {key.is_active ? (
                                                    <>
                                                        <Pause className="h-3.5 w-3.5" />
                                                        <span>Pause</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Play className="h-3.5 w-3.5" />
                                                        <span>Activate</span>
                                                    </>
                                                )}
                                            </Button>

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    handleDelete(key)
                                                }
                                                className="h-8 gap-1.5 border-rose-200 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900/50 dark:hover:bg-rose-950/30"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                <span>Revoke</span>
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Normal User's Limit Extension Request History */}
                {!is_admin && limit_requests.length > 0 && (
                    <Card className="shadow-xs">
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                <FileText className="h-4 w-4 text-indigo-500" />
                                Your Limit Extension Requests (
                                {limit_requests.length})
                            </CardTitle>
                            <CardDescription className="mt-0.5 text-xs">
                                Status of your submitted requests to increase
                                API creation quotas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card text-xs">
                                {limit_requests.map((req) => (
                                    <div
                                        key={req.id}
                                        className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-foreground">
                                                    {req.api_key_name}
                                                </span>
                                                <Badge
                                                    className={
                                                        req.status === 'pending'
                                                            ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                                            : req.status ===
                                                                'approved'
                                                              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                                              : 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                                    }
                                                >
                                                    {req.status === 'pending'
                                                        ? 'Pending Admin Review'
                                                        : req.status ===
                                                            'approved'
                                                          ? 'Approved'
                                                          : 'Rejected'}
                                                </Badge>
                                            </div>
                                            <div className="text-muted-foreground">
                                                Requested:{' '}
                                                <strong>
                                                    {req.requested_daily_limit.toLocaleString()}{' '}
                                                    /day
                                                </strong>
                                                ,{' '}
                                                <strong>
                                                    {req.requested_monthly_limit.toLocaleString()}{' '}
                                                    /mo
                                                </strong>{' '}
                                                (Submitted {req.created_at})
                                            </div>
                                            {req.admin_notes && (
                                                <div className="mt-1 rounded border bg-muted/40 p-2 text-foreground/90">
                                                    <strong>
                                                        Admin Feedback:
                                                    </strong>{' '}
                                                    {req.admin_notes}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* External Integration Guide & Code Generator */}
                <Card className="shadow-xs">
                    <CardHeader className="pb-3">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                                    <Code2 className="h-4 w-4 text-indigo-500" />
                                    External Integration Guide
                                </CardTitle>
                                <CardDescription className="mt-0.5 text-xs">
                                    Send any long link from your external
                                    application and receive the shortened{' '}
                                    <strong>yink.in</strong> link.
                                </CardDescription>
                            </div>

                            <div className="flex items-center gap-1 self-start rounded-lg bg-muted p-1 sm:self-auto">
                                {(
                                    ['curl', 'node', 'python', 'php'] as const
                                ).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setActiveSnippetTab(tab)}
                                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors duration-150 ${
                                            activeSnippetTab === tab
                                                ? 'bg-background text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {tab === 'curl'
                                            ? 'cURL'
                                            : tab === 'node'
                                              ? 'Node.js'
                                              : tab === 'python'
                                                ? 'Python'
                                                : 'PHP'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="relative overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950 text-neutral-100">
                            <div className="flex items-center justify-between border-b border-neutral-800 bg-neutral-900/70 px-4 py-2 text-xs text-neutral-400">
                                <div className="flex items-center gap-2">
                                    <Terminal className="h-3.5 w-3.5 text-neutral-400" />
                                    <span>
                                        {activeSnippetTab === 'curl' &&
                                            'cURL Terminal Command'}
                                        {activeSnippetTab === 'node' &&
                                            'JavaScript / Node.js'}
                                        {activeSnippetTab === 'python' &&
                                            'Python 3'}
                                        {activeSnippetTab === 'php' &&
                                            'PHP / Laravel'}
                                    </span>
                                </div>

                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() =>
                                        handleCopy(
                                            snippets[activeSnippetTab],
                                            'code_snippet',
                                        )
                                    }
                                    className="h-7 gap-1.5 text-xs text-neutral-300 hover:bg-neutral-800 hover:text-white"
                                >
                                    {copiedKey === 'code_snippet' ? (
                                        <>
                                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                                            <span>Copied</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3.5 w-3.5" />
                                            <span>Copy Code</span>
                                        </>
                                    )}
                                </Button>
                            </div>

                            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-neutral-200">
                                {snippets[activeSnippetTab]}
                            </pre>
                        </div>

                        {/* Integration Quick Reference Badges */}
                        <div className="grid grid-cols-1 gap-3 pt-1 text-xs sm:grid-cols-3">
                            <div className="rounded-lg border bg-muted/20 p-2.5">
                                <div className="text-[11px] font-medium text-muted-foreground">
                                    Endpoint
                                </div>
                                <div className="mt-0.5 font-mono font-semibold text-foreground">
                                    POST /api/v1/links
                                </div>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-2.5">
                                <div className="text-[11px] font-medium text-muted-foreground">
                                    Authentication Header
                                </div>
                                <div className="mt-0.5 font-mono font-semibold text-foreground">
                                    Authorization: Bearer &lt;KEY&gt;
                                </div>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-2.5">
                                <div className="text-[11px] font-medium text-muted-foreground">
                                    Content-Type
                                </div>
                                <div className="mt-0.5 font-mono font-semibold text-foreground">
                                    application/json
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* MODAL 1: Create API Key Modal Dialog */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <KeyRound className="h-5 w-5 text-indigo-600" />
                            Create New API Key
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            {is_admin
                                ? 'Create an API key with unrestricted administrator limits.'
                                : `Standard accounts start with a default limit of ${max_defaults.normal_max_daily} links/day and ${max_defaults.normal_max_monthly.toLocaleString()} links/month. Higher limits can be requested anytime.`}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateKey} className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="key_name" className="text-xs">
                                Key Name / Identifier *
                            </Label>
                            <Input
                                id="key_name"
                                placeholder="e.g., Production Server, iOS Mobile App, Zapier Bot"
                                value={createData.name}
                                onChange={(e) =>
                                    setCreateData('name', e.target.value)
                                }
                                required
                                className="text-xs"
                            />
                            {createErrors.name && (
                                <p className="text-[11px] text-rose-500">
                                    {createErrors.name}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="daily_limit"
                                        className="text-xs"
                                    >
                                        Daily Limit
                                    </Label>
                                    {!is_admin && (
                                        <span className="text-[10px] text-muted-foreground">
                                            Max 50
                                        </span>
                                    )}
                                </div>
                                <Input
                                    id="daily_limit"
                                    type="number"
                                    min="1"
                                    max={is_admin ? undefined : 50}
                                    placeholder={is_admin ? 'Unlimited' : '50'}
                                    value={createData.daily_limit}
                                    onChange={(e) =>
                                        setCreateData(
                                            'daily_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    {is_admin
                                        ? 'Blank = unlimited'
                                        : 'Default: 50/day'}
                                </span>
                                {createErrors.daily_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {createErrors.daily_limit}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label
                                        htmlFor="monthly_limit"
                                        className="text-xs"
                                    >
                                        Monthly Limit
                                    </Label>
                                    {!is_admin && (
                                        <span className="text-[10px] text-muted-foreground">
                                            Max 1,500
                                        </span>
                                    )}
                                </div>
                                <Input
                                    id="monthly_limit"
                                    type="number"
                                    min="1"
                                    max={is_admin ? undefined : 1500}
                                    placeholder={
                                        is_admin ? 'Unlimited' : '1500'
                                    }
                                    value={createData.monthly_limit}
                                    onChange={(e) =>
                                        setCreateData(
                                            'monthly_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    {is_admin
                                        ? 'Blank = unlimited'
                                        : 'Default: 1,500/mo'}
                                </span>
                                {createErrors.monthly_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {createErrors.monthly_limit}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="expires_at" className="text-xs">
                                Expiration Date (Optional)
                            </Label>
                            <Input
                                id="expires_at"
                                type="date"
                                value={createData.expires_at}
                                onChange={(e) =>
                                    setCreateData('expires_at', e.target.value)
                                }
                                className="text-xs"
                            />
                            <span className="text-[10px] text-muted-foreground">
                                Optional expiration timestamp
                            </span>
                            {createErrors.expires_at && (
                                <p className="text-[11px] text-rose-500">
                                    {createErrors.expires_at}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsCreateOpen(false)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={createProcessing}
                                className="gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                            >
                                <Plus className="h-4 w-4" />
                                {createProcessing
                                    ? 'Generating...'
                                    : 'Generate API Key'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 2: User Request Limit Extension Modal */}
            <Dialog
                open={Boolean(extensionKey)}
                onOpenChange={(open) => !open && setExtensionKey(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ArrowUpRight className="h-5 w-5 text-indigo-600" />
                            Request Limit Extension
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Submit a request to increase the daily and monthly
                            quota limits for API key{' '}
                            <strong>{extensionKey?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSubmitExtensionRequest}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs">
                            <div className="text-muted-foreground">
                                Current limits for this key:
                            </div>
                            <div className="font-semibold text-foreground">
                                Daily: {extensionKey?.daily_limit ?? 50}{' '}
                                links/day &bull; Monthly:{' '}
                                {extensionKey?.monthly_limit
                                    ? extensionKey.monthly_limit.toLocaleString()
                                    : '1,500'}{' '}
                                links/month
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="req_daily" className="text-xs">
                                    Requested Daily Limit *
                                </Label>
                                <Input
                                    id="req_daily"
                                    type="number"
                                    min="1"
                                    required
                                    value={requestData.requested_daily_limit}
                                    onChange={(e) =>
                                        setRequestData(
                                            'requested_daily_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                {requestErrors.requested_daily_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {requestErrors.requested_daily_limit}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="req_monthly"
                                    className="text-xs"
                                >
                                    Requested Monthly Limit *
                                </Label>
                                <Input
                                    id="req_monthly"
                                    type="number"
                                    min="1"
                                    required
                                    value={requestData.requested_monthly_limit}
                                    onChange={(e) =>
                                        setRequestData(
                                            'requested_monthly_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                {requestErrors.requested_monthly_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {requestErrors.requested_monthly_limit}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="req_reason" className="text-xs">
                                Business Justification / Reason *
                            </Label>
                            <textarea
                                id="req_reason"
                                rows={3}
                                required
                                placeholder="Explain why you require higher link generation rates (e.g., launching high-volume marketing campaign, integrating mobile app push notifications)..."
                                value={requestData.reason}
                                onChange={(e) =>
                                    setRequestData('reason', e.target.value)
                                }
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            />
                            {requestErrors.reason && (
                                <p className="text-[11px] text-rose-500">
                                    {requestErrors.reason}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setExtensionKey(null)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={requestProcessing}
                                className="gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                            >
                                <ArrowUpRight className="h-4 w-4" />
                                {requestProcessing
                                    ? 'Submitting...'
                                    : 'Submit Request'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 4: Admin Direct Limits Adjustment */}
            <Dialog
                open={Boolean(adminEditKey)}
                onOpenChange={(open) => !open && setAdminEditKey(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Sliders className="h-5 w-5 text-amber-600" />
                            Admin: Adjust Key Quotas
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Directly modify rate limits for API key{' '}
                            <strong>{adminEditKey?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSubmitAdminDirectEdit}
                        className="space-y-4 pt-2"
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="adm_daily" className="text-xs">
                                    Daily Limit
                                </Label>
                                <Input
                                    id="adm_daily"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={directLimitsData.daily_limit}
                                    onChange={(e) =>
                                        setDirectLimitsData(
                                            'daily_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    Blank = unlimited
                                </span>
                                {directLimitsErrors.daily_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {directLimitsErrors.daily_limit}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="adm_monthly"
                                    className="text-xs"
                                >
                                    Monthly Limit
                                </Label>
                                <Input
                                    id="adm_monthly"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={directLimitsData.monthly_limit}
                                    onChange={(e) =>
                                        setDirectLimitsData(
                                            'monthly_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    Blank = unlimited
                                </span>
                                {directLimitsErrors.monthly_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {directLimitsErrors.monthly_limit}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adm_yearly" className="text-xs">
                                Yearly Limit
                            </Label>
                            <Input
                                id="adm_yearly"
                                type="number"
                                min="1"
                                placeholder="Unlimited"
                                value={directLimitsData.yearly_limit}
                                onChange={(e) =>
                                    setDirectLimitsData(
                                        'yearly_limit',
                                        e.target.value,
                                    )
                                }
                                className="text-xs"
                            />
                            <span className="text-[10px] text-muted-foreground">
                                Blank = unlimited
                            </span>
                            {directLimitsErrors.yearly_limit && (
                                <p className="text-[11px] text-rose-500">
                                    {directLimitsErrors.yearly_limit}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setAdminEditKey(null)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={directLimitsProcessing}
                                className="gap-1.5 bg-amber-600 text-xs text-white hover:bg-amber-700"
                            >
                                <Sliders className="h-4 w-4" />
                                {directLimitsProcessing
                                    ? 'Saving...'
                                    : 'Save Limits'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

ApiKeys.layout = {
    breadcrumbs: [
        {
            title: 'Platform',
            href: '/dashboard',
        },
        {
            title: 'Developer Access',
            href: '/api-keys',
        },
    ],
};
