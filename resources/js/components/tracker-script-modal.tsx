import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Code,
    Copy,
    Check,
    Globe,
    ExternalLink,
    CheckCircle2,
    ShieldCheck,
    Zap,
} from 'lucide-react';
import { toast } from 'sonner';

export interface TrackedWebsiteItem {
    id: number;
    name: string;
    domain: string;
    tracking_token: string;
    is_active: boolean;
    total_pageviews?: number;
    today_pageviews?: number;
    unique_visitors?: number;
    last_activity_at?: string;
    last_pathname?: string | null;
    created_at?: string;
}

interface TrackerScriptModalProps {
    website: TrackedWebsiteItem | null;
    isOpen: boolean;
    onClose: () => void;
    appUrl?: string;
}

export function TrackerScriptModal({
    website,
    isOpen,
    onClose,
    appUrl,
}: TrackerScriptModalProps) {
    const [copiedSnippet, setCopiedSnippet] = useState(false);
    const [copiedToken, setCopiedToken] = useState(false);

    if (!website) return null;

    const baseUrl =
        appUrl ||
        (typeof window !== 'undefined'
            ? window.location.origin
            : 'https://yink.in');

    const scriptSrc = `${baseUrl.replace(/\/+$/, '')}/js/tracker.js`;
    const snippetHtml = `<script defer src="${scriptSrc}" data-token="${website.tracking_token}"></script>`;

    const handleCopySnippet = () => {
        void navigator.clipboard.writeText(snippetHtml);
        setCopiedSnippet(true);
        toast.success('Tracker script snippet copied to clipboard');
        setTimeout(() => setCopiedSnippet(false), 2000);
    };

    const handleCopyToken = () => {
        void navigator.clipboard.writeText(website.tracking_token);
        setCopiedToken(true);
        toast.success('Tracking token copied to clipboard');
        setTimeout(() => setCopiedToken(false), 2000);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-full max-w-[calc(100vw-2rem)] overflow-hidden p-5 sm:max-w-xl sm:p-6">
                <DialogHeader className="w-full min-w-0 pr-6 text-left">
                    <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                        <Code className="h-5 w-5 shrink-0 text-indigo-500" />
                        <span>Install Tracker on {website.domain}</span>
                    </DialogTitle>
                    <DialogDescription asChild>
                        <div className="mt-1.5 w-full min-w-0 space-y-1 text-left text-xs text-muted-foreground sm:text-sm">
                            <p>
                                Paste this script into the{' '}
                                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                                    &lt;head&gt;
                                </code>{' '}
                                or shared header of your website. Telemetry will
                                begin streaming immediately.
                            </p>
                        </div>
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Domain & Token Pill */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/40 p-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <Globe className="h-4 w-4 shrink-0 text-indigo-500" />
                            <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                                {website.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                ({website.domain})
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Badge
                                variant={
                                    website.is_active ? 'default' : 'secondary'
                                }
                                className={
                                    website.is_active
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                        : 'bg-amber-500/10 text-amber-600'
                                }
                            >
                                {website.is_active ? 'Active' : 'Paused'}
                            </Badge>
                        </div>
                    </div>

                    {/* Script Snippet Box */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                            <span>HTML Embed Code</span>
                            <button
                                type="button"
                                onClick={handleCopySnippet}
                                className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400"
                            >
                                {copiedSnippet ? (
                                    <>
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                                        <span>Copied!</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy className="h-3.5 w-3.5" />
                                        <span>Copy Script</span>
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="relative rounded-lg border border-border bg-neutral-950 p-3.5 font-mono text-xs text-neutral-100 shadow-inner dark:bg-black/80">
                            <pre className="overflow-x-auto break-all whitespace-pre-wrap selection:bg-indigo-500 selection:text-white">
                                {snippetHtml}
                            </pre>
                        </div>
                    </div>

                    {/* Tracking Token Direct Copy */}
                    <div className="rounded-lg border border-border/70 bg-card p-3">
                        <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <span className="block text-[11px] font-medium text-muted-foreground">
                                    Public Tracking Token
                                </span>
                                <code className="block truncate font-mono text-xs font-semibold text-foreground">
                                    {website.tracking_token}
                                </code>
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleCopyToken}
                                className="h-7 shrink-0 gap-1 text-xs"
                            >
                                {copiedToken ? (
                                    <Check className="h-3 w-3 text-emerald-500" />
                                ) : (
                                    <Copy className="h-3 w-3" />
                                )}
                                Copy Token
                            </Button>
                        </div>
                    </div>

                    {/* Integration Benefits & Privacy Guarantees */}
                    <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-border/60 bg-muted/20 p-3 sm:grid-cols-2">
                        <div className="flex items-start gap-2 text-xs">
                            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                            <span className="text-muted-foreground">
                                <strong className="text-foreground">
                                    Cookie-Free & GDPR Compliant:
                                </strong>{' '}
                                No tracking cookies or personal IP storage. No
                                consent banners needed.
                            </span>
                        </div>
                        <div className="flex items-start gap-2 text-xs">
                            <Zap
                                className="h-4 w-4 shrink-0 text-muted-foreground"
                                strokeWidth={1.5}
                            />
                            <span className="text-muted-foreground">
                                <strong className="font-medium text-foreground">
                                    Ultra-lightweight (~1.2 KB):
                                </strong>{' '}
                                Non-blocking asynchronous loading with automatic
                                SPA routing support.
                            </span>
                        </div>
                    </div>
                </div>

                <DialogFooter className="mt-2 flex w-full min-w-0 flex-col items-center gap-2 sm:flex-row sm:justify-between">
                    <a
                        href={`https://${website.domain}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                        Visit https://{website.domain}{' '}
                        <ExternalLink className="h-3 w-3" />
                    </a>
                    <div className="flex w-full gap-2 sm:w-auto">
                        <Button
                            type="button"
                            variant="default"
                            onClick={handleCopySnippet}
                            className="w-full gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700 sm:w-auto"
                        >
                            {copiedSnippet ? (
                                <Check className="h-4 w-4" />
                            ) : (
                                <Copy className="h-4 w-4" />
                            )}
                            Copy Script Snippet
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
