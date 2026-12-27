import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { ArrowRight, Github, Link2, Mail } from 'lucide-react';

/**
 * Shared public navigation header for landing and legal pages.
 */
export function PublicHeader() {
    const { auth } = usePage<{
        auth: { user: { name: string; email: string } | null };
    }>().props;

    return (
        <header className="sticky top-0 z-50 border-b border-[var(--ink-border)] bg-[var(--ink-bg)]/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-1 sm:gap-2">
                    <Link
                        href="/"
                        aria-label="yink.in home"
                        className="flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                            <Link2 className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <span className="hidden text-base font-semibold tracking-tight text-[var(--ink-fg)] min-[380px]:inline">
                            yink
                            <span className="text-[var(--ink-muted)]">.in</span>
                        </span>
                    </Link>
                    <a
                        href="https://github.com/glofora/yink.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="View yink.in on GitHub (opens in a new tab)"
                        className="flex size-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--ink-raised)] hover:text-[var(--ink-fg)]"
                    >
                        <Github className="size-5" aria-hidden="true" />
                    </a>
                </div>

                <nav className="flex items-center gap-1 min-[400px]:gap-3 sm:gap-4">
                    <ThemeToggle className="text-[var(--ink-secondary)] hover:bg-[var(--ink-raised)] hover:text-[var(--ink-fg)]" />
                    {auth?.user ? (
                        <Link href="/dashboard">
                            <Button className="h-9 gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]">
                                Open dashboard
                                <ArrowRight
                                    className="h-4 w-4"
                                    strokeWidth={1.5}
                                />
                            </Button>
                        </Link>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="text-sm font-medium text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-fg)]"
                            >
                                Log in
                            </Link>
                            <Link href="/register">
                                <Button
                                    size="sm"
                                    className="h-9 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                                >
                                    Get started
                                </Button>
                            </Link>
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}

/**
 * Shared public footer with Privacy Policy, Terms & Conditions, and Contact Email.
 */
export function PublicFooter() {
    return (
        <footer className="border-t border-[var(--ink-border)] bg-[var(--ink-bg)] py-8 text-xs text-[var(--ink-muted)]">
            <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <div className="flex flex-wrap items-center justify-center gap-2.5 text-center md:justify-start md:text-left">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand)] text-white">
                        <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </div>
                    <span className="font-medium text-[var(--ink-fg)]">
                        yink.in
                    </span>
                    <span>
                        Short links, dynamic QR codes, and cookie-free analytics
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                    <Link
                        href="/privacy-policy"
                        className="transition-colors duration-150 hover:text-[var(--ink-fg)]"
                    >
                        Privacy Policy
                    </Link>
                    <Link
                        href="/terms-and-conditions"
                        className="transition-colors duration-150 hover:text-[var(--ink-fg)]"
                    >
                        Terms &amp; Conditions
                    </Link>
                    <a
                        href="mailto:info@glofora.com"
                        className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-fg)]"
                    >
                        <Mail
                            className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                            strokeWidth={1.5}
                        />
                        <span>info@glofora.com</span>
                    </a>
                </div>

                <p className="text-center md:text-right">
                    © {new Date().getFullYear()} yink.in
                </p>
            </div>
        </footer>
    );
}
