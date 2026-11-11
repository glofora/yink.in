import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, FileText, Mail } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/public-shell';
import { Badge } from '@/components/ui/badge';

export default function TermsAndConditions() {
    const lastUpdated = 'November 2026';

    return (
        <>
            <Head>
                <title>Terms &amp; Conditions — yink.in</title>
                <meta
                    name="description"
                    content="Read the Terms & Conditions governing your use of yink.in URL shortening, custom branded slugs, dynamic QR codes, tag tracking, and website analytics."
                />
                <link
                    rel="canonical"
                    href="https://yink.in/terms-and-conditions"
                />
            </Head>

            <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-indigo-500 selection:text-white">
                <PublicHeader />

                <main className="flex-1 py-12 md:py-16">
                    <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
                        <div className="space-y-4 border-b border-border/60 pb-8">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                <span>Back to Home</span>
                            </Link>

                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant="outline"
                                    className="gap-1.5 border-indigo-500/30 text-indigo-600 dark:text-indigo-400"
                                >
                                    <FileText className="h-3.5 w-3.5" />
                                    Legal Agreement
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                    Last updated: {lastUpdated}
                                </span>
                            </div>

                            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                                Terms &amp; Conditions
                            </h1>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                By accessing or using <strong>yink.in</strong>,
                                including our link shortener, dynamic QR codes,
                                API keys, and website telemetry script, you
                                agree to be bound by these Terms &amp;
                                Conditions.
                            </p>
                        </div>

                        <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    1. Service Scope
                                </h2>
                                <p>
                                    <strong>yink.in</strong> provides URL
                                    shortening, custom slug management, SVG and
                                    PNG QR code generation, tag-based analytics,
                                    and cookie-free website telemetry tools for
                                    personal and commercial use.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    2. Account &amp; API Key Responsibilities
                                </h2>
                                <p>
                                    You are responsible for safeguarding your
                                    login credentials and API tokens, as well as
                                    all links, QR codes, and websites created
                                    under your account. Notify us immediately at{' '}
                                    <a
                                        href="mailto:info@glofora.com"
                                        className="font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                                    >
                                        info@glofora.com
                                    </a>{' '}
                                    if you suspect unauthorized access.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    3. Acceptable Use &amp; Prohibited Content
                                </h2>
                                <p>
                                    You agree not to misuse yink.in or route
                                    traffic toward harmful destinations.
                                    Specifically, you must not create links or
                                    embed telemetry on sites involving:
                                </p>
                                <ul className="list-disc space-y-1.5 pl-5">
                                    <li>
                                        Phishing, malware, ransomware,
                                        credential harvesting, or deceptive
                                        impersonation.
                                    </li>
                                    <li>
                                        Unsolicited bulk spam, abusive automated
                                        scraping, or denial-of-service traffic.
                                    </li>
                                    <li>
                                        Illegal content, fraud, harassment, or
                                        infringement of intellectual property
                                        rights.
                                    </li>
                                    <li>
                                        Attempting to bypass security controls,
                                        rate limits, or SSRF protections
                                        targeting internal/private network
                                        addresses.
                                    </li>
                                </ul>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    4. Website Analytics &amp; Domain
                                    Authorization
                                </h2>
                                <p>
                                    You represent that you own or have proper
                                    authorization to install the{' '}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                                        tracker.js
                                    </code>{' '}
                                    snippet on any domain registered under your
                                    account, and that your website maintains
                                    appropriate privacy notices required by
                                    applicable laws in your jurisdiction.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    5. Link Moderation &amp; Service
                                    Availability
                                </h2>
                                <p>
                                    We reserve the right to disable or remove
                                    any short link, custom slug, API key, or
                                    tracked website that violates these Terms,
                                    triggers abuse alerts, or threatens service
                                    stability. While we engineer yink.in for
                                    high uptime and sub-millisecond redirects,
                                    services are provided on an &ldquo;as
                                    is&rdquo; and &ldquo;as available&rdquo;
                                    basis.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-bold text-foreground">
                                    6. Limitation of Liability
                                </h2>
                                <p>
                                    To the maximum extent permitted by law,{' '}
                                    <strong>yink.in</strong> and its operators
                                    shall not be liable for any indirect,
                                    incidental, consequential, or business loss
                                    arising from your use of, or inability to
                                    use, the platform or third-party destination
                                    websites linked through shortened URLs.
                                </p>
                            </section>

                            <section className="space-y-2.5 rounded-xl border border-border/70 bg-card p-5">
                                <h2 className="text-base font-bold text-foreground">
                                    7. Contact Information
                                </h2>
                                <p>
                                    For legal inquiries, abuse reports, or
                                    questions regarding these Terms &amp;
                                    Conditions, please reach out to us at:
                                </p>
                                <p className="pt-1">
                                    <a
                                        href="mailto:info@glofora.com"
                                        className="inline-flex items-center gap-2 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                    >
                                        <Mail className="h-4 w-4" />
                                        <span>info@glofora.com</span>
                                    </a>
                                </p>
                            </section>
                        </div>
                    </div>
                </main>

                <PublicFooter />
            </div>
        </>
    );
}
