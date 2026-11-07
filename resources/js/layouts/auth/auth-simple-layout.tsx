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
        <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-hidden">
            {/* Ambient Radial Gradient Background matching the Home Page */}
            <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))]" />

            {/* Top Navigation Bar */}
            <header className="border-b border-border/60 bg-background/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <Link href={home()} className="flex items-center gap-2.5 font-bold text-xl tracking-tight">
                        <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/20">
                            <Link2 className="h-5 w-5" />
                        </div>
                        <span className="font-extrabold text-foreground">
                            yink<span className="text-indigo-600">.in</span>
                        </span>
                    </Link>

                    <Link
                        href={home()}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to home</span>
                    </Link>
                </div>
            </header>

            {/* Main Auth Form Container */}
            <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
                <div className="w-full max-w-md">
                    <div className="bg-card rounded-2xl border border-border shadow-xl p-6 sm:p-8 space-y-6">
                        {/* Header with Centered Home Page Logo */}
                        <div className="flex flex-col items-center text-center space-y-2">
                            <Link
                                href={home()}
                                className="inline-flex items-center gap-2.5 font-bold text-2xl tracking-tight hover:opacity-90 transition-opacity mb-2"
                            >
                                <div className="h-11 w-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
                                    <Link2 className="h-6 w-6" />
                                </div>
                                <span className="font-extrabold text-foreground">
                                    yink<span className="text-indigo-600">.in</span>
                                </span>
                            </Link>

                            <h1 className="text-2xl font-bold tracking-tight text-foreground">
                                {title}
                            </h1>
                            {description && (
                                <p className="text-xs sm:text-sm text-muted-foreground max-w-xs">
                                    {description}
                                </p>
                            )}
                        </div>

                        {/* Auth Form / Children */}
                        <div className="pt-1">
                            {children}
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
                <p>© {new Date().getFullYear()} yink.in — High-Performance URL Shortener & Analytics.</p>
            </footer>
        </div>
    );
}
