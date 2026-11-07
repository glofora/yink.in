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
    Sparkles,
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
    const [activeSnippetTab, setActiveSnippetTab] = useState<'curl' | 'node' | 'python' | 'php'>('curl');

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
        daily_limit: is_admin ? '' : '100',
        monthly_limit: is_admin ? '' : '3000',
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
                toast.success('API key created successfully!');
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
            requested_daily_limit: String((key.daily_limit || 100) * 5),
            requested_monthly_limit: String((key.monthly_limit || 3000) * 5),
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
                toast.success('Limit extension request submitted for admin review!');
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
                toast.success('API key limits updated directly!');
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
        router.patch(`/api-keys/${key.id}/toggle`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(key.is_active ? 'API key paused' : 'API key activated');
            },
        });
    };

    const handleDelete = (key: ApiKeyItem) => {
        if (!confirm(`Are you sure you want to revoke API key "${key.name}"? External apps using this key will immediately lose access.`)) {
            return;
        }

        router.delete(`/api-keys/${key.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('API key revoked.');
            },
        });
    };

    const activeKeysCount = api_keys.filter((k) => k.is_active && !k.is_expired).length;
    const totalDailyUsed = api_keys.reduce((acc, k) => acc + (k.usage?.daily_used || 0), 0);
    const totalMonthlyUsed = api_keys.reduce((acc, k) => acc + (k.usage?.monthly_used || 0), 0);
    const pendingRequestsCount = limit_requests.filter((r) => r.status === 'pending').length;

    const sampleKey = new_key ? new_key.secret : 'yink_live_your_api_key_here';
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://yink.in';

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

            <div className="flex-1 space-y-6 p-4 md:p-8 pt-6 max-w-7xl mx-auto w-full">
                {/* Header with Title and Action Button */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
                                <KeyRound className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                                Developer Access & API Keys
                            </h1>
                            {is_admin && (
                                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-xs px-2 py-0.5">
                                    <Shield className="h-3 w-3 mr-1 inline" />
                                    Administrator
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            Generate and manage programmatic API keys. Standard accounts start with{' '}
                            <strong>{max_defaults.normal_max_daily} links/day</strong> and{' '}
                            <strong>{max_defaults.normal_max_monthly.toLocaleString()} links/month</strong>.
                        </p>
                    </div>

                    <Button
                        onClick={() => setIsCreateOpen(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2 shrink-0 self-start sm:self-auto shadow-sm"
                    >
                        <Plus className="h-4 w-4" />
                        Create API Key
                    </Button>
                </div>

                {/* Newly Generated Secret One-Time Banner */}
                {new_key && (
                    <div className="p-4 sm:p-5 rounded-xl border-2 border-emerald-500/40 bg-emerald-500/10 space-y-3 animate-in fade-in duration-300">
                        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                            <CheckCircle2 className="h-5 w-5" />
                            <span>API Key Created Successfully: <strong>{new_key.name}</strong></span>
                        </div>

                        <p className="text-xs text-muted-foreground">
                            Copy this secret key right now. For security purposes, you will not be able to view it again after leaving this page.
                        </p>

                        <div className="flex items-center gap-2 bg-background/90 p-2.5 rounded-lg border font-mono text-xs max-w-2xl">
                            <span className="flex-1 truncate select-all font-semibold text-foreground">
                                {new_key.secret}
                            </span>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleCopy(new_key.secret, 'new_secret')}
                                className="h-8 gap-1.5 shrink-0"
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
                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Active Keys
                            </CardTitle>
                            <KeyRound className="h-4 w-4 text-indigo-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {activeKeysCount} <span className="text-xs font-normal text-muted-foreground">/ {api_keys.length} total</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Authorized for API access
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Today's Activity
                            </CardTitle>
                            <Clock className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {totalDailyUsed}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Links created today
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                Monthly Volume
                            </CardTitle>
                            <Activity className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {totalMonthlyUsed}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                Links generated this month
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                API Status
                            </CardTitle>
                            <Cpu className="h-4 w-4 text-emerald-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                Operational
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                                REST API v1 endpoint active
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* API Keys List */}
                <Card className="shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between pb-4">
                        <div>
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <KeyRound className="h-4 w-4 text-indigo-500" />
                                Your API Keys ({api_keys.length})
                            </CardTitle>
                            <CardDescription className="text-xs mt-0.5">
                                Each key enforces its daily, monthly, and yearly link creation limits.
                            </CardDescription>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        {api_keys.length === 0 ? (
                            <div className="p-8 text-center rounded-xl border border-dashed flex flex-col items-center justify-center space-y-3 bg-muted/20">
                                <div className="h-12 w-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-600">
                                    <KeyRound className="h-6 w-6" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="font-semibold text-sm">No API keys created yet</h3>
                                    <p className="text-xs text-muted-foreground max-w-sm">
                                        Generate an API key to start shortening links programmatically from your applications, tools, and scripts.
                                    </p>
                                </div>
                                <Button
                                    onClick={() => setIsCreateOpen(true)}
                                    size="sm"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5"
                                >
                                    <Plus className="h-4 w-4" />
                                    Generate Your First API Key
                                </Button>
                            </div>
                        ) : (
                            <div className="divide-y divide-border border rounded-xl overflow-hidden bg-card">
                                {api_keys.map((key) => (
                                    <div
                                        key={key.id}
                                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
                                    >
                                        {/* Key Info */}
                                        <div className="space-y-2 min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold text-sm truncate">{key.name}</h3>

                                                {key.is_expired ? (
                                                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                                        Expired
                                                    </Badge>
                                                ) : key.is_active ? (
                                                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 text-[10px] px-2 py-0 border-emerald-500/30">
                                                        Active
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="secondary" className="text-[10px] px-2 py-0">
                                                        Paused
                                                    </Badge>
                                                )}

                                                {key.has_pending_request && (
                                                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[10px] px-2 py-0">
                                                        Extension Pending
                                                    </Badge>
                                                )}
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                                <div className="flex items-center gap-1.5 font-mono bg-muted/60 px-2 py-0.5 rounded border text-[11px]">
                                                    <span>{key.key_preview}</span>
                                                    <button
                                                        onClick={() => handleCopy(key.key_preview, `preview-${key.id}`)}
                                                        className="text-muted-foreground hover:text-foreground transition-colors ml-1"
                                                        title="Copy preview"
                                                    >
                                                        {copiedKey === `preview-${key.id}` ? (
                                                            <Check className="h-3 w-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3 w-3" />
                                                        )}
                                                    </button>
                                                </div>

                                                <span className="whitespace-nowrap">
                                                    Created: <strong>{formatDate(key.created_at)}</strong>
                                                </span>

                                                <span className="whitespace-nowrap">
                                                    Last used: <strong>{key.last_used_at}</strong>
                                                </span>

                                                {key.expires_at && (
                                                    <span className="whitespace-nowrap text-amber-600 dark:text-amber-400">
                                                        Expires: <strong>{formatDate(key.expires_at)}</strong>
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quota Progress Indicators (Daily & Monthly & Yearly) */}
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 max-w-3xl">
                                                {/* Daily Meter */}
                                                <div className="space-y-1 text-[11px] bg-muted/30 p-2.5 rounded-lg border">
                                                    <div className="flex justify-between items-center text-muted-foreground">
                                                        <span className="font-medium text-foreground">Daily Quota</span>
                                                        <span>
                                                            {key.daily_limit ? (
                                                                <>
                                                                    <strong>{key.usage?.daily_used}</strong> / {key.daily_limit}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>{key.usage?.daily_used}</strong> (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.daily_limit && (
                                                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden mt-1">
                                                            <div
                                                                className={`h-full transition-all ${
                                                                    (key.usage?.daily_percentage || 0) >= 90
                                                                        ? 'bg-rose-500'
                                                                        : (key.usage?.daily_percentage || 0) >= 70
                                                                        ? 'bg-amber-500'
                                                                        : 'bg-indigo-600'
                                                                }`}
                                                                style={{ width: `${key.usage?.daily_percentage || 0}%` }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Monthly Meter */}
                                                <div className="space-y-1 text-[11px] bg-muted/30 p-2.5 rounded-lg border">
                                                    <div className="flex justify-between items-center text-muted-foreground">
                                                        <span className="font-medium text-foreground">Monthly Quota</span>
                                                        <span>
                                                            {key.monthly_limit ? (
                                                                <>
                                                                    <strong>{key.usage?.monthly_used}</strong> / {key.monthly_limit}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>{key.usage?.monthly_used}</strong> (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.monthly_limit && (
                                                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden mt-1">
                                                            <div
                                                                className={`h-full transition-all ${
                                                                    (key.usage?.monthly_percentage || 0) >= 90
                                                                        ? 'bg-rose-500'
                                                                        : (key.usage?.monthly_percentage || 0) >= 70
                                                                        ? 'bg-amber-500'
                                                                        : 'bg-indigo-600'
                                                                }`}
                                                                style={{ width: `${key.usage?.monthly_percentage || 0}%` }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Yearly Meter */}
                                                <div className="space-y-1 text-[11px] bg-muted/30 p-2.5 rounded-lg border">
                                                    <div className="flex justify-between items-center text-muted-foreground">
                                                        <span className="font-medium text-foreground">Yearly Quota</span>
                                                        <span>
                                                            {key.yearly_limit ? (
                                                                <>
                                                                    <strong>{key.usage?.yearly_used}</strong> / {key.yearly_limit}
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <strong>{key.usage?.yearly_used}</strong> (Unlimited)
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    {key.yearly_limit && (
                                                        <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden mt-1">
                                                            <div
                                                                className="h-full bg-indigo-600"
                                                                style={{ width: `${key.usage?.yearly_percentage || 0}%` }}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center shrink-0 pt-2 lg:pt-0">
                                            {/* Request Extension Button (For Normal Users) */}
                                            <Button
                                                size="sm"
                                                variant="secondary"
                                                onClick={() => handleOpenExtensionModal(key)}
                                                disabled={key.has_pending_request}
                                                className="h-8 text-xs gap-1"
                                                title={key.has_pending_request ? 'A limit extension request is already under review' : 'Request higher daily or monthly link creation limits'}
                                            >
                                                <ArrowUpRight className="h-3.5 w-3.5 text-indigo-600" />
                                                <span>Request Extension</span>
                                            </Button>

                                            {/* Admin Direct Limit Edit */}
                                            {is_admin && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleOpenAdminDirectEdit(key)}
                                                    className="h-8 text-xs gap-1 border-amber-500/40 text-amber-700 dark:text-amber-400"
                                                >
                                                    <Sliders className="h-3.5 w-3.5" />
                                                    <span>Set Limits</span>
                                                </Button>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleToggle(key)}
                                                className="h-8 text-xs gap-1.5"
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
                                                onClick={() => handleDelete(key)}
                                                className="h-8 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1.5 border-rose-200 dark:border-rose-900/50"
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
                            <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <FileText className="h-4 w-4 text-indigo-500" />
                                Your Limit Extension Requests ({limit_requests.length})
                            </CardTitle>
                            <CardDescription className="text-xs mt-0.5">
                                Status of your submitted requests to increase API creation quotas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="divide-y divide-border border rounded-xl overflow-hidden bg-card text-xs">
                                {limit_requests.map((req) => (
                                    <div key={req.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-foreground">{req.api_key_name}</span>
                                                <Badge
                                                    className={
                                                        req.status === 'pending'
                                                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
                                                            : req.status === 'approved'
                                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                                                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30'
                                                    }
                                                >
                                                    {req.status === 'pending' ? 'Pending Admin Review' : req.status === 'approved' ? 'Approved' : 'Rejected'}
                                                </Badge>
                                            </div>
                                            <div className="text-muted-foreground">
                                                Requested: <strong>{req.requested_daily_limit.toLocaleString()} /day</strong>, <strong>{req.requested_monthly_limit.toLocaleString()} /mo</strong> (Submitted {req.created_at})
                                            </div>
                                            {req.admin_notes && (
                                                <div className="text-foreground/90 bg-muted/40 p-2 rounded border mt-1">
                                                    <strong>Admin Feedback:</strong> {req.admin_notes}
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
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <CardTitle className="text-base font-semibold flex items-center gap-2">
                                    <Code2 className="h-4 w-4 text-indigo-500" />
                                    External Integration Guide
                                </CardTitle>
                                <CardDescription className="text-xs mt-0.5">
                                    Send any long link from your external application and receive the shortened <strong>yink.in</strong> link.
                                </CardDescription>
                            </div>

                            <div className="flex items-center gap-1 bg-muted p-1 rounded-lg self-start sm:self-auto">
                                {(['curl', 'node', 'python', 'php'] as const).map((tab) => (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setActiveSnippetTab(tab)}
                                        className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                                            activeSnippetTab === tab
                                                ? 'bg-background text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        {tab === 'curl' ? 'cURL' : tab === 'node' ? 'Node.js' : tab === 'python' ? 'Python' : 'PHP'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="relative rounded-xl overflow-hidden border border-neutral-800 bg-neutral-950 text-neutral-100">
                            <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-800 bg-neutral-900/70 text-xs text-neutral-400">
                                <div className="flex items-center gap-2">
                                    <Terminal className="h-3.5 w-3.5 text-neutral-400" />
                                    <span>
                                        {activeSnippetTab === 'curl' && 'cURL Terminal Command'}
                                        {activeSnippetTab === 'node' && 'JavaScript / Node.js'}
                                        {activeSnippetTab === 'python' && 'Python 3'}
                                        {activeSnippetTab === 'php' && 'PHP / Laravel'}
                                    </span>
                                </div>

                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleCopy(snippets[activeSnippetTab], 'code_snippet')}
                                    className="h-7 text-xs text-neutral-300 hover:text-white hover:bg-neutral-800 gap-1.5"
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

                            <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed text-neutral-200">
                                {snippets[activeSnippetTab]}
                            </pre>
                        </div>

                        {/* Integration Quick Reference Badges */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                            <div className="p-2.5 rounded-lg border bg-muted/20">
                                <div className="text-muted-foreground text-[11px] font-medium">Endpoint</div>
                                <div className="font-mono font-semibold text-foreground mt-0.5">POST /api/v1/links</div>
                            </div>
                            <div className="p-2.5 rounded-lg border bg-muted/20">
                                <div className="text-muted-foreground text-[11px] font-medium">Authentication Header</div>
                                <div className="font-mono font-semibold text-foreground mt-0.5">Authorization: Bearer &lt;KEY&gt;</div>
                            </div>
                            <div className="p-2.5 rounded-lg border bg-muted/20">
                                <div className="text-muted-foreground text-[11px] font-medium">Content-Type</div>
                                <div className="font-mono font-semibold text-foreground mt-0.5">application/json</div>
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
                            {is_admin ? (
                                'Create an API key with unrestricted administrator limits.'
                            ) : (
                                `Standard accounts start with a default limit of ${max_defaults.normal_max_daily} links/day and ${max_defaults.normal_max_monthly.toLocaleString()} links/month. Higher limits can be requested anytime.`
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateKey} className="space-y-4 pt-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="key_name" className="text-xs">Key Name / Identifier *</Label>
                            <Input
                                id="key_name"
                                placeholder="e.g., Production Server, iOS Mobile App, Zapier Bot"
                                value={createData.name}
                                onChange={(e) => setCreateData('name', e.target.value)}
                                required
                                className="text-xs"
                            />
                            {createErrors.name && <p className="text-[11px] text-rose-500">{createErrors.name}</p>}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="daily_limit" className="text-xs">Daily Limit</Label>
                                    {!is_admin && (
                                        <span className="text-[10px] text-muted-foreground">Max 100</span>
                                    )}
                                </div>
                                <Input
                                    id="daily_limit"
                                    type="number"
                                    min="1"
                                    max={is_admin ? undefined : 100}
                                    placeholder={is_admin ? 'Unlimited' : '100'}
                                    value={createData.daily_limit}
                                    onChange={(e) => setCreateData('daily_limit', e.target.value)}
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    {is_admin ? 'Blank = unlimited' : 'Default: 100/day'}
                                </span>
                                {createErrors.daily_limit && <p className="text-[11px] text-rose-500">{createErrors.daily_limit}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="monthly_limit" className="text-xs">Monthly Limit</Label>
                                    {!is_admin && (
                                        <span className="text-[10px] text-muted-foreground">Max 3,000</span>
                                    )}
                                </div>
                                <Input
                                    id="monthly_limit"
                                    type="number"
                                    min="1"
                                    max={is_admin ? undefined : 3000}
                                    placeholder={is_admin ? 'Unlimited' : '3000'}
                                    value={createData.monthly_limit}
                                    onChange={(e) => setCreateData('monthly_limit', e.target.value)}
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">
                                    {is_admin ? 'Blank = unlimited' : 'Default: 3,000/mo'}
                                </span>
                                {createErrors.monthly_limit && <p className="text-[11px] text-rose-500">{createErrors.monthly_limit}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="expires_at" className="text-xs">Expiration Date (Optional)</Label>
                            <Input
                                id="expires_at"
                                type="date"
                                value={createData.expires_at}
                                onChange={(e) => setCreateData('expires_at', e.target.value)}
                                className="text-xs"
                            />
                            <span className="text-[10px] text-muted-foreground">Optional expiration timestamp</span>
                            {createErrors.expires_at && <p className="text-[11px] text-rose-500">{createErrors.expires_at}</p>}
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
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
                            >
                                <Plus className="h-4 w-4" />
                                {createProcessing ? 'Generating...' : 'Generate API Key'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 2: User Request Limit Extension Modal */}
            <Dialog open={Boolean(extensionKey)} onOpenChange={(open) => !open && setExtensionKey(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ArrowUpRight className="h-5 w-5 text-indigo-600" />
                            Request Limit Extension
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Submit a request to increase the daily and monthly quota limits for API key{' '}
                            <strong>{extensionKey?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmitExtensionRequest} className="space-y-4 pt-2">
                        <div className="bg-muted/40 p-3 rounded-lg border text-xs space-y-1">
                            <div className="text-muted-foreground">Current limits for this key:</div>
                            <div className="font-semibold text-foreground">
                                Daily: {extensionKey?.daily_limit ?? 100} links/day &bull; Monthly: {extensionKey?.monthly_limit ? extensionKey.monthly_limit.toLocaleString() : '3,000'} links/month
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="req_daily" className="text-xs">Requested Daily Limit *</Label>
                                <Input
                                    id="req_daily"
                                    type="number"
                                    min="1"
                                    required
                                    value={requestData.requested_daily_limit}
                                    onChange={(e) => setRequestData('requested_daily_limit', e.target.value)}
                                    className="text-xs"
                                />
                                {requestErrors.requested_daily_limit && <p className="text-[11px] text-rose-500">{requestErrors.requested_daily_limit}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="req_monthly" className="text-xs">Requested Monthly Limit *</Label>
                                <Input
                                    id="req_monthly"
                                    type="number"
                                    min="1"
                                    required
                                    value={requestData.requested_monthly_limit}
                                    onChange={(e) => setRequestData('requested_monthly_limit', e.target.value)}
                                    className="text-xs"
                                />
                                {requestErrors.requested_monthly_limit && <p className="text-[11px] text-rose-500">{requestErrors.requested_monthly_limit}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="req_reason" className="text-xs">Business Justification / Reason *</Label>
                            <textarea
                                id="req_reason"
                                rows={3}
                                required
                                placeholder="Explain why you require higher link generation rates (e.g., launching high-volume marketing campaign, integrating mobile app push notifications)..."
                                value={requestData.reason}
                                onChange={(e) => setRequestData('reason', e.target.value)}
                                className="w-full text-xs rounded-md border border-input bg-transparent px-3 py-2 shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            />
                            {requestErrors.reason && <p className="text-[11px] text-rose-500">{requestErrors.reason}</p>}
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
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5"
                            >
                                <ArrowUpRight className="h-4 w-4" />
                                {requestProcessing ? 'Submitting...' : 'Submit Request'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>


            {/* MODAL 4: Admin Direct Limits Adjustment */}
            <Dialog open={Boolean(adminEditKey)} onOpenChange={(open) => !open && setAdminEditKey(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Sliders className="h-5 w-5 text-amber-600" />
                            Admin: Adjust Key Quotas
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Directly modify rate limits for API key <strong>{adminEditKey?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmitAdminDirectEdit} className="space-y-4 pt-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="adm_daily" className="text-xs">Daily Limit</Label>
                                <Input
                                    id="adm_daily"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={directLimitsData.daily_limit}
                                    onChange={(e) => setDirectLimitsData('daily_limit', e.target.value)}
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">Blank = unlimited</span>
                                {directLimitsErrors.daily_limit && <p className="text-[11px] text-rose-500">{directLimitsErrors.daily_limit}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="adm_monthly" className="text-xs">Monthly Limit</Label>
                                <Input
                                    id="adm_monthly"
                                    type="number"
                                    min="1"
                                    placeholder="Unlimited"
                                    value={directLimitsData.monthly_limit}
                                    onChange={(e) => setDirectLimitsData('monthly_limit', e.target.value)}
                                    className="text-xs"
                                />
                                <span className="text-[10px] text-muted-foreground">Blank = unlimited</span>
                                {directLimitsErrors.monthly_limit && <p className="text-[11px] text-rose-500">{directLimitsErrors.monthly_limit}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adm_yearly" className="text-xs">Yearly Limit</Label>
                            <Input
                                id="adm_yearly"
                                type="number"
                                min="1"
                                placeholder="Unlimited"
                                value={directLimitsData.yearly_limit}
                                onChange={(e) => setDirectLimitsData('yearly_limit', e.target.value)}
                                className="text-xs"
                            />
                            <span className="text-[10px] text-muted-foreground">Blank = unlimited</span>
                            {directLimitsErrors.yearly_limit && <p className="text-[11px] text-rose-500">{directLimitsErrors.yearly_limit}</p>}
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
                                className="bg-amber-600 hover:bg-amber-700 text-white text-xs gap-1.5"
                            >
                                <Sliders className="h-4 w-4" />
                                {directLimitsProcessing ? 'Saving...' : 'Save Limits'}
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
