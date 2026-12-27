import { copyToClipboard } from '@/lib/clipboard';
import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PublicFooter, PublicHeader } from '@/components/public-shell';
import {
    BarChart3,
    QrCode,
    ShieldCheck,
    Zap,
    ArrowRight,
    Copy,
    Check,
    Globe,
    ChevronDown,
    Activity,
    Layers,
    Tag,
    KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';

/**
 * Deterministic 21x21 QR-like matrix for the landing preview card.
 */
function PreviewQrMatrix({ seed }: { seed: string }) {
    const size = 21;
    const isFinder = (r: number, c: number) => {
        const inBox = (br: number, bc: number) =>
            r >= br && r < br + 7 && c >= bc && c < bc + 7;
        const borderOrCore = (br: number, bc: number) => {
            const dr = r - br;
            const dc = c - bc;
            return (
                dr === 0 ||
                dr === 6 ||
                dc === 0 ||
                dc === 6 ||
                (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
            );
        };
        if (inBox(0, 0)) return borderOrCore(0, 0) ? 1 : 0;
        if (inBox(0, size - 7)) return borderOrCore(0, size - 7) ? 1 : 0;
        if (inBox(size - 7, 0)) return borderOrCore(size - 7, 0) ? 1 : 0;
        return null;
    };

    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
        hash ^= seed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    const cells: { r: number; c: number }[] = [];
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            const finder = isFinder(r, c);
            if (finder === 1) {
                cells.push({ r, c });
            } else if (finder === null) {
                const bit =
                    ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * c + c)) & 1;
                if (bit === 1) {
                    cells.push({ r, c });
                }
            }
        }
    }

    return (
        <svg
            viewBox={`0 0 ${size} ${size}`}
            className="h-24 w-24 shrink-0 rounded-md bg-white p-2 text-[#111827]"
            role="img"
            aria-label={`QR code preview for ${seed}`}
        >
            {cells.map((cell) => (
                <rect
                    key={`${cell.r}-${cell.c}`}
                    x={cell.c}
                    y={cell.r}
                    width={1}
                    height={1}
                    fill="currentColor"
                />
            ))}
        </svg>
    );
}

