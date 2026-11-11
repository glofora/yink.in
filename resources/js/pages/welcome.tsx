import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Link2,
    BarChart3,
    QrCode,
    ShieldCheck,
    Zap,
    ArrowRight,
    Copy,
    Check,
    Sparkles,
    Globe,
    Download,
    ChevronDown,
    Activity,
    Layers,
} from 'lucide-react';
import { toast } from 'sonner';

export default function Welcome() {
    const { auth } = usePage<{
        auth: { user: { name: string; email: string } | null };
    }>().props;
    const [demoUrl, setDemoUrl] = useState('');
    const [demoResult, setDemoResult] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const handleDemoShorten = (e: React.FormEvent) => {
        e.preventDefault();
        if (!demoUrl.trim()) return;

        // Generate instant client preview
        const code = Math.random().toString(36).substring(2, 8);
        const origin =
            typeof window !== 'undefined'
                ? window.location.origin
                : 'https://yink.in';
        const short = `${origin}/${code}`;
        setDemoResult(short);
        toast.success(
            'Sample preview generated! Sign in for full persistence & click analytics.',
        );
    };

    const handleCopyDemo = () => {
        if (!demoResult) return;
        navigator.clipboard.writeText(demoResult);
        setCopied(true);
        toast.success('Copied to clipboard!');
        setTimeout(() => setCopied(false), 2000);
    };

    const faqs = [
        {
            question: 'What makes yink.in faster than other URL shorteners?',
            answer: 'yink.in utilizes high-throughput Redis caching layers with Octane and FrankenPHP persistent memory execution. Hot link metadata is retrieved in sub-milliseconds, bypassing database bottlenecks entirely to deliver instant 302 redirects to your visitors worldwide.',
        },
        {
            question: 'How does cookie-free Website Analytics work on yink.in?',
            answer: 'Register any website or domain to receive an ultra-lightweight (~1.5 KB) JavaScript snippet (`tracker.js`). Paste it once into your site header or shared layout to capture real-time pageviews, Single-Page App (SPA) navigation, Top 10 pages (sessions, engagement rate, and session duration), acquisition channels (Direct, Organic Search, Social, Referral), referrers, and live active visitors without annoying cookie banners.',
        },
        {
            question:
                'What is included across Link Analytics, Tag Analytics, QR Analytics, and Website Analytics?',
            answer: 'yink.in unifies your entire attribution suite in one dashboard: Link Analytics dissects clicks per short URL, Tag Analytics rolls up campaign telemetry across grouped `#tag` links, QR Analytics tracks SVG/PNG scan performance, and Website Analytics monitors your own domains end-to-end with Google Analytics-style choropleth world maps, visual country flags, and live telemetry feeds.',
        },
        {
            question:
                'How does real-time click, channel, and UTM attribution tracking work?',
            answer: 'Every link click and website visit automatically categorizes incoming traffic channels (Direct, Organic Search, Social, Referral, Unassigned, Others), geographic locations with full country names and flags, hardware devices, browsers, operating systems, languages, and marketing parameters (utm_source, utm_medium, utm_campaign). You can inspect live streams or export full CSV reports anytime.',
        },
        {
            question:
                'Can I create custom branded short links and dynamic QR codes?',
            answer: 'Yes! You can choose custom back-half slugs (e.g., yink.in/summer-sale) with instant availability checks, attach reusable campaign tags, and get high-resolution vector SVG and PNG QR codes with single-click downloads for digital and print.',
        },
        {
            question:
                'Is visitor privacy preserved under GDPR and PECR without tracking cookies?',
            answer: 'Absolutely. Neither our short link redirects nor our website tracker store cross-site cookies or raw IP addresses. Incoming client metadata is converted into a daily salted SHA-256 cryptographic hash for unique visitor counting while respecting browser Do-Not-Track (DNT) signals and strict GDPR/PECR privacy standards.',
        },
        {
            question:
                'Are there hidden limits, billing gates, or subscriptions?',
            answer: 'No. yink.in does not include billing engines, credit card forms, or tier gates. Registered users get unrestricted access to unlimited short links, custom slugs, dynamic QR codes, tag analytics, and cookie-free website analytics dashboards.',
        },
    ];

    const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };

    return (
        <>
            <Head>
                <title>
                    yink.in — URL Shortener, Website Analytics &amp; Marketing
                    Intelligence
                </title>
                <meta
                    name="description"
                    content="All-in-one URL shortener, dynamic QR codes, and privacy-first cookie-free website analytics platform. Track every link click, tag campaign, QR scan, Top Pages engagement, and real-time geo traffic."
                />
                <meta
                    name="keywords"
                    content="url shortener, website analytics, cookie-free web analytics, privacy-first analytics, link management platform, tag analytics, dynamic qr codes, link click analytics, utm campaign tracking, google analytics alternative, marketing attribution"
                />
                <meta
                    property="og:title"
                    content="yink.in — URL Shortener, Cookie-Free Website Analytics & Marketing Intelligence"
                />
                <meta
                    property="og:description"
                    content="Shorten URLs, generate dynamic QR codes, and monitor websites with lightweight cookie-free web, link, QR, and tag analytics."
                />
                <link rel="canonical" href="https://yink.in" />
                <script type="application/ld+json">
                    {JSON.stringify(faqSchema)}
                </script>
            </Head>

            <div className="flex min-h-screen flex-col bg-background text-foreground selection:bg-indigo-500 selection:text-white">
                {/* Navbar */}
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

                {/* Hero Section */}
                <main className="flex-1">
                    <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-28">
                        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))]" />

                        <div className="mx-auto max-w-4xl space-y-6 px-4 text-center sm:px-6">
                            <Badge
                                variant="outline"
                                className="gap-1.5 border-indigo-500/30 px-3.5 py-1 text-xs text-indigo-600 shadow-2xs dark:text-indigo-400"
                            >
                                <Sparkles className="h-3.5 w-3.5" /> URL
                                Shortening, Website Analytics &amp; Marketing
                                Intelligence
                            </Badge>

                            <h1 className="text-4xl leading-[1.15] font-black tracking-tight text-foreground sm:text-5xl md:text-6xl">
                                Shorten links, track websites, and{' '}
                                <br className="hidden sm:inline" />
                                <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 bg-clip-text text-transparent">
                                    capture every click &amp; visit live.
                                </span>
                            </h1>

                            <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                                Turn long URLs into branded short links and
                                dynamic QR codes, and monitor your websites with
                                lightweight cookie-free web analytics, tag
                                campaigns, and interactive geo heatmaps.
                            </p>

                            {/* Hero Interactive Shorten Box */}
                            <div className="mx-auto max-w-2xl pt-4">
                                <form
                                    onSubmit={handleDemoShorten}
                                    className="space-y-3 rounded-2xl border border-border bg-card p-2 shadow-xl sm:p-2.5"
                                >
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <div className="relative flex-1">
                                            <Input
                                                type="url"
                                                placeholder="Paste your long link (e.g. https://mybrand.com/special-offer)"
                                                value={demoUrl}
                                                onChange={(e) =>
                                                    setDemoUrl(e.target.value)
                                                }
                                                className="h-12 rounded-xl pr-10 pl-4 text-sm"
                                                required
                                            />
                                        </div>

                                        {auth?.user ? (
                                            <Link
                                                href="/dashboard"
                                                className="shrink-0"
                                            >
                                                <Button
                                                    type="button"
                                                    className="h-12 w-full rounded-xl bg-indigo-600 px-6 font-medium text-white hover:bg-indigo-700 sm:w-auto"
                                                >
                                                    Open Dashboard
                                                </Button>
                                            </Link>
                                        ) : (
                                            <Link
                                                href="/register"
                                                className="shrink-0"
                                            >
                                                <Button
                                                    type="button"
                                                    className="h-12 w-full rounded-xl bg-indigo-600 px-6 font-medium text-white hover:bg-indigo-700 sm:w-auto"
                                                >
                                                    Shorten for Free{' '}
                                                    <ArrowRight className="ml-1.5 h-4 w-4" />
                                                </Button>
                                            </Link>
                                        )}
                                    </div>

                                    {demoResult && (
                                        <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/60 p-3 text-left">
                                            <div className="min-w-0">
                                                <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                                    Preview Short Link
                                                </div>
                                                <div className="truncate font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                                                    {demoResult}
                                                </div>
                                            </div>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={handleCopyDemo}
                                                className="h-8 shrink-0 gap-1.5"
                                            >
                                                {copied ? (
                                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                                ) : (
                                                    <Copy className="h-3.5 w-3.5" />
                                                )}
                                                {copied ? 'Copied' : 'Copy'}
                                            </Button>
                                        </div>
                                    )}
                                </form>

                                <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1.5">
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />{' '}
                                        Unlimited Short Links
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />{' '}
                                        Cookie-Free Website Analytics
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />{' '}
                                        Link, Tag &amp; QR Attribution
                                    </span>
                                    <span className="flex items-center gap-1.5">
                                        <Check className="h-3.5 w-3.5 text-emerald-500" />{' '}
                                        Free — No Credit Card Required
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Stats Highlights Bar */}
                    <section className="border-y border-border/60 bg-muted/30 py-8">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
                                <div>
                                    <div className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                                        &lt; 10ms
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        Average Redirect Latency
                                    </div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold tracking-tight text-indigo-600 sm:text-3xl dark:text-indigo-400">
                                        ~1.5 KB
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        Cookie-Free Web Tracker Script
                                    </div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                                        SVG &amp; PNG
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        High-Res Dynamic QR Codes
                                    </div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold tracking-tight text-emerald-600 sm:text-3xl dark:text-emerald-400">
                                        360°
                                    </div>
                                    <div className="mt-0.5 text-xs text-muted-foreground">
                                        Link, Tag, QR &amp; Web Analytics
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Features Grid */}
                    <section className="bg-background py-20">
                        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                            <div className="mb-16 space-y-3 text-center">
                                <Badge
                                    variant="outline"
                                    className="border-indigo-500/30 px-3 py-1 text-xs text-indigo-600 dark:text-indigo-400"
                                >
                                    Full-Spectrum Analytics &amp; Links
                                </Badge>
                                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                                    Engineered for Speed, Website Telemetry
                                    &amp; Marketing Intelligence
                                </h2>
                                <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
                                    Everything you need to shorten branded URLs,
                                    generate QR codes, track website traffic
                                    without cookies, and measure tag campaigns
                                    in real time.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
                                        <Zap className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Sub-millisecond Redirects
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Redis-cached hot keys bypass database
                                        bottlenecks entirely, routing your
                                        audience instantly with 302 redirects
                                        worldwide.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600">
                                        <Activity className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Cookie-Free Website Analytics
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Embed our ~1.5 KB tracker script in any
                                        site or SPA to track live visitors, Top
                                        10 pages, sessions, engagement rate,
                                        session duration, and acquisition
                                        channels.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                                        <BarChart3 className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Link &amp; UTM Attribution Analytics
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Deep attribution across Direct, Organic
                                        Search, Social, and Referral traffic
                                        with UTM campaign/source tracking,
                                        devices, OS, browsers, and languages.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600">
                                        <Layers className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Tag-Level Campaign Analytics
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Group related short links under shared
                                        #tags to inspect consolidated campaign
                                        performance, top links, and audience
                                        breakdowns from one view.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600">
                                        <Globe className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Interactive Geo &amp; Country Heatmaps
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Google Analytics-style choropleth world
                                        maps with cursor hover tooltips, top
                                        country breakdowns, visual flags, and
                                        metro-level city insights.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
                                        <QrCode className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Instant Dynamic QR Codes
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Generate crisp vector SVG and high-res
                                        PNG QR codes for every shortened URL
                                        with selectable resolutions and
                                        dedicated scan analytics.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                                        <Sparkles className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Custom Branded Slugs &amp; Filters
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Personalize short URLs with memorable
                                        custom slugs, live availability checks,
                                        tag organization, and flexible date
                                        filtering.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                                        <ShieldCheck className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        GDPR Privacy &amp; SSRF Guardrails
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Zero tracking cookies or raw IPs stored,
                                        paired with strict SSRF checks blocking
                                        private networks, loopbacks, and cloud
                                        metadata endpoints.
                                    </p>
                                </div>

                                <div className="space-y-3 rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-indigo-500/40">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/10 text-pink-600">
                                        <Download className="h-5 w-5" />
                                    </div>
                                    <h3 className="text-lg font-bold">
                                        Full CSV Telemetry Export
                                    </h3>
                                    <p className="text-xs leading-relaxed text-muted-foreground">
                                        Export raw link clicks and website
                                        pageview streams anytime as CSV
                                        spreadsheets with timestamps, geo,
                                        channels, hardware, and UTM tags.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* FAQ Accordion Section for SEO */}
                    <section className="border-t border-border/60 bg-muted/20 py-20">
                        <div className="mx-auto max-w-3xl px-4 sm:px-6">
                            <div className="mb-12 space-y-3 text-center">
                                <Badge
                                    variant="outline"
                                    className="border-indigo-500/30 px-3 py-1 text-xs text-indigo-600 dark:text-indigo-400"
                                >
                                    Frequently Asked Questions
                                </Badge>
                                <h2 className="text-3xl font-extrabold tracking-tight">
                                    Everything You Need to Know
                                </h2>
                                <p className="text-xs text-muted-foreground sm:text-sm">
                                    Answers to common questions about link
                                    shortening, cookie-free website analytics,
                                    tag attribution, QR codes, and privacy.
                                </p>
                            </div>

                            <div className="space-y-3">
                                {faqs.map((faq, index) => {
                                    const isOpen = openFaq === index;
                                    return (
                                        <div
                                            key={faq.question}
                                            className="overflow-hidden rounded-xl border border-border/80 bg-card transition-colors"
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setOpenFaq(
                                                        isOpen ? null : index,
                                                    )
                                                }
                                                className="flex w-full items-center justify-between gap-4 p-4 text-left text-sm font-semibold text-foreground transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                                            >
                                                <span>{faq.question}</span>
                                                <ChevronDown
                                                    className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                                                        isOpen
                                                            ? 'rotate-180 text-indigo-600 dark:text-indigo-400'
                                                            : ''
                                                    }`}
                                                />
                                            </button>
                                            {isOpen && (
                                                <div className="border-t border-border/40 px-4 pt-1 pb-4 text-xs leading-relaxed text-muted-foreground">
                                                    {faq.answer}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* CTA Banner */}
                    <section className="border-t border-border/60 py-20">
                        <div className="mx-auto max-w-4xl space-y-5 px-4 text-center sm:px-6">
                            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                                Ready to unify your links, QR codes, and website
                                analytics?
                            </h2>
                            <p className="mx-auto max-w-lg text-sm text-muted-foreground">
                                Create an account in seconds to shorten URLs,
                                analyze tag campaigns, and track your websites
                                with zero-cookie telemetry.
                            </p>
                            <div className="pt-2">
                                <Link href="/register">
                                    <Button
                                        size="lg"
                                        className="bg-indigo-600 px-8 font-semibold text-white shadow-md hover:bg-indigo-700"
                                    >
                                        Create Free Account{' '}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </section>
                </main>

                {/* Footer */}
                <footer className="border-t border-border/60 bg-card py-8 text-xs text-muted-foreground">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
                        <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
                                <Link2 className="h-3.5 w-3.5" />
                            </div>
                            <span className="font-bold text-foreground">
                                yink.in
                            </span>
                            <span>
                                — URL Shortener, Website Analytics &amp;
                                Marketing Intelligence
                            </span>
                        </div>
                        <p>
                            © {new Date().getFullYear()} yink.in. All rights
                            reserved.
                        </p>
                    </div>
                </footer>
            </div>
        </>
    );
}
