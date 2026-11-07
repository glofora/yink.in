import { Link } from '@inertiajs/react';
import { Link2, ArrowLeft } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-background text-foreground selection:bg-indigo-500 selection:text-white">
            {/* Ambient Radial Gradient Background matching the Home Page */}
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))]" />

            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href={home()}
                        className="flex items-center gap-2.5 text-xl font-bold tracking-tight"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/20">
                            <Link2 className="h-5 w-5" />
                        </div>
                        <span className="font-extrabold text-foreground">
                            yink<span className="text-indigo-600">.in</span>
                        </span>
                    </Link>

                    <Link
                        href={home()}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to home</span>
                    </Link>
                </div>
            </header>

            {/* Main Auth Form Container */}
            <main className="flex flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
                <div className="w-full max-w-md">
                    <div className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-8">
                        {/* Header with Centered Home Page Logo */}
                        <div className="flex flex-col items-center space-y-2 text-center">
                            <Link
                                href={home()}
                                className="mb-2 inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight transition-opacity hover:opacity-90"
                            >
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
                                    <Link2 className="h-6 w-6" />
                                </div>
                                <span className="font-extrabold text-foreground">
                                    yink
                                    <span className="text-indigo-600">.in</span>
                                </span>
                            </Link>

                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                {title}
                            </h1>
                            {description && (
                                <p className="max-w-xs text-xs text-muted-foreground sm:text-sm">
                                    {description}
                                </p>
                            )}
                        </div>

                        {/* Auth Form / Children */}
                        <div className="pt-1">{children}</div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
                <p>
                    © {new Date().getFullYear()} yink.in — High-Performance URL
                    Shortener & Analytics.
                </p>
            </footer>
        </div>
    );
}
