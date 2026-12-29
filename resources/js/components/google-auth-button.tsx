import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

type GoogleIdentity = {
    initialize: (options: {
        client_id: string;
        nonce: string;
        callback: (result: { credential: string }) => void;
    }) => void;
    renderButton: (
        target: HTMLElement,
        options: { text: string; width: number; size: string },
    ) => void;
};

function GoogleIdentityButton({
    clientId,
    nonce,
    signup,
}: {
    clientId: string;
    nonce: string;
    signup: boolean;
}) {
    const target = useRef<HTMLDivElement>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const container = target.current;
        if (!container) return;
        const load = () => {
            const api = (
                window as Window & {
                    google?: { accounts?: { id?: GoogleIdentity } };
                }
            ).google?.accounts?.id;
            if (!api) {
                setFailed(true);
                return;
            }
            setFailed(false);
            api.initialize({
                client_id: clientId,
                nonce,
                callback: ({ credential }) =>
                    router.post('/auth/google/token', { credential }),
            });
            api.renderButton(container, {
                text: signup ? 'signup_with' : 'continue_with',
                width: Math.min(container.clientWidth, 400),
                size: 'large',
            });
        };
        const fail = () => setFailed(true);
        const url = 'https://accounts.google.com/gsi/client';
        const existing = document.querySelector<HTMLScriptElement>(
            'script[src="' + url + '"]',
        );
        const script = existing ?? document.createElement('script');
        script.addEventListener('load', load);
        script.addEventListener('error', fail);
        if (!existing) {
            script.src = url;
            script.async = true;
            document.head.appendChild(script);
        } else if ('google' in window) {
            load();
        }
        return () => {
            script.removeEventListener('load', load);
            script.removeEventListener('error', fail);
            container.replaceChildren();
        };
    }, [clientId, nonce, signup]);

    return (
        <>
            <div
                ref={target}
                className="flex min-h-10 w-full justify-center"
                data-test="google-auth-button"
            />
            {failed && (
                <p role="status" className="text-sm text-muted-foreground">
                    Google sign-in is unavailable. Please use email below.
                </p>
            )}
        </>
    );
}

type Props = {
    label?: string;
    separator?: string;
};

export default function GoogleAuthButton({
    label = 'Continue with Google',
    separator = 'Or continue with email',
}: Props) {
    const { googleClientId, googleNonce } = usePage<{
        googleClientId?: string;
        googleNonce?: string;
    }>().props;
    return (
        <>
            {googleClientId && googleNonce ? (
                <GoogleIdentityButton
                    clientId={googleClientId}
                    nonce={googleNonce}
                    signup={label === 'Sign up with Google'}
                />
            ) : (
                <Button
                    asChild
                    variant="outline"
                    className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-background text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted/60"
                >
                    <a
                        href="/auth/google/redirect"
                        data-test="google-auth-button"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                        >
                            <path
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                fill="#4285F4"
                            />
                            <path
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                fill="#34A853"
                            />
                            <path
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                fill="#FBBC05"
                            />
                            <path
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                fill="#EA4335"
                            />
                        </svg>
                        <span>{label}</span>
                    </a>
                </Button>
            )}

            <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                    <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="bg-[var(--ink-card)] px-2 text-[var(--ink-muted)]">
                        {separator}
                    </span>
                </div>
            </div>
        </>
    );
}