export default function Welcome() {
    const { auth } = usePage<{
        auth: { user: { name: string; email: string } | null };
    }>().props;
    const [demoUrl, setDemoUrl] = useState('');
    const [demoResult, setDemoResult] = useState<{
        shortUrl: string;
        code: string;
        destination: string;
    } | null>(null);
    const [copied, setCopied] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const handleDemoShorten = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = demoUrl.trim();
        if (!trimmed) return;

        const code = Math.random().toString(36).substring(2, 8);
        const origin =
            typeof window !== 'undefined'
                ? window.location.origin
                : 'https://yink.in';
        const shortUrl = `${origin}/${code}`;
        setDemoResult({
            shortUrl,
            code,
            destination: trimmed.replace(/^https?:\/\//i, ''),
        });
        toast.success(
            'Sample preview generated. Sign in to save links and track clicks.',
        );
    };

    const handleCopyDemo = async () => {
        if (!demoResult) return;
        if (!(await copyToClipboard(demoResult.shortUrl))) {
            toast.error('Could not copy to clipboard.');
            return;
        }
        setCopied(true);
        toast.success('Copied to clipboard');
        setTimeout(() => setCopied(false), 2000);
    };

    const capabilities = [
        {
            icon: Zap,
            title: 'Sub-millisecond redirects',
            description:
                'Redis-cached route lookups bypass database queries so short links resolve with 302 redirects in under 10ms.',
        },
        {
            icon: Activity,
            title: 'Cookie-free website analytics',
            description:
                'Add the ~1.5 KB tracker.js script to capture live visitors, top pages, session duration, and channels without consent banners.',
        },
        {
            icon: QrCode,
            title: 'Dynamic SVG and PNG QR codes',
            description:
                'Every short link pairs with a scalable vector SVG and high-resolution PNG QR code with dedicated scan attribution.',
        },
        {
            icon: Layers,
            title: 'Tag-level campaign rollups',
            description:
                'Group related short links under shared tags to compare total clicks, top links, and audience splits in one view.',
        },
        {
            icon: BarChart3,
            title: 'Channel and UTM attribution',
            description:
                'Break down Direct, Organic Search, Social, and Referral traffic alongside utm_source and utm_campaign parameters.',
        },
        {
            icon: Globe,
            title: 'Choropleth geo and city telemetry',
            description:
                'Inspect visitor volume on an interactive world map with country counts, city rankings, device types, and browsers.',
        },
        {
            icon: Tag,
            title: 'Custom branded slugs',
            description:
                'Set readable back-half slugs with live availability checks, expiration dates, and instant active/paused toggles.',
        },
        {
            icon: ShieldCheck,
            title: 'GDPR privacy and SSRF guardrails',
            description:
                'Daily salted SHA-256 visitor hashing stores zero raw IPs, paired with strict URL validation against private networks.',
        },
        {
            icon: KeyRound,
            title: 'REST API and CSV export',
            description:
                'Automate link creation through scoped API keys with daily and monthly quotas, or export raw click logs as CSV.',
        },
    ];

    const faqs = [
        {
            question: 'What makes yink.in faster than other URL shorteners?',
            answer: 'yink.in uses Redis caching alongside Laravel Octane and FrankenPHP persistent workers. Active link metadata is read directly from memory, bypassing database round-trips to deliver instant 302 redirects.',
        },
        {
            question: 'How does cookie-free Website Analytics work on yink.in?',
            answer: 'Register a domain to get the ~1.5 KB tracker.js snippet. Paste it once into your site header or layout to capture pageviews, SPA route changes, top pages, engagement rate, session duration, acquisition channels, and active visitors without cookies.',
        },
        {
            question:
                'What is included across Link, Tag, QR, and Website Analytics?',
            answer: 'Link Analytics tracks clicks per short URL, Tag Analytics aggregates campaigns across grouped #tag links, QR Analytics measures SVG/PNG scans, and Website Analytics monitors your own domains with choropleth maps and live feeds.',
        },
        {
            question:
                'How does click, channel, and UTM attribution tracking work?',
            answer: 'Every click and pageview categorizes traffic channels (Direct, Organic Search, Social, Referral), countries, cities, devices, browsers, operating systems, languages, and UTM parameters, with full CSV export.',
        },
        {
            question:
                'Can I create custom branded short links and dynamic QR codes?',
            answer: 'Yes. Choose custom back-half slugs (such as yink.in/summer-sale) with availability checks, attach reusable campaign tags, and download vector SVG and PNG QR codes for digital or print use.',
        },
        {
            question:
                'Is visitor privacy preserved under GDPR and PECR without cookies?',
            answer: 'Yes. Neither short link redirects nor the website tracker store cross-site cookies or raw IP addresses. Incoming metadata is converted into a daily salted SHA-256 hash and respects browser Do-Not-Track headers.',
        },
        {
            question: 'Are there billing gates or paid tier restrictions?',
            answer: 'No. yink.in has no credit card forms or subscription walls. Registered accounts include short links, custom slugs, dynamic QR codes, tag analytics, and cookie-free website analytics.',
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

    const previewCode = demoResult ? demoResult.code : 'launch-26';
    const previewShort = demoResult
        ? demoResult.shortUrl.replace(/^https?:\/\//i, '')
        : 'yink.in/launch-26';
    const previewDest = demoResult
        ? demoResult.destination
        : 'acme-studio.com/autumn-release';

    const referrerPreview = [
        { label: 'Direct / QR scan', count: 642, share: 45, accent: true },
        { label: 'github.com', count: 471, share: 33, accent: false },
        { label: 'x.com', count: 315, share: 22, accent: false },
    ];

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

            <div className="flex min-h-screen flex-col bg-[var(--ink-bg)] text-[var(--ink-fg)] selection:bg-[var(--brand)] selection:text-white">
                <PublicHeader />

                <main className="flex-1">
                    {/* Hero: Centered Headline, Shorten Bar, and Value Checklist */}
                    <section className="pt-16 pb-16 md:pt-24 md:pb-24">
                        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                            <div className="animate-rise mx-auto max-w-3xl space-y-6 text-center">
                                <h1 className="text-4xl font-medium tracking-[-0.025em] text-[var(--ink-fg)] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
                                    Short links, dynamic QR codes, and
                                    cookie-free analytics
                                </h1>

                                <p className="mx-auto max-w-2xl text-base leading-7 text-[var(--ink-secondary)] sm:text-lg">
                                    Create branded short URLs, export vector QR
                                    codes, and measure traffic across links,
                                    tags, and websites without tracking cookies.
                                </p>

                                {/* Interactive Shorten Form */}
                                <div className="mx-auto max-w-2xl pt-2">
                                    <form
                                        onSubmit={handleDemoShorten}
                                        className="space-y-3 rounded-2xl border border-[var(--ink-border)] bg-[var(--ink-card)] p-2 shadow-xs dark:shadow-none"
                                    >
                                        <div className="flex flex-col gap-2 sm:flex-row">
                                            <Input
                                                type="url"
                                                placeholder="https://example.com/campaign"
                                                value={demoUrl}
                                                onChange={(e) =>
                                                    setDemoUrl(e.target.value)
                                                }
                                                className="h-11 rounded-lg border-transparent bg-[var(--ink-raised)] px-4 text-sm text-[var(--ink-fg)] placeholder:text-[var(--ink-muted)] focus-visible:border-[var(--brand)] focus-visible:ring-0"
                                                required
                                            />

                                            {auth?.user ? (
                                                <Link
                                                    href="/dashboard"
                                                    className="shrink-0"
                                                >
                                                    <Button
                                                        type="button"
                                                        className="h-11 w-full gap-2 rounded-lg bg-[var(--brand)] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)] sm:w-auto"
                                                    >
                                                        Open dashboard
                                                        <ArrowRight
                                                            className="h-4 w-4"
                                                            strokeWidth={1.5}
                                                        />
                                                    </Button>
                                                </Link>
                                            ) : (
                                                <Button
                                                    type="submit"
                                                    className="h-11 w-full shrink-0 gap-2 rounded-lg bg-[var(--brand)] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)] sm:w-auto"
                                                >
                                                    Preview short link
                                                    <ArrowRight
                                                        className="h-4 w-4"
                                                        strokeWidth={1.5}
                                                    />
                                                </Button>
                                            )}
                                        </div>

                                        {demoResult && (
                                            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ink-border)] bg-[var(--ink-raised)] px-3 py-2.5 text-left">
                                                <div className="min-w-0">
                                                    <div className="text-xs text-[var(--ink-muted)]">
                                                        Preview route
                                                    </div>
                                                    <div className="truncate font-mono text-sm font-medium text-[var(--brand-ink)]">
                                                        {demoResult.shortUrl}
                                                    </div>
                                                </div>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={handleCopyDemo}
                                                    className="h-8 shrink-0 gap-1.5 rounded-md border-[var(--ink-border)] bg-[var(--ink-card)] px-3 text-xs font-medium text-[var(--ink-fg)]"
                                                >
                                                    {copied ? (
                                                        <Check
                                                            className="h-3.5 w-3.5 text-[var(--positive)]"
                                                            strokeWidth={1.5}
                                                        />
                                                    ) : (
                                                        <Copy
                                                            className="h-3.5 w-3.5 text-[var(--ink-muted)]"
                                                            strokeWidth={1.5}
                                                        />
                                                    )}
                                                    {copied ? 'Copied' : 'Copy'}
                                                </Button>
                                            </div>
                                        )}
                                    </form>

                                    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 pt-5 text-xs text-[var(--ink-muted)]">
                                        <span className="flex items-center gap-1.5">
                                            <Check
                                                className="h-3.5 w-3.5 text-[var(--positive)]"
                                                strokeWidth={1.75}
                                            />
                                            Unlimited Short Links
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Check
                                                className="h-3.5 w-3.5 text-[var(--positive)]"
                                                strokeWidth={1.75}
                                            />
                                            Cookie-Free Website Analytics
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Check
                                                className="h-3.5 w-3.5 text-[var(--positive)]"
                                                strokeWidth={1.75}
                                            />
                                            Link, Tag &amp; QR Attribution
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Check
                                                className="h-3.5 w-3.5 text-[var(--positive)]"
                                                strokeWidth={1.75}
                                            />
                                            Free — No Credit Card Required
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Factual Platform Specs Bar */}
                    <section className="border-y border-[var(--ink-border)] bg-[var(--ink-card)]/60 py-8">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="grid grid-cols-2 gap-6 text-center md:grid-cols-4">
                                <div>
                                    <div className="font-mono text-2xl font-medium tracking-tight text-[var(--ink-fg)] tabular-nums">
                                        &lt; 10 ms
                                    </div>
                                    <div className="mt-1 text-xs text-[var(--ink-muted)]">
                                        Average Redis redirect latency
                                    </div>
                                </div>
                                <div>
                                    <div className="font-mono text-2xl font-medium tracking-tight text-[var(--ink-fg)] tabular-nums">
                                        ~1.5 KB
                                    </div>
                                    <div className="mt-1 text-xs text-[var(--ink-muted)]">
                                        Cookie-free web tracker script
                                    </div>
                                </div>
                                <div>
                                    <div className="font-mono text-2xl font-medium tracking-tight text-[var(--ink-fg)]">
                                        SVG &amp; PNG
                                    </div>
                                    <div className="mt-1 text-xs text-[var(--ink-muted)]">
                                        Vector and print QR exports
                                    </div>
                                </div>
                                <div>
                                    <div className="font-mono text-2xl font-medium tracking-tight text-[var(--ink-fg)] tabular-nums">
                                        0 cookies
                                    </div>
                                    <div className="mt-1 text-xs text-[var(--ink-muted)]">
                                        Daily salted SHA-256 hashing
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Dashboard Preview Showcase */}
                    <section className="py-14 sm:py-20">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="mx-auto mb-8 max-w-2xl space-y-3 text-center sm:mb-10">
                                <h2 className="text-2xl font-medium tracking-tight text-[var(--ink-fg)] sm:text-3xl">
                                    Connect your marketing with yink.in
                                </h2>
                                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                                    Use our URL shortener and QR code generator
                                    to create branded links and scannable codes
                                    in seconds, then track every click, scan,
                                    and pageview in yink.in.
                                </p>
                            </div>

                            {/* Live Route + QR Matrix + Telemetry Card */}
                            <div
                                className="animate-rise mx-auto max-w-4xl"
                                style={{ animationDelay: '60ms' }}
                            >
                                <div className="overflow-hidden rounded-2xl border border-[var(--ink-border)] bg-[var(--ink-card)] p-3.5 shadow-sm sm:p-5 dark:shadow-none">
                                    {/* Top Route & QR Artifact */}
                                    <div className="flex flex-col gap-4 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-raised)] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                                        <div className="min-w-0 flex-1 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                                                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--positive)]" />
                                                <span>Active route</span>
                                                <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                                                    7.4 ms
                                                </span>
                                            </div>
                                            <div className="truncate font-mono text-sm font-medium text-[var(--ink-fg)] sm:text-base">
                                                {previewShort}
                                            </div>
                                            <div className="truncate text-xs text-[var(--ink-secondary)]">
                                                → {previewDest}
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                <span className="rounded-md border border-[var(--ink-border)] bg-[var(--ink-card)] px-2 py-0.5 font-mono text-xs text-[var(--ink-secondary)]">
                                                    #autumn-release
                                                </span>
                                                <span className="rounded-md border border-[var(--ink-border)] bg-[var(--ink-card)] px-2 py-0.5 font-mono text-xs text-[var(--ink-muted)]">
                                                    SVG · PNG
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 flex-col items-center gap-1.5 self-center rounded-lg border border-[var(--ink-border)] bg-white p-2">
                                            <PreviewQrMatrix
                                                seed={previewCode}
                                            />
                                        </div>
                                    </div>

                                    {/* Telemetry Strip */}
                                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:mt-4 sm:grid-cols-3 sm:gap-3">
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-bg)] p-3 sm:block">
                                            <div>
                                                <div className="text-xs text-[var(--ink-muted)]">
                                                    Clicks (7d)
                                                </div>
                                                <div className="mt-0.5 font-mono text-lg font-medium text-[var(--ink-fg)] tabular-nums sm:mt-1 sm:text-xl">
                                                    1,428
                                                </div>
                                            </div>
                                            <div className="font-mono text-xs text-[var(--positive)] tabular-nums sm:mt-0.5">
                                                +14% vs prev 7d
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-bg)] p-3 sm:block">
                                            <div>
                                                <div className="text-xs text-[var(--ink-muted)]">
                                                    Unique visitors
                                                </div>
                                                <div className="mt-0.5 font-mono text-lg font-medium text-[var(--ink-fg)] tabular-nums sm:mt-1 sm:text-xl">
                                                    982
                                                </div>
                                            </div>
                                            <div className="font-mono text-xs text-[var(--ink-muted)] tabular-nums sm:mt-0.5">
                                                SHA-256 hashed
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-bg)] p-3 sm:block">
                                            <div>
                                                <div className="text-xs text-[var(--ink-muted)]">
                                                    QR scans
                                                </div>
                                                <div className="mt-0.5 font-mono text-lg font-medium text-[var(--ink-fg)] tabular-nums sm:mt-1 sm:text-xl">
                                                    319
                                                </div>
                                            </div>
                                            <div className="font-mono text-xs text-[var(--ink-muted)] tabular-nums sm:mt-0.5">
                                                22.3% of total
                                            </div>
                                        </div>
                                    </div>

                                    {/* Mini Trend Chart + Top Referrers */}
                                    <div className="mt-3 grid grid-cols-1 gap-3 sm:mt-4 sm:grid-cols-12 sm:gap-4">
                                        <div className="min-w-0 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-bg)] p-3.5 sm:col-span-7">
                                            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                                                <span className="font-medium text-[var(--ink-fg)]">
                                                    Click volume
                                                </span>
                                                <span className="font-mono text-[var(--ink-muted)]">
                                                    Mon – Sun
                                                </span>
                                            </div>
                                            <svg
                                                viewBox="0 0 286 96"
                                                className="h-24 w-full"
                                                role="img"
                                                aria-label="Seven day click trend chart"
                                            >
                                                <line
                                                    x1="0"
                                                    y1="24"
                                                    x2="280"
                                                    y2="24"
                                                    stroke="currentColor"
                                                    className="text-[var(--ink-border)]"
                                                    strokeDasharray="3 3"
                                                />
                                                <line
                                                    x1="0"
                                                    y1="56"
                                                    x2="280"
                                                    y2="56"
                                                    stroke="currentColor"
                                                    className="text-[var(--ink-border)]"
                                                    strokeDasharray="3 3"
                                                />
                                                <path
                                                    d="M 0 74 C 32 70, 48 48, 80 50 C 112 52, 130 30, 162 34 C 192 38, 214 14, 246 18 L 280 12 L 280 86 L 0 86 Z"
                                                    fill="var(--brand)"
                                                    fillOpacity="0.12"
                                                />
                                                <path
                                                    d="M 0 74 C 32 70, 48 48, 80 50 C 112 52, 130 30, 162 34 C 192 38, 214 14, 246 18 L 280 12"
                                                    fill="none"
                                                    stroke="var(--brand)"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                />
                                                <circle
                                                    cx="280"
                                                    cy="12"
                                                    r="3.5"
                                                    fill="var(--brand)"
                                                />
                                            </svg>
                                            <div className="mt-1 flex justify-between font-mono text-xs text-[var(--ink-muted)]">
                                                <span>Mon</span>
                                                <span>Wed</span>
                                                <span>Fri</span>
                                                <span>Sun</span>
                                            </div>
                                        </div>

                                        <div className="min-w-0 rounded-xl border border-[var(--ink-border)] bg-[var(--ink-bg)] p-3.5 sm:col-span-5">
                                            <div className="mb-3 text-xs font-medium text-[var(--ink-fg)]">
                                                Top sources
                                            </div>
                                            <div className="space-y-3">
                                                {referrerPreview.map((item) => (
                                                    <div
                                                        key={item.label}
                                                        className="space-y-1"
                                                    >
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="truncate text-[var(--ink-secondary)]">
                                                                {item.label}
                                                            </span>
                                                            <span className="font-mono text-[var(--ink-fg)] tabular-nums">
                                                                {item.count}
                                                            </span>
                                                        </div>
                                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ink-raised)]">
                                                            <div
                                                                className={
                                                                    item.accent
                                                                        ? 'h-full rounded-full bg-[var(--brand)]'
                                                                        : 'h-full rounded-full bg-[var(--ink-muted)]/50'
                                                                }
                                                                style={{
                                                                    width: `${item.share * 2}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Capabilities Specification Grid */}
                    <section className="border-t border-[var(--ink-border)] py-20">
                        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                            <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
                                <h2 className="text-2xl font-medium tracking-tight text-[var(--ink-fg)] sm:text-3xl">
                                    Built for link routing, QR publishing, and
                                    first-party telemetry
                                </h2>
                                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                                    Shorten URLs, generate print-ready QR codes,
                                    group campaigns with tags, and measure
                                    website traffic from one workspace.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 divide-y divide-[var(--ink-border)] overflow-hidden rounded-2xl border border-[var(--ink-border)] bg-[var(--ink-card)] md:grid-cols-3 md:divide-x md:divide-y">
                                {capabilities.map((cap) => {
                                    const Icon = cap.icon;
                                    return (
                                        <div
                                            key={cap.title}
                                            className="space-y-2.5 p-6 text-center"
                                        >
                                            <div className="flex items-center justify-center gap-2.5">
                                                <Icon
                                                    className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                                                    strokeWidth={1.5}
                                                />
                                                <h3 className="text-sm font-medium text-[var(--ink-fg)]">
                                                    {cap.title}
                                                </h3>
                                            </div>
                                            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                                                {cap.description}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* FAQ Section */}
                    <section className="border-t border-[var(--ink-border)] py-20">
                        <div className="mx-auto max-w-3xl px-4 sm:px-6">
                            <div className="mb-10 space-y-2 text-center">
                                <h2 className="text-2xl font-medium tracking-tight text-[var(--ink-fg)] sm:text-3xl">
                                    Frequently asked questions
                                </h2>
                                <p className="text-sm text-[var(--ink-secondary)]">
                                    Details on redirect speed, cookie-free
                                    website tracking, QR exports, and privacy.
                                </p>
                            </div>

                            <div className="divide-y divide-[var(--ink-border)] overflow-hidden rounded-2xl border border-[var(--ink-border)] bg-[var(--ink-card)]">
                                {faqs.map((faq, index) => {
                                    const isOpen = openFaq === index;
                                    return (
                                        <div key={faq.question}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setOpenFaq(
                                                        isOpen ? null : index,
                                                    )
                                                }
                                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[var(--ink-fg)] transition-colors duration-150 hover:bg-[var(--ink-raised)]/50"
                                            >
                                                <span>{faq.question}</span>
                                                <ChevronDown
                                                    className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-150 ${
                                                        isOpen
                                                            ? 'rotate-180 text-[var(--ink-fg)]'
                                                            : ''
                                                    }`}
                                                    strokeWidth={1.5}
                                                />
                                            </button>
                                            {isOpen && (
                                                <div className="px-5 pb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                                                    {faq.answer}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </section>

                    {/* Final CTA */}
                    <section className="border-t border-[var(--ink-border)] py-20">
                        <div className="mx-auto max-w-3xl space-y-5 px-4 text-center sm:px-6 lg:px-8">
                            <h2 className="text-2xl font-medium tracking-tight text-[var(--ink-fg)] sm:text-3xl">
                                Unify short links, QR codes, and website
                                analytics
                            </h2>
                            <p className="mx-auto max-w-lg text-sm text-[var(--ink-secondary)]">
                                Create an account to manage custom slugs, tag
                                campaigns, and cookie-free site telemetry.
                            </p>
                            <div className="pt-2">
                                <Link
                                    href={
                                        auth?.user ? '/dashboard' : '/register'
                                    }
                                >
                                    <Button
                                        size="lg"
                                        className="h-11 gap-2 rounded-lg bg-[var(--brand)] px-6 text-sm font-medium text-white transition-colors duration-150 hover:bg-[var(--brand-hover)]"
                                    >
                                        {auth?.user
                                            ? 'Open dashboard'
                                            : 'Create free account'}
                                        <ArrowRight
                                            className="h-4 w-4"
                                            strokeWidth={1.5}
                                        />
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </section>
                </main>

                <PublicFooter />
            </div>
        </>
    );
}
