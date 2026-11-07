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
    FileCheck,
    Search,
    Shield,
    Check,
    XCircle,
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    Clock,
    User,
    KeyRound,
    FileText,
    Filter,
    Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ApiKeyLimitRequestItem } from '@/types';

interface PaginatedLimitRequests {
    data: ApiKeyLimitRequestItem[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
}

interface LimitRequestsPageProps {
    limit_requests: PaginatedLimitRequests;
    filters: {
        search: string;
        status: string;
    };
    counts: {
        all: number;
        pending: number;
        approved: number;
        rejected: number;
    };
}

export default function AdminLimitRequests({
    limit_requests,
    filters,
    counts,
}: LimitRequestsPageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [reviewingRequest, setReviewingRequest] = useState<{
        request: ApiKeyLimitRequestItem;
        action: 'approve' | 'reject';
    } | null>(null);
    const [editingRequest, setEditingRequest] =
        useState<ApiKeyLimitRequestItem | null>(null);

    // Decision Form
    const {
        data: decisionData,
        setData: setDecisionData,
        post: postDecision,
        processing: decisionProcessing,
        errors: decisionErrors,
        reset: resetDecision,
    } = useForm({
        approved_daily_limit: '',
        approved_monthly_limit: '',
        admin_notes: '',
    });

    // Edit Request Form
    const {
        data: editData,
        setData: setEditData,
        put: putEdit,
        processing: editProcessing,
        errors: editErrors,
        reset: resetEdit,
    } = useForm({
        requested_daily_limit: '',
        requested_monthly_limit: '',
        status: 'pending' as 'pending' | 'approved' | 'rejected',
        admin_notes: '',
        apply_to_key: true,
    });

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/limit-requests',
            { search, status: filters.status },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleStatusFilterChange = (newStatus: string) => {
        router.get(
            '/admin/limit-requests',
            { search, status: newStatus },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleOpenReview = (
        req: ApiKeyLimitRequestItem,
        action: 'approve' | 'reject',
    ) => {
        setReviewingRequest({ request: req, action });
        setDecisionData({
            approved_daily_limit: String(req.requested_daily_limit),
            approved_monthly_limit: String(req.requested_monthly_limit),
            admin_notes:
                action === 'approve'
                    ? 'Approved based on business justification.'
                    : '',
        });
    };

    const handleOpenEdit = (req: ApiKeyLimitRequestItem) => {
        setEditingRequest(req);
        setEditData({
            requested_daily_limit: String(req.requested_daily_limit),
            requested_monthly_limit: String(req.requested_monthly_limit),
            status: req.status,
            admin_notes: req.admin_notes || '',
            apply_to_key: req.status === 'approved',
        });
    };

    const handleSubmitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingRequest) return;

        putEdit(`/admin/limit-requests/${editingRequest.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingRequest(null);
                resetEdit();
                toast.success(
                    `Limit request #${editingRequest.id} successfully updated!`,
                );
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    const handleSubmitReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!reviewingRequest) return;

        const endpoint =
            reviewingRequest.action === 'approve'
                ? `/admin/limit-requests/${reviewingRequest.request.id}/approve`
                : `/admin/limit-requests/${reviewingRequest.request.id}/reject`;

        postDecision(endpoint, {
            preserveScroll: true,
            onSuccess: () => {
                setReviewingRequest(null);
                resetDecision();
                toast.success(
                    reviewingRequest.action === 'approve'
                        ? 'Limit extension approved and key quotas updated!'
                        : 'Limit extension request rejected.',
                );
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    return (
        <>
            <Head title="Admin - Limit Extension Requests" />

            <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 pt-6 md:p-8">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 border-b pb-2 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
                                <FileCheck className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                                Limit Extension Requests
                            </h1>
                            <Badge className="border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-400">
                                <Shield className="mr-1 inline h-3 w-3" />
                                Administration
                            </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Review, approve, or reject quota increase requests
                            submitted by clients.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link href="/admin/clients">
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-9 gap-1.5 text-xs"
                            >
                                <User className="h-3.5 w-3.5" />
                                View All Clients
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Status Tabs & Search Bar */}
                <div className="flex flex-col items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row">
                    {/* Status Filter Buttons */}
                    <div className="flex w-full items-center gap-1.5 self-start overflow-x-auto sm:w-auto sm:self-auto">
                        {[
                            {
                                key: 'all',
                                label: `All Requests (${counts.all})`,
                            },
                            {
                                key: 'pending',
                                label: `Pending (${counts.pending})`,
                            },
                            {
                                key: 'approved',
                                label: `Approved (${counts.approved})`,
                            },
                            {
                                key: 'rejected',
                                label: `Rejected (${counts.rejected})`,
                            },
                        ].map((tab) => (
                            <Button
                                key={tab.key}
                                size="sm"
                                variant={
                                    filters.status === tab.key
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() =>
                                    handleStatusFilterChange(tab.key)
                                }
                                className={`h-8 shrink-0 text-xs ${
                                    filters.status === tab.key
                                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                        : ''
                                }`}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </div>

                    {/* Search Form */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="relative w-full sm:w-80"
                    >
                        <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by user, email, key, or reason..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-9 pl-9 text-xs"
                        />
                    </form>
                </div>

                {/* Requests Table Card */}
                <Card className="shadow-xs">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base font-semibold">
                                    Requests List ({limit_requests.total})
                                </CardTitle>
                                <CardDescription className="mt-0.5 text-xs">
                                    Page {limit_requests.current_page} of{' '}
                                    {limit_requests.last_page} &bull; Showing{' '}
                                    {limit_requests.from ?? 0} to{' '}
                                    {limit_requests.to ?? 0} of{' '}
                                    {limit_requests.total}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        {limit_requests.data.length === 0 ? (
                            <div className="rounded-xl border border-dashed p-8 text-center text-xs text-muted-foreground">
                                No limit extension requests found matching your
                                filter or query.
                            </div>
                        ) : (
                            <div className="divide-y divide-border overflow-hidden rounded-xl border bg-card text-xs">
                                {limit_requests.data.map((req) => (
                                    <div
                                        key={req.id}
                                        className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-muted/30 sm:p-5 lg:flex-row lg:items-center"
                                    >
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-semibold text-foreground">
                                                    {req.user_name}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    ({req.user_email})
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
                                                        ? 'Pending Review'
                                                        : req.status ===
                                                            'approved'
                                                          ? 'Approved'
                                                          : 'Rejected'}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                                                <span>
                                                    API Key:{' '}
                                                    <strong>
                                                        {req.api_key_name}
                                                    </strong>{' '}
                                                    ({req.api_key_preview})
                                                </span>
                                                <span>
                                                    Submitted:{' '}
                                                    <strong>
                                                        {req.created_at}
                                                    </strong>
                                                </span>
                                                <span>
                                                    Current Limits:{' '}
                                                    {req.current_daily_limit ??
                                                        100}
                                                    /day,{' '}
                                                    {req.current_monthly_limit
                                                        ? req.current_monthly_limit.toLocaleString()
                                                        : '3,000'}
                                                    /mo
                                                </span>
                                            </div>

                                            {/* Highlighted Requested Quotas */}
                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                <div className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 dark:border-indigo-900/60 dark:bg-indigo-950/40">
                                                    <ArrowUpRight className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                                    <span className="text-foreground">
                                                        Requested Daily:{' '}
                                                        <strong className="font-semibold text-indigo-600 dark:text-indigo-400">
                                                            {req.requested_daily_limit.toLocaleString()}{' '}
                                                            /day
                                                        </strong>
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        &bull;
                                                    </span>
                                                    <span className="text-foreground">
                                                        Requested Monthly:{' '}
                                                        <strong className="font-semibold text-indigo-600 dark:text-indigo-400">
                                                            {req.requested_monthly_limit.toLocaleString()}{' '}
                                                            /month
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="rounded-lg border bg-muted/40 p-2.5 text-muted-foreground">
                                                <strong className="text-foreground">
                                                    Client Justification:
                                                </strong>{' '}
                                                {req.reason}
                                            </div>

                                            {req.admin_notes && (
                                                <div className="rounded border bg-muted/20 p-2 text-[11px] text-muted-foreground">
                                                    <strong>
                                                        Admin Feedback:
                                                    </strong>{' '}
                                                    {req.admin_notes}{' '}
                                                    {req.reviewed_by &&
                                                        `(Reviewed by ${req.reviewed_by} ${req.reviewed_at})`}
                                                </div>
                                            )}
                                        </div>

                                        {/* Action Buttons */}
                                        <div className="flex shrink-0 items-center gap-2 self-start lg:self-center">
                                            {req.status === 'pending' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        onClick={() =>
                                                            handleOpenReview(
                                                                req,
                                                                'approve',
                                                            )
                                                        }
                                                        className="h-8 gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
                                                    >
                                                        <Check className="h-3.5 w-3.5" />
                                                        Approve
                                                    </Button>

                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() =>
                                                            handleOpenReview(
                                                                req,
                                                                'reject',
                                                            )
                                                        }
                                                        className="h-8 gap-1.5 border-rose-200 text-xs text-rose-600 hover:bg-rose-50 dark:border-rose-900/40 dark:hover:bg-rose-950/30"
                                                    >
                                                        <XCircle className="h-3.5 w-3.5" />
                                                        Reject
                                                    </Button>
                                                </>
                                            )}

                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() =>
                                                    handleOpenEdit(req)
                                                }
                                                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                                Edit
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Pagination Controls */}
                        {limit_requests.last_page > 1 && (
                            <div className="flex items-center justify-between border-t pt-4">
                                <div className="text-xs text-muted-foreground">
                                    Page {limit_requests.current_page} of{' '}
                                    {limit_requests.last_page} (
                                    {limit_requests.total} total)
                                </div>
                                <div className="flex items-center gap-2">
                                    {limit_requests.prev_page_url ? (
                                        <Link
                                            href={limit_requests.prev_page_url}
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

                                    {limit_requests.next_page_url ? (
                                        <Link
                                            href={limit_requests.next_page_url}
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

            {/* Decision Dialog (Approve / Reject) */}
            <Dialog
                open={Boolean(reviewingRequest)}
                onOpenChange={(open) => !open && setReviewingRequest(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {reviewingRequest?.action === 'approve' ? (
                                <Check className="h-5 w-5 text-emerald-600" />
                            ) : (
                                <XCircle className="h-5 w-5 text-rose-600" />
                            )}
                            {reviewingRequest?.action === 'approve'
                                ? 'Approve Limit Extension'
                                : 'Reject Limit Extension'}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Reviewing request from{' '}
                            <strong>
                                {reviewingRequest?.request.user_name}
                            </strong>{' '}
                            ({reviewingRequest?.request.user_email}).
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSubmitReview}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs">
                            <div>
                                <strong className="text-foreground">
                                    Key:
                                </strong>{' '}
                                {reviewingRequest?.request.api_key_name} (
                                {reviewingRequest?.request.api_key_preview})
                            </div>
                            <div>
                                <strong className="text-foreground">
                                    Client Reason:
                                </strong>{' '}
                                {reviewingRequest?.request.reason}
                            </div>
                            <div className="text-muted-foreground">
                                Requested:{' '}
                                <strong>
                                    {reviewingRequest?.request.requested_daily_limit.toLocaleString()}{' '}
                                    /day
                                </strong>{' '}
                                &bull;{' '}
                                <strong>
                                    {reviewingRequest?.request.requested_monthly_limit.toLocaleString()}{' '}
                                    /month
                                </strong>
                            </div>
                        </div>

                        {reviewingRequest?.action === 'approve' && (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="appr_daily"
                                        className="text-xs"
                                    >
                                        Approved Daily Limit *
                                    </Label>
                                    <Input
                                        id="appr_daily"
                                        type="number"
                                        min="1"
                                        required
                                        value={
                                            decisionData.approved_daily_limit
                                        }
                                        onChange={(e) =>
                                            setDecisionData(
                                                'approved_daily_limit',
                                                e.target.value,
                                            )
                                        }
                                        className="text-xs"
                                    />
                                    {decisionErrors.approved_daily_limit && (
                                        <p className="text-[11px] text-rose-500">
                                            {
                                                decisionErrors.approved_daily_limit
                                            }
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <Label
                                        htmlFor="appr_monthly"
                                        className="text-xs"
                                    >
                                        Approved Monthly Limit *
                                    </Label>
                                    <Input
                                        id="appr_monthly"
                                        type="number"
                                        min="1"
                                        required
                                        value={
                                            decisionData.approved_monthly_limit
                                        }
                                        onChange={(e) =>
                                            setDecisionData(
                                                'approved_monthly_limit',
                                                e.target.value,
                                            )
                                        }
                                        className="text-xs"
                                    />
                                    {decisionErrors.approved_monthly_limit && (
                                        <p className="text-[11px] text-rose-500">
                                            {
                                                decisionErrors.approved_monthly_limit
                                            }
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="admin_notes" className="text-xs">
                                {reviewingRequest?.action === 'approve'
                                    ? 'Admin Note (Optional)'
                                    : 'Rejection Reason *'}
                            </Label>
                            <textarea
                                id="admin_notes"
                                rows={2}
                                required={reviewingRequest?.action === 'reject'}
                                placeholder={
                                    reviewingRequest?.action === 'approve'
                                        ? 'Note for record (optional)...'
                                        : 'Explain why this request is being rejected...'
                                }
                                value={decisionData.admin_notes}
                                onChange={(e) =>
                                    setDecisionData(
                                        'admin_notes',
                                        e.target.value,
                                    )
                                }
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            />
                            {decisionErrors.admin_notes && (
                                <p className="text-[11px] text-rose-500">
                                    {decisionErrors.admin_notes}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setReviewingRequest(null)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={decisionProcessing}
                                className={
                                    reviewingRequest?.action === 'approve'
                                        ? 'gap-1.5 bg-emerald-600 text-xs text-white hover:bg-emerald-700'
                                        : 'gap-1.5 bg-rose-600 text-xs text-white hover:bg-rose-700'
                                }
                            >
                                {reviewingRequest?.action === 'approve' ? (
                                    <>
                                        <Check className="h-4 w-4" />
                                        {decisionProcessing
                                            ? 'Approving...'
                                            : 'Confirm Approval'}
                                    </>
                                ) : (
                                    <>
                                        <XCircle className="h-4 w-4" />
                                        {decisionProcessing
                                            ? 'Rejecting...'
                                            : 'Confirm Rejection'}
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Limit Request Dialog */}
            <Dialog
                open={Boolean(editingRequest)}
                onOpenChange={(open) => !open && setEditingRequest(null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Pencil className="h-5 w-5 text-indigo-600" />
                            Edit Limit Request #{editingRequest?.id}
                        </DialogTitle>
                        <DialogDescription className="text-xs">
                            Modify requested quotas, override approval status,
                            or update admin notes for{' '}
                            <strong>{editingRequest?.user_name}</strong>.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        onSubmit={handleSubmitEdit}
                        className="space-y-4 pt-2"
                    >
                        <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-xs">
                            <div>
                                <strong className="text-foreground">
                                    Client:
                                </strong>{' '}
                                {editingRequest?.user_name} (
                                {editingRequest?.user_email})
                            </div>
                            <div>
                                <strong className="text-foreground">
                                    API Key:
                                </strong>{' '}
                                {editingRequest?.api_key_name} (
                                {editingRequest?.api_key_preview})
                            </div>
                            <div className="text-muted-foreground">
                                Current Limits on Key:{' '}
                                <strong>
                                    {editingRequest?.current_daily_limit ?? 100}{' '}
                                    /day
                                </strong>{' '}
                                &bull;{' '}
                                <strong>
                                    {editingRequest?.current_monthly_limit
                                        ? editingRequest.current_monthly_limit.toLocaleString()
                                        : '3,000'}{' '}
                                    /mo
                                </strong>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="edit_daily" className="text-xs">
                                    Daily Limit *
                                </Label>
                                <Input
                                    id="edit_daily"
                                    type="number"
                                    min="1"
                                    required
                                    value={editData.requested_daily_limit}
                                    onChange={(e) =>
                                        setEditData(
                                            'requested_daily_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                {editErrors.requested_daily_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {editErrors.requested_daily_limit}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label
                                    htmlFor="edit_monthly"
                                    className="text-xs"
                                >
                                    Monthly Limit *
                                </Label>
                                <Input
                                    id="edit_monthly"
                                    type="number"
                                    min="1"
                                    required
                                    value={editData.requested_monthly_limit}
                                    onChange={(e) =>
                                        setEditData(
                                            'requested_monthly_limit',
                                            e.target.value,
                                        )
                                    }
                                    className="text-xs"
                                />
                                {editErrors.requested_monthly_limit && (
                                    <p className="text-[11px] text-rose-500">
                                        {editErrors.requested_monthly_limit}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="edit_status" className="text-xs">
                                Request Status *
                            </Label>
                            <select
                                id="edit_status"
                                value={editData.status}
                                onChange={(e) => {
                                    const newStatus = e.target.value as
                                        | 'pending'
                                        | 'approved'
                                        | 'rejected';
                                    setEditData('status', newStatus);
                                    if (newStatus === 'approved') {
                                        setEditData('apply_to_key', true);
                                    }
                                }}
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                <option
                                    value="pending"
                                    className="bg-popover text-popover-foreground"
                                >
                                    Pending Review
                                </option>
                                <option
                                    value="approved"
                                    className="bg-popover text-popover-foreground"
                                >
                                    Approved
                                </option>
                                <option
                                    value="rejected"
                                    className="bg-popover text-popover-foreground"
                                >
                                    Rejected
                                </option>
                            </select>
                            {editErrors.status && (
                                <p className="text-[11px] text-rose-500">
                                    {editErrors.status}
                                </p>
                            )}
                        </div>

                        {editData.status === 'approved' && (
                            <div className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 text-xs dark:border-indigo-900/40 dark:bg-indigo-950/20">
                                <input
                                    type="checkbox"
                                    id="apply_to_key"
                                    checked={editData.apply_to_key}
                                    onChange={(e) =>
                                        setEditData(
                                            'apply_to_key',
                                            e.target.checked,
                                        )
                                    }
                                    className="h-4 w-4 rounded border-input text-indigo-600 focus:ring-indigo-500"
                                />
                                <label
                                    htmlFor="apply_to_key"
                                    className="cursor-pointer text-foreground select-none"
                                >
                                    Apply these limits directly to the API key
                                    now
                                </label>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="edit_notes" className="text-xs">
                                Admin Notes
                            </Label>
                            <textarea
                                id="edit_notes"
                                rows={2}
                                placeholder="Internal notes or communication to the client..."
                                value={editData.admin_notes}
                                onChange={(e) =>
                                    setEditData('admin_notes', e.target.value)
                                }
                                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
                            />
                            {editErrors.admin_notes && (
                                <p className="text-[11px] text-rose-500">
                                    {editErrors.admin_notes}
                                </p>
                            )}
                        </div>

                        <DialogFooter className="pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingRequest(null)}
                                className="text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={editProcessing}
                                className="gap-1.5 bg-indigo-600 text-xs text-white hover:bg-indigo-700"
                            >
                                <Pencil className="h-4 w-4" />
                                {editProcessing ? 'Saving...' : 'Save Changes'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

AdminLimitRequests.layout = {
    breadcrumbs: [
        {
            title: 'Administration',
            href: '/admin/clients',
        },
        {
            title: 'Limit Requests',
            href: '/admin/limit-requests',
        },
    ],
};
