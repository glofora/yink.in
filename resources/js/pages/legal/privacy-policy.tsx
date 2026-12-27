import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/public-shell';

export default function PrivacyPolicy() {
    const lastUpdated = 'November 2026';

    return (
        <>
            <Head>
                <title>Privacy Policy — yink.in</title>
                <meta
                    name="description"
                    content="Read the Privacy Policy for yink.in covering short links, QR codes, cookie-free website analytics, hashed IP protection, and GDPR/PECR privacy practices."
                />
                <link rel="canonical" href="https://yink.in/privacy-policy" />
            </Head>

            <div className="flex min-h-screen flex-col bg-[var(--ink-bg)] text-[var(--ink-fg)] selection:bg-[var(--brand)] selection:text-white">
                <PublicHeader />

                <main className="flex-1 py-12 md:py-16">
                    <div className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6 lg:px-8">
                        <div className="space-y-4 border-b border-[var(--ink-border)] pb-8">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink-fg)]"
                            >
                                <ArrowLeft
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.5}
                                />
                                <span>Back to home</span>
                            </Link>

                            <div className="font-mono text-xs text-[var(--ink-muted)]">
                                Privacy &amp; data protection · Updated{' '}
                                {lastUpdated}
                            </div>

                            <h1 className="text-3xl font-medium tracking-tight text-[var(--ink-fg)] sm:text-4xl">
                                Privacy Policy
                            </h1>
                            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                                Your privacy is core to how{' '}
                                <strong className="font-medium text-[var(--ink-fg)]">
                                    yink.in
                                </strong>{' '}
                                is engineered. This Privacy Policy explains how
                                we collect, process, and safeguard information
                                across our URL shortener, dynamic QR code
                                engine, tag analytics, and cookie-free website
                                analytics services.
                            </p>
                        </div>

                        <div className="space-y-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
                            <section className="space-y-2.5">
                                <h2 className="text-lg font-medium text-[var(--ink-fg)]">
                                    1. Information We Collect
                                </h2>
                                <p>
                                    We collect only the minimum information
                                    necessary to deliver fast link redirects, QR
                                    code generation, and accurate analytics:
                                </p>
                                <ul className="list-disc space-y-1.5 pl-5">
                                    <li>
                                        <strong className="text-foreground">
                                            Account Information:
                                        </strong>{' '}
                                        When you register for an account, we
                                        store your name, email address, securely
                                        hashed password, and optional two-factor
                                        authentication credentials.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">
                                            Links, Tags, QR Codes &amp;
                                            Websites:
                                        </strong>{' '}
                                        Destination URLs, custom slugs, titles,
                                        tag labels, registered domain names, and
                                        API keys created inside your workspace.
                                    </li>
                                    <li>
                                        <strong className="text-foreground">
                                            Visitor Click &amp; Website
                                            Telemetry:
                                        </strong>{' '}
                                        When someone visits a short link, scans
                                        a QR code, or visits a page running our
                                        lightweight{' '}
                                        <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                                            tracker.js
                                        </code>{' '}
                                        script, we record non-identifying
                                        aggregate metadata such as page path,
                                        referring host, UTM parameters,
                                        country/city geolocation, browser, OS,
                                        device category, language, and viewport
                                        size.
                                    </li>
                                </ul>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-medium text-[var(--ink-fg)]">
                                    2. Cookie-Free Analytics &amp; No Raw IP
                                    Storage
                                </h2>
                                <p>
                                    Unlike legacy tracking suites,{' '}
                                    <strong>yink.in</strong> does not set
                                    third-party or cross-site tracking cookies
                                    in its website telemetry script, nor do we
                                    persist raw visitor IP addresses in our
                                    analytics tables.
                                </p>
                                <p>
                                    To calculate unique visitors, sessions,
                                    engagement rate, and session duration,
                                    incoming request IP addresses are processed
                                    transiently in memory using a{' '}
                                    <strong className="text-foreground">
                                        daily rotated, salted SHA-256 one-way
                                        cryptographic hash
                                    </strong>{' '}
                                    and then discarded immediately. Our tracker
                                    also respects browser{' '}
                                    <code className="rounded bg-muted px-1 py-0.5 text-xs text-foreground">
                                        Do Not Track (DNT)
                                    </code>{' '}
                                    preferences.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-medium text-[var(--ink-fg)]">
                                    3. How We Use Information
                                </h2>
                                <ul className="list-disc space-y-1.5 pl-5">
                                    <li>
                                        To resolve short links rapidly via our
                                        Redis caching and redirect layer.
                                    </li>
                                    <li>
                                        To generate real-time Link, Tag, QR, and
                                        Website Analytics dashboards and CSV
                                        exports for authorized account owners.
                                    </li>
                                    <li>
                                        To enforce platform security, detect
                                        automated abuse or phishing
                                        destinations, and prevent SSRF attacks
                                        against private infrastructure.
                                    </li>
                                    <li>
                                        To provide customer support and respond
                                        to inquiries sent to{' '}
                                        <a
                                            href="mailto:info@glofora.com"
                                            className="font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                                        >
                                            info@glofora.com
                                        </a>
                                        .
                                    </li>
                                </ul>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-medium text-[var(--ink-fg)]">
                                    4. Essential Session Cookies
                                </h2>
                                <p>
                                    Logged-in users receive strictly necessary
                                    first-party session and CSRF security
                                    cookies so the dashboard functions safely.
                                    We do not sell personal information or share
                                    data with advertising networks or data
                                    brokers.
                                </p>
                            </section>

                            <section className="space-y-2.5">
                                <h2 className="text-lg font-medium text-[var(--ink-fg)]">
                                    5. Data Retention, Export &amp; Your Rights
                                </h2>
                                <p>
                                    You may export your click and website
                                    pageview telemetry anytime via CSV export,
                                    or delete individual links, tracked
                                    websites, or your entire account from your
                                    account settings. Deleting a website or link
                                    permanently removes its associated analytics
                                    records.
                                </p>
                            </section>

                            <section className="space-y-2.5 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-card)] p-5">
                                <h2 className="text-base font-medium text-[var(--ink-fg)]">
                                    6. Contact Us
                                </h2>
                                <p>
                                    If you have questions about this Privacy
                                    Policy, GDPR/PECR compliance, or data
                                    deletion requests, please contact our team:
                                </p>
                                <p className="pt-1">
                                    <a
                                        href="mailto:info@glofora.com"
                                        className="inline-flex items-center gap-2 font-medium text-[var(--brand-ink)] hover:underline"
                                    >
                                        <Mail
                                            className="h-4 w-4"
                                            strokeWidth={1.5}
                                        />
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
