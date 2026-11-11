import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { ArrowRight, Link2, Mail } from 'lucide-react';

/**
 * Shared public navigation header for landing and legal pages.
 */
export function PublicHeader() {
    const { auth } = usePage<{
        auth: { user: { name: string; email: string } | null };
    }>().props;

    return (
        <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 text-xl font-bold tracking-tight"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/20">
                        <Link2 className="h-5 w-5" />
                    </div>
                    <span className="font-extrabold text-foreground">
                        yink<span className="text-indigo-600">.in</span>
                    </span>
                </Link>

                <nav className="flex items-center gap-3">
                    {auth?.user ? (
                        <Link href="/dashboard">
                            <Button className="gap-2 bg-indigo-600 text-white shadow-sm hover:bg-indigo-700">
                                Open Dashboard{' '}
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    ) : (
                        <>
                            <Link href="/login">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-sm font-medium"
                                >
                                    Log in
                                </Button>
                            </Link>
                            <Link href="/register">
                                <Button
                                    size="sm"
                                    className="bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                                >
                                    Get Started Free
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
        <footer className="border-t border-border/60 bg-card py-8 text-xs text-muted-foreground">
            <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <div className="flex flex-wrap items-center justify-center gap-2 text-center md:justify-start md:text-left">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
                        <Link2 className="h-3.5 w-3.5" />
                    </div>
                    <span className="font-bold text-foreground">yink.in</span>
                    <span>
                        — URL Shortener, Website Analytics &amp; Marketing
                        Intelligence
                    </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                    <Link
                        href="/privacy-policy"
                        className="font-medium transition-colors hover:text-foreground"
                    >
                        Privacy Policy
                    </Link>
                    <Link
                        href="/terms-and-conditions"
                        className="font-medium transition-colors hover:text-foreground"
                    >
                        Terms &amp; Conditions
                    </Link>
                    <a
                        href="mailto:info@glofora.com"
                        className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                        <Mail className="h-3.5 w-3.5 text-indigo-500" />
                        <span>info@glofora.com</span>
                    </a>
                </div>

                <p className="text-center md:text-right">
                    © {new Date().getFullYear()} yink.in. All rights reserved.
                </p>
            </div>
        </footer>
    );
}

