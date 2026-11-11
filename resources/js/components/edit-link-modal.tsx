import React, { useEffect, useId, useState } from 'react';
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
    Edit3,
    Loader2,
    Calendar,
    Link as LinkIcon,
    CheckCircle2,
    XCircle,
    Tag,
    QrCode,
} from 'lucide-react';
import type { LinkItem, TagItem } from '@/types';
import { TagSelector } from '@/components/tag-selector';

interface EditLinkModalProps {
    link: LinkItem | null;
    isOpen: boolean;
    onClose: () => void;
    availableTags?: (TagItem | string)[];
}

export function EditLinkModal({
    link,
    isOpen,
    onClose,
    availableTags = [],
}: EditLinkModalProps) {
    const urlId = useId();
    const titleId = useId();
    const slugId = useId();
    const expireId = useId();

    const { data, setData, put, processing, errors, reset } = useForm<{
        original_url: string;
        title: string;
        custom_slug: string;
        expires_at: string;
        is_active: boolean;
        has_qr: boolean;
        tags: string[];
    }>({
        original_url: '',
        title: '',
        custom_slug: '',
        expires_at: '',
        is_active: true,
        has_qr: false,
        tags: [],
    });

    const [slugStatus, setSlugStatus] = useState<{
        checking: boolean;
        available: boolean | null;
        message: string;
    }>({
        checking: false,
        available: null,
        message: '',
    });

    useEffect(() => {
        if (link) {
            setData({
                original_url: link.original_url || '',
                title: link.title || '',
                custom_slug: link.custom_slug || '',
                expires_at: link.expires_at ? link.expires_at.slice(0, 16) : '',
                is_active: link.is_active,
                has_qr: Boolean(link.has_qr),
                tags: link.tags ? link.tags.map((t) => t.name) : [],
            });
            setSlugStatus({ checking: false, available: null, message: '' });
        }
    }, [link]);

    // Check slug availability if changed
    useEffect(() => {
        if (!link) return;
        const slug = data.custom_slug.trim();
        if (!slug || slug === (link.custom_slug || '')) {
            setSlugStatus({ checking: false, available: null, message: '' });
            return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(slug)) {
            setSlugStatus({
                checking: false,
                available: false,
                message: 'Invalid slug characters',
            });
            return;
        }

        setSlugStatus((prev) => ({
            ...prev,
            checking: true,
            message: 'Checking...',
        }));

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `/links/check-slug?slug=${encodeURIComponent(slug)}&ignore_id=${link.id}`,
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
    }, [data.custom_slug, link]);

    if (!link) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (slugStatus.available === false) {
            toast.error(slugStatus.message || 'Custom slug is unavailable');
            return;
        }

        put(`/links/${link.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Link destination and settings updated!');
                onClose();
            },
            onError: (errs) => {
                const first = Object.values(errs)[0];
                if (first) toast.error(first);
            },
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] w-full max-w-lg overflow-x-hidden overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-bold">
                        <Edit3 className="h-5 w-5 text-indigo-500" />
                        Edit Link Details
                    </DialogTitle>
                    <DialogDescription>
                        Update destination URL, title, custom slug, or
                        expiration date.
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className="w-full max-w-full min-w-0 space-y-4 overflow-hidden py-2"
                >
                    <div className="min-w-0 space-y-1.5">
                        <Label htmlFor={urlId} className="text-sm font-medium">
                            Destination URL{' '}
                            <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative min-w-0">
                            <Input
                                id={urlId}
                                type="url"
                                value={data.original_url}
                                onChange={(e) =>
                                    setData('original_url', e.target.value)
                                }
                                className="w-full min-w-0 pr-10 font-mono text-sm"
                                required
                            />
                            <LinkIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        </div>
                        {errors.original_url && (
                            <p className="text-xs text-destructive">
                                {errors.original_url}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <Label
                            htmlFor={titleId}
                            className="text-sm font-medium"
                        >
                            Link Title
                        </Label>
                        <Input
                            id={titleId}
                            type="text"
                            placeholder="Leave blank to auto-fetch full page title"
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

                    <div className="space-y-1.5">
                        <Label
                            htmlFor={slugId}
                            className="flex items-center justify-between text-sm font-medium"
                        >
                            <span>Custom Slug</span>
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
                                        Taken
                                    </span>
                                )}
                        </Label>
                        <Input
                            id={slugId}
                            type="text"
                            value={data.custom_slug}
                            onChange={(e) =>
                                setData('custom_slug', e.target.value)
                            }
                            placeholder={link.short_code}
                            className="font-mono text-sm"
                        />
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

                    <div className="space-y-1.5">
                        <Label
                            htmlFor={expireId}
                            className="flex items-center gap-1 text-sm font-medium"
                        >
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            Expiration Date
                        </Label>
                        <Input
                            id={expireId}
                            type="datetime-local"
                            value={data.expires_at}
                            onChange={(e) =>
                                setData('expires_at', e.target.value)
                            }
                        />
                        {errors.expires_at && (
                            <p className="text-xs text-destructive">
                                {errors.expires_at}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="is_active_toggle"
                                checked={data.is_active}
                                onChange={(e) =>
                                    setData('is_active', e.target.checked)
                                }
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <Label
                                htmlFor="is_active_toggle"
                                className="cursor-pointer text-sm font-medium"
                            >
                                Link is active and accepting redirects
                            </Label>
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                id="has_qr_toggle"
                                checked={data.has_qr}
                                onChange={(e) =>
                                    setData('has_qr', e.target.checked)
                                }
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <Label
                                htmlFor="has_qr_toggle"
                                className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-foreground"
                            >
                                <QrCode className="h-3.5 w-3.5 text-indigo-500" />
                                <span>
                                    Generate a QR Code for this link (include in
                                    QR Studio)
                                </span>
                            </Label>
                        </div>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                processing || slugStatus.available === false
                            }
                        >
                            {processing ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
