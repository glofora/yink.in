import { Link } from '@inertiajs/react';
import { Link2, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-screen flex-col justify-between bg-[var(--ink-bg)] text-[var(--ink-fg)] selection:bg-[var(--brand)] selection:text-white">
            {/* Top Navigation Bar */}
            <header className="sticky top-0 z-50 border-b border-[var(--ink-border)] bg-[var(--ink-bg)]/90 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href={home()}
                        className="flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
                    >
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand)] text-white">
                            <Link2 className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <span className="text-base font-semibold tracking-tight text-[var(--ink-fg)]">
                            yink
                            <span className="text-[var(--ink-muted)]">.in</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-3">
                        <ThemeToggle className="text-[var(--ink-secondary)] hover:bg-[var(--ink-raised)] hover:text-[var(--ink-fg)]" />
                        <Link
                            href={home()}
                            className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-secondary)] transition-colors duration-150 hover:text-[var(--ink-fg)]"
                        >
                            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                            <span>Back to home</span>
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Auth Form Container */}
            <main className="flex flex-1 items-center justify-center p-4 sm:p-6 md:p-8">
                <div className="w-full max-w-md">
                    <div className="space-y-6 rounded-2xl border border-[var(--ink-border)] bg-[var(--ink-card)] p-6 shadow-xs sm:p-8 dark:shadow-none">
                        <div className="flex flex-col items-center space-y-2 text-center">
                            <h1 className="text-2xl font-medium tracking-tight text-[var(--ink-fg)]">
                                {title}
                            </h1>
                            {description && (
                                <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
                                    {description}
                                </p>
                            )}
                        </div>

                        <div>{children}</div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-[var(--ink-border)] py-6 text-center text-xs text-[var(--ink-muted)]">
                <p>
                    © {new Date().getFullYear()} yink.in — Short links and
                    cookie-free analytics
                </p>
            </footer>
        </div>
    );
}
