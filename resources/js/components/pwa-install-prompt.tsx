import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Download, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{
        outcome: 'accepted' | 'dismissed';
        platform: string;
    }>;
}

export function PwaInstallPrompt() {
    const [installEvent, setInstallEvent] =
        useState<BeforeInstallPromptEvent | null>(null);
    const [isVisible, setIsVisible] = useState<boolean>(false);

    useEffect(() => {
        // If already running as standalone PWA, don't show prompt
        const isStandalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            // @ts-expect-error - iOS Safari specific property
            Boolean(window.navigator.standalone);

        if (isStandalone) {
            return;
        }

        // Check if recently dismissed (within last 7 days)
        const dismissedAt = localStorage.getItem('yinkin_pwa_dismissed');
        if (dismissedAt) {
            const timeDiff = Date.now() - parseInt(dismissedAt, 10);
            if (timeDiff < 7 * 24 * 60 * 60 * 1000) {
                return;
            }
        }

        const handleBeforeInstall = (e: Event) => {
            e.preventDefault();
            setInstallEvent(e as BeforeInstallPromptEvent);
            setIsVisible(true);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);

        return () => {
            window.removeEventListener(
                'beforeinstallprompt',
                handleBeforeInstall,
            );
        };
    }, []);

    const handleInstallClick = async () => {
        if (!installEvent) return;
        await installEvent.prompt();
        const choice = await installEvent.userChoice;
        if (choice.outcome === 'accepted') {
            setIsVisible(false);
            setInstallEvent(null);
        }
    };

    const handleDismiss = () => {
        setIsVisible(false);
        localStorage.setItem('yinkin_pwa_dismissed', Date.now().toString());
    };

    if (!isVisible || !installEvent) {
        return null;
    }

    return (
        <aside
            aria-label="PWA install banner"
            className="animate-rise fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border border-border bg-card p-4 shadow-md dark:shadow-none"
        >
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                    <Smartphone className="h-5 w-5" strokeWidth={1.5} />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium text-foreground">
                            Install yink.in app
                        </h4>
                        <button
                            type="button"
                            onClick={handleDismiss}
                            className="rounded p-1 text-muted-foreground hover:text-foreground"
                            aria-label="Dismiss install prompt"
                        >
                            <X className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                    </div>

                    <p className="text-xs text-muted-foreground">
                        Add to your home screen for quick link shortening and QR
                        downloads.
                    </p>

                    <div className="flex items-center gap-2 pt-2">
                        <Button
                            size="sm"
                            onClick={handleInstallClick}
                            className="h-8 gap-1.5 rounded-md bg-[var(--brand)] px-3 text-xs font-medium text-white hover:bg-[var(--brand-hover)]"
                        >
                            <Download
                                className="h-3.5 w-3.5"
                                strokeWidth={1.5}
                            />
                            Install
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleDismiss}
                            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                        >
                            Not now
                        </Button>
                    </div>
                </div>
            </div>
        </aside>
    );
}
