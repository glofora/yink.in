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
import { Download, ExternalLink, QrCode } from 'lucide-react';
import type { LinkItem } from '@/types';

interface QrModalProps {
    link: LinkItem | null;
    isOpen: boolean;
    onClose: () => void;
}

export function QrModal({ link, isOpen, onClose }: QrModalProps) {
    const [size, setSize] = useState<number>(400);

    if (!link) return null;

    const shortUrl = link.short_url;
    // Generate inline SVG preview QR using canvas or standard SVG data
    const qrDownloadUrlSvg = `/links/${link.id}/qr?format=svg&size=${size}`;
    const qrDownloadUrlPng = `/links/${link.id}/qr?format=png&size=${size}`;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                        <QrCode className="h-5 w-5 text-indigo-500" />
                        QR Code for {link.title || link.display_code}
                    </DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground truncate">
                        {shortUrl}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center justify-center p-6 bg-muted/40 rounded-xl border">
                    <div className="bg-white p-4 rounded-xl shadow-sm border border-neutral-200">
                        <img
                            src={qrDownloadUrlSvg}
                            alt={`QR for ${shortUrl}`}
                            className="w-48 h-48 object-contain"
                            loading="lazy"
                        />
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium">Resolution:</span>
                        <div className="inline-flex rounded-md shadow-xs" role="group">
                            {[200, 400, 800].map((s) => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => setSize(s)}
                                    className={`px-2.5 py-1 text-xs font-medium border first:rounded-l-md last:rounded-r-md transition-colors ${
                                        size === s
                                            ? 'bg-primary text-primary-foreground border-primary'
                                            : 'bg-background hover:bg-muted text-foreground border-border'
                                    }`}
                                >
                                    {s}px
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between items-center mt-2">
                    <a
                        href={shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                        Visit Link <ExternalLink className="h-3 w-3" />
                    </a>
                    <div className="flex gap-2 w-full sm:w-auto">
                        <a
                            href={qrDownloadUrlSvg}
                            download={`${link.display_code}-qr.svg`}
                            className="flex-1 sm:flex-none"
                        >
                            <Button variant="outline" size="sm" className="w-full">
                                <Download className="h-4 w-4 mr-1.5" />
                                SVG
                            </Button>
                        </a>
                        <a
                            href={qrDownloadUrlPng}
                            download={`${link.display_code}-qr.png`}
                            className="flex-1 sm:flex-none"
                        >
                            <Button size="sm" className="w-full">
                                <Download className="h-4 w-4 mr-1.5" />
                                PNG
                            </Button>
                        </a>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

