import React, { useState, useEffect, useId } from 'react';
import { useForm } from '@inertiajs/react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
    Link as LinkIcon,
    CheckCircle2,
    XCircle,
    Loader2,
    Calendar,
    Eye,
    AlertCircle,
    Tag,
    QrCode,
} from 'lucide-react';
import type { UserLimits, TagItem } from '@/types';
import { TagSelector } from '@/components/tag-selector';

interface ShortenModalProps {
    isOpen: boolean;
    onClose: () => void;
    userLimits?: UserLimits;
    availableTags?: (TagItem | string)[];
    defaultGenerateQr?: boolean;
}

export function ShortenModal({
    isOpen,
    onClose,
    userLimits,
    availableTags = [],
    defaultGenerateQr = false,
}: ShortenModalProps) {
    const slugInputId = useId();
    const urlInputId = useId();
    const titleInputId = useId();
    const expireInputId = useId();

    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm<{
            original_url: string;
            title: string;
            custom_slug: string;
            expires_at: string;
            tags: string[];
            generate_qr: boolean;
        }>({
            original_url: '',
            title: '',
            custom_slug: '',
            expires_at: '',
            tags: [],
            generate_qr: defaultGenerateQr,
        });

    useEffect(() => {
        if (isOpen) {
            setData('generate_qr', defaultGenerateQr);
        }
    }, [isOpen, defaultGenerateQr]);

    // Real-time URL validation state
    const [urlStatus, setUrlStatus] = useState<{
        valid: boolean;
        message?: string;
    }>({
        valid: true,
    });

    // Debounced custom slug checking state
    const [slugStatus, setSlugStatus] = useState<{
        checking: boolean;
        available: boolean | null;
        message: string;
    }>({
        checking: false,
        available: null,
        message: '',
    });

    // Validate URL syntax in real time
    useEffect(() => {
        if (!data.original_url.trim()) {
            setUrlStatus({ valid: true });
            return;
        }

        try {
            const parsed = new URL(data.original_url.trim());
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                setUrlStatus({
                    valid: false,
                    message: 'URL must start with http:// or https://',
                });
                return;
            }
            if (
                ['localhost', '127.0.0.1'].includes(parsed.hostname) ||
                parsed.hostname.startsWith('192.168.')
            ) {
                setUrlStatus({
                    valid: false,
                    message: 'Private / localhost URLs are not allowed',
                });
                return;
            }
            setUrlStatus({ valid: true });
        } catch {
            setUrlStatus({
                valid: false,
                message: 'Please enter a valid URL (e.g. https://example.com)',
            });
        }
    }, [data.original_url]);

    // Debounce slug availability check
    useEffect(() => {
        const slug = data.custom_slug.trim();
        if (!slug) {
            setSlugStatus({ checking: false, available: null, message: '' });
            return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
            setSlugStatus({
                checking: false,
                available: false,
                message: 'Only letters, numbers, hyphens & underscores allowed',
            });
            return;
        }

        setSlugStatus((prev) => ({
            ...prev,
            checking: true,
            message: 'Checking availability...',
        }));

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/links/check-slug?slug=${encodeURIComponent(slug)}`,
                );
                const json = await res.json();
                setSlugStatus({
                    checking: false,
                    available: json.available,
                    message: json.message,
                });
            } catch {
                setSlugStatus({
                    checking: false,
                    available: null,
                    message: '',
                });
            }
        }, 350);

        return () => clearTimeout(timer);
    }, [data.custom_slug]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.original_url.trim()) {
            toast.error('Destination URL is required');
            return;
        }

        if (!urlStatus.valid) {
            toast.error(urlStatus.message || 'Please enter a valid URL');
            return;
        }

        if (slugStatus.available === false) {
            toast.error(slugStatus.message || 'Custom slug is unavailable');
            return;
        }

        post('/links', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(
                    data.generate_qr
                        ? 'Short link and QR code generated'
                        : 'Short link generated',
                );
                reset();
                onClose();
            },
            onError: (errs) => {
                const firstErr = Object.values(errs)[0];
                if (firstErr) {
                    toast.error(firstErr);
                }
            },
        });
    };

    const handleModalClose = () => {
        reset();
        clearErrors();
        onClose();
    };

    // Live preview code
    const previewCode = data.custom_slug.trim() || 's7X9k2';
    const previewShortUrl =
        typeof window !== 'undefined'
            ? `${window.location.origin}/${previewCode}`
            : `https://yink.in/${previewCode}`;

    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => !open && handleModalClose()}
        >
            <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-x-hidden overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-medium">
                        <LinkIcon
                            className="h-4 w-4 text-muted-foreground"
                            strokeWidth={1.5}
                        />
                        Create short link
                    </DialogTitle>
                    <DialogDescription>
                        Generate a fast, trackable short link with custom slug,
                        tags, and expiration date.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="w-full max-w-full min-w-0 space-y-4 px-0.5 py-2"
                >
                    {/* User Quota Indicator */}
                    {userLimits && userLimits.daily_limit !== null && (
                        <div className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                            <span>
                                Daily Quota:{' '}
                                <strong className="font-semibold text-foreground">
                                    {userLimits.daily_used} /{' '}
                                    {userLimits.daily_limit}
                                </strong>
                            </span>
                            <span>
                                Monthly:{' '}
                                <strong className="font-semibold text-foreground">
                                    {userLimits.monthly_used} /{' '}
                                    {userLimits.monthly_limit}
                                </strong>
                            </span>
                        </div>
                    )}

                    {/* Limit Exceeded Alert */}
                    {userLimits && !userLimits.can_create && (
                        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                            <div className="space-y-1">
                                <p className="font-medium">
                                    {userLimits.error}
                                </p>
                                <a
                                    href="/api-keys"
                                    className="inline-block font-semibold text-indigo-600 underline dark:text-indigo-400"
                                >
                                    Submit limit extension request &rarr;
                                </a>
                            </div>
                        </div>
                    )}

                    {/* Destination URL */}
                    <div className="min-w-0 space-y-1.5">
                        <Label
                            htmlFor={urlInputId}
                            className="flex items-center justify-between text-sm font-medium"
                        >
                            <span>
                                Destination URL{' '}
                                <span className="text-destructive">*</span>
                            </span>
                            {data.original_url && urlStatus.valid && (
                                <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle2 className="h-3 w-3" /> Valid
                                    URL
                                </span>
                            )}
                        </Label>
                        <div className="relative min-w-0">
                            <Input
                                id={urlInputId}
                                type="url"
                                placeholder="https://example.com/very/long/landing/page"
                                value={data.original_url}
                                onChange={(e) =>
                                    setData('original_url', e.target.value)
                                }
                                className={`w-full min-w-0 pr-10 font-mono text-sm ${
                                    !urlStatus.valid
                                        ? 'border-destructive focus-visible:ring-destructive'
                                        : ''
                                }`}
                                autoFocus
                                required
                            />
                            <LinkIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        </div>
                        {!urlStatus.valid && urlStatus.message && (
                            <p className="flex items-center gap-1 text-xs text-destructive">
                                <XCircle className="h-3 w-3" />{' '}
                                {urlStatus.message}
                            </p>
                        )}
                        {errors.original_url && (
                            <p className="text-xs text-destructive">
                                {errors.original_url}
                            </p>
                        )}
                    </div>

                    {/* Optional Title */}
                    <div className="space-y-1.5">
                        <Label
                            htmlFor={titleInputId}
                            className="text-sm font-medium"
                        >
                            Link Title{' '}
                            <span className="text-xs text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id={titleInputId}
                            type="text"
                            placeholder="e.g. Q4 Marketing Campaign"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            maxLength={1000}
                        />
                        {errors.title && (
                            <p className="text-xs text-destructive">
                                {errors.title}
                            </p>
                        )}
                    </div>

                    {/* Custom Slug with availability check */}
                    <div className="space-y-1.5">
                        <Label
                            htmlFor={slugInputId}
                            className="flex items-center justify-between text-sm font-medium"
                        >
                            <span>
                                Custom Back-half / Slug{' '}
                                <span className="text-xs text-muted-foreground">
                                    (Optional)
                                </span>
                            </span>
                            {slugStatus.checking && (
                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Loader2 className="h-3 w-3 animate-spin" />{' '}
                                    Checking
                                </span>
                            )}
                            {!slugStatus.checking &&
                                slugStatus.available === true && (
                                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                        <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                                        Available
                                    </span>
                                )}
                            {!slugStatus.checking &&
                                slugStatus.available === false && (
                                    <span className="flex items-center gap-1 text-xs font-medium text-destructive">
                                        <XCircle className="h-3.5 w-3.5" />{' '}
                                        Taken / Reserved
                                    </span>
                                )}
                        </Label>
                        <div className="flex min-w-0 rounded-md shadow-xs">
                            <span className="inline-flex shrink-0 items-center rounded-l-md border border-r-0 border-input bg-muted px-3 font-mono text-xs text-muted-foreground">
                                {typeof window !== 'undefined'
                                    ? `${window.location.host}/`
                                    : 'yink.in/'}
                            </span>
                            <Input
                                id={slugInputId}
                                type="text"
                                placeholder="my-custom-slug"
                                value={data.custom_slug}
                                onChange={(e) =>
                                    setData('custom_slug', e.target.value)
                                }
                                className="min-w-0 flex-1 rounded-l-none font-mono text-sm"
                                maxLength={60}
                            />
                        </div>
                        {slugStatus.message && !slugStatus.checking && (
                            <p
                                className={`text-xs ${slugStatus.available ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}
                            >
                                {slugStatus.message}
                            </p>
                        )}
                        {errors.custom_slug && (
                            <p className="text-xs text-destructive">
                                {errors.custom_slug}
                            </p>
                        )}
                    </div>

                    {/* Tags (WordPress / Bitly style with domain auto-tagging) */}
                    <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5 text-sm font-medium">
                            <Tag className="h-3.5 w-3.5 text-indigo-500" />
                            Tags{' '}
                            <span className="text-xs text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <TagSelector
                            selectedTags={data.tags}
                            onChange={(tags) => setData('tags', tags)}
                            availableTags={availableTags}
                            destinationUrl={data.original_url}
                            placeholder="Select or type tags (e.g. news, campaign)..."
                        />
                    </div>

                    {/* Optional Expiration Date */}
                    <div className="min-w-0 space-y-1.5">
                        <Label
                            htmlFor={expireInputId}
                            className="flex items-center gap-1 text-sm font-medium"
                        >
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            Expiration Date{' '}
                            <span className="text-xs text-muted-foreground">
                                (Optional)
                            </span>
                        </Label>
                        <Input
                            id={expireInputId}
                            type="datetime-local"
                            value={data.expires_at}
                            onChange={(e) =>
                                setData('expires_at', e.target.value)
                            }
                            min={new Date().toISOString().slice(0, 16)}
                            className="w-full min-w-0"
                        />
                        {errors.expires_at && (
                            <p className="text-xs text-destructive">
                                {errors.expires_at}
                            </p>
                        )}
                    </div>

                    {/* Generate a QR Code Checkbox */}
                    <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 p-2.5">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground select-none hover:text-indigo-600 dark:hover:text-indigo-400">
                            <input
                                type="checkbox"
                                checked={data.generate_qr}
                                onChange={(e) =>
                                    setData('generate_qr', e.target.checked)
                                }
                                className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500"
                            />
                            <QrCode className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                            <span>Generate a QR Code for this link</span>
                        </label>
                    </div>

                    {/* Interactive Preview Card */}
                    <div className="flex max-w-full min-w-0 items-center gap-3.5 overflow-hidden rounded-xl border border-border/80 bg-muted/50 p-3.5">
                        <div className="shrink-0 rounded-lg border bg-white p-2 shadow-xs">
                            {data.generate_qr ? (
                                <QrCode className="h-9 w-9 text-indigo-600" />
                            ) : (
                                <LinkIcon className="h-9 w-9 text-indigo-600" />
                            )}
                        </div>
                        <div className="min-w-0 flex-1 overflow-hidden">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                                <Eye
                                    className="h-3.5 w-3.5 shrink-0"
                                    strokeWidth={1.5}
                                />{' '}
                                Live short URL preview
                            </div>
                            <div className="mt-0.5 truncate font-mono text-sm font-semibold text-foreground">
                                {previewShortUrl}
                            </div>
                            <div
                                className="truncate font-mono text-xs text-muted-foreground"
                                title={
                                    data.original_url ||
                                    'Target URL destination will resolve here'
                                }
                            >
                                <span className="text-muted-foreground/70">
                                    ➔
                                </span>{' '}
                                {data.original_url ||
                                    'Target URL destination will resolve here'}
                            </div>
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleModalClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                processing ||
                                !urlStatus.valid ||
                                slugStatus.available === false ||
                                (userLimits ? !userLimits.can_create : false)
                            }
                            className="bg-[var(--brand)] text-white shadow-xs hover:bg-[var(--brand-hover)]"
                        >
                            {processing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />{' '}
                                    {data.generate_qr
                                        ? 'Generating QR...'
                                        : 'Shortening...'}
                                </>
                            ) : data.generate_qr ? (
                                <>
                                    <QrCode className="mr-1.5 h-4 w-4" />
                                    <span>Shorten & Generate QR</span>
                                </>
                            ) : (
                                <>
                                    <LinkIcon className="mr-1.5 h-4 w-4" />
                                    <span>Shorten Link</span>
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
