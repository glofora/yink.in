import { copyToClipboard } from '@/lib/clipboard';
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
import { Download, ExternalLink, QrCode, Copy, Check } from 'lucide-react';
import type { LinkItem } from '@/types';
import { truncateUrl } from '@/lib/format';
import { toast } from 'sonner';

interface QrModalProps {
    link: LinkItem | null;
    isOpen: boolean;
    onClose: () => void;
}

export function QrModal({ link, isOpen, onClose }: QrModalProps) {
    const [size, setSize] = useState<number>(400);
    const [copied, setCopied] = useState<boolean>(false);

    if (!link) return null;

    const shortUrl = link.short_url;
    const qrDownloadUrlSvg = `/links/${link.id}/qr?format=svg&size=${size}&download=1`;
    const qrDownloadUrlPng = `/links/${link.id}/qr?format=png&size=${size}&download=1`;
    const qrPreviewUrlSvg = `/links/${link.id}/qr?format=svg&size=300`;

    const handleCopy = async () => {
        if (!(await copyToClipboard(shortUrl))) {
            toast.error('Could not copy to clipboard.');
            return;
        }
        setCopied(true);
        toast.success('Short link copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const hasDistinctTitle =
        Boolean(link.title) &&
        link.title !== link.original_url &&
        link.title !== link.display_code;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-full max-w-[calc(100vw-2rem)] overflow-hidden p-5 sm:max-w-md sm:p-6">
                <DialogHeader className="w-full min-w-0 pr-6 text-left">
                    <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                        <QrCode className="h-5 w-5 shrink-0 text-indigo-500" />
                        <span>QR Code</span>
                    </DialogTitle>
                    <DialogDescription asChild>
                        <div className="mt-1.5 w-full min-w-0 space-y-1.5 text-left">
                            {hasDistinctTitle && (
                                <p
                                    className="w-full min-w-0 text-xs font-medium break-words text-foreground sm:text-sm"
                                    title={link.title ?? undefined}
                                >
                                    {link.title}
                                </p>
                            )}

                            {/* Short link row with copy */}
                            <div className="flex w-full min-w-0 items-center justify-between gap-2 rounded-md bg-muted/60 px-2.5 py-1.5">
                                <a
                                    href={shortUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-w-0 truncate font-mono text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                    title={shortUrl}
                                >
                                    {shortUrl}
                                </a>
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                                    title="Copy short link"
                                >
                                    {copied ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                                    ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                    )}
                                </button>
                            </div>

                            {/* Original destination with truncate */}
                            <div
                                className="flex w-full min-w-0 items-center gap-1.5 text-xs text-muted-foreground"
                                title={link.original_url}
                            >
                                <span className="shrink-0 font-medium text-foreground/70">
                                    Target:
                                </span>
                                <span className="min-w-0 truncate font-mono">
                                    {truncateUrl(link.original_url, 40)}
                                </span>
                            </div>
                        </div>
                    </DialogDescription>
                </DialogHeader>

                {/* QR Display Frame */}
                <div className="flex w-full min-w-0 flex-col items-center justify-center rounded-xl border border-border/70 bg-muted/30 p-4 text-center sm:p-5">
                    <div className="mx-auto flex items-center justify-center rounded-xl border border-neutral-200 bg-white p-3 shadow-sm dark:border-neutral-700">
                        <img
                            src={qrPreviewUrlSvg}
                            alt={`QR for ${shortUrl}`}
                            className="mx-auto h-44 w-44 max-w-full object-contain select-none"
                            loading="lazy"
                        />
                    </div>

                    {/* Resolution Switcher */}
                    <div className="mx-auto mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium">Resolution:</span>
                        <div
                            className="inline-flex rounded-md shadow-xs"
                            role="group"
                        >
                            {[200, 400, 800].map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => setSize(s)}
                                    className={`border px-2.5 py-1 text-xs font-medium transition-colors first:rounded-l-md last:rounded-r-md ${
                                        size === s
                                            ? 'border-indigo-600 bg-indigo-600 text-white'
                                            : 'border-border bg-background text-foreground hover:bg-muted'
                                    }`}
                                >
                                    {s}px
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <DialogFooter className="mt-1 flex w-full min-w-0 flex-col items-center gap-2 sm:flex-row sm:justify-between">
                    <a
                        href={shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                        Visit Link <ExternalLink className="h-3 w-3" />
                    </a>
                    <div className="flex w-full gap-2 sm:w-auto">
                        <a
                            href={qrDownloadUrlSvg}
                            download={`${link.display_code}-qr.svg`}
                            className="flex-1 sm:flex-none"
                        >
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full gap-1.5"
                            >
                                <Download className="h-3.5 w-3.5" />
                                SVG
                            </Button>
                        </a>
                        <a
                            href={qrDownloadUrlPng}
                            download={`${link.display_code}-qr.png`}
                            className="flex-1 sm:flex-none"
                        >
                            <Button
                                size="sm"
                                className="w-full gap-1.5 bg-indigo-600 text-white hover:bg-indigo-700"
                            >
                                <Download className="h-3.5 w-3.5" />
                                PNG
                            </Button>
                        </a>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
