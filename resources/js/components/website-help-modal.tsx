import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    BookOpen,
    Code,
    Copy,
    Check,
    ShieldCheck,
    Zap,
    CheckCircle2,
    HelpCircle,
    ExternalLink,
    Terminal,
    AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

interface WebsiteHelpModalProps {
    isOpen: boolean;
    onClose: () => void;
    appUrl?: string;
}

export function WebsiteHelpModal({
    isOpen,
    onClose,
    appUrl = 'https://yink.in',
}: WebsiteHelpModalProps) {
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<
        'html' | 'wordpress' | 'nextjs' | 'react' | 'shopify' | 'faq'
    >('html');

    const cleanUrl = appUrl.replace(/\/+$/, '');
    const scriptSrc = `${cleanUrl}/js/tracker.js`;

    const handleCopy = (code: string, key: string) => {
        void navigator.clipboard.writeText(code);
        setCopiedKey(key);
        toast.success('Snippet copied to clipboard!');
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const frameworks = [
        { id: 'html', label: 'HTML / PHP' },
        { id: 'wordpress', label: 'WordPress' },
        { id: 'nextjs', label: 'Next.js' },
        { id: 'react', label: 'React / Vite' },
        { id: 'shopify', label: 'Shopify / Webflow' },
        { id: 'faq', label: 'Privacy & FAQ' },
    ] as const;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-full max-w-[calc(100vw-2rem)] overflow-hidden p-5 sm:max-w-2xl sm:p-6">
                <DialogHeader className="pr-6 text-left">
                    <DialogTitle className="flex items-center gap-2 text-base font-bold sm:text-lg">
                        <BookOpen className="h-5 w-5 text-indigo-500" />
                        <span>Website Telemetry Integration Guide</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground sm:text-sm">
                        Learn how to embed the tracking script across different
                        frameworks, CMS platforms, and single-page apps.
                    </DialogDescription>
                </DialogHeader>

                {/* Framework Navigation Pills */}
                <div className="flex flex-wrap gap-1.5 border-b border-border/80 pb-2.5">
                    {frameworks.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setActiveTab(f.id)}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                activeTab === f.id
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="max-h-[60vh] space-y-4 overflow-y-auto py-1 pr-1 text-xs">
                    {/* HTML / PHP Tab */}
                    {activeTab === 'html' && (
                        <div className="space-y-3">
                            <p className="text-muted-foreground">
                                Paste this script snippet right before the
                                closing{' '}
                                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                                    &lt;/head&gt;
                                </code>{' '}
                                tag on your website pages:
                            </p>
                            <div className="relative rounded-lg border border-border bg-neutral-950 p-3 font-mono text-neutral-100 shadow-inner dark:bg-black/80">
                                <pre className="overflow-x-auto text-[11px] break-all whitespace-pre-wrap">
                                    {`<script defer src="${scriptSrc}" data-token="YOUR_TRACKING_TOKEN"></script>`}
                                </pre>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        handleCopy(
                                            `<script defer src="${scriptSrc}" data-token="YOUR_TRACKING_TOKEN"></script>`,
                                            'html',
                                        )
                                    }
                                    className="absolute top-2 right-2 h-6 gap-1 px-2 text-[10px]"
                                >
                                    {copiedKey === 'html' ? (
                                        <Check className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                        <Copy className="h-3 w-3" />
                                    )}
                                    Copy
                                </Button>
                            </div>
                            <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5 text-muted-foreground">
                                <strong className="text-foreground">
                                    Tip:
                                </strong>{' '}
                                The <code className="font-mono">defer</code>{' '}
                                attribute ensures the script loads
                                asynchronously without delaying initial page
                                rendering or Core Web Vitals.
                            </div>
                        </div>
                    )}

                    {/* WordPress Tab */}
                    {activeTab === 'wordpress' && (
                        <div className="space-y-3">
                            <p className="text-muted-foreground">
                                There are three easy methods to install on
                                WordPress:
                            </p>
                            <div className="space-y-2">
                                <div className="rounded-lg border border-border p-3">
                                    <h4 className="font-semibold text-foreground">
                                        Option A: Via WPCode or Header/Footer
                                        Plugin (Recommended)
                                    </h4>
                                    <p className="mt-1 text-muted-foreground">
                                        1. Install the free plugin{' '}
                                        <strong>WPCode</strong> or{' '}
                                        <strong>
                                            Insert Headers and Footers
                                        </strong>
                                        .
                                    </p>
                                    <p className="text-muted-foreground">
                                        2. Navigate to{' '}
                                        <em>Code Snippets → Header & Footer</em>
                                        .
                                    </p>
                                    <p className="text-muted-foreground">
                                        3. Paste the snippet into the{' '}
                                        <strong>Header</strong> box and save.
                                    </p>
                                </div>

                                <div className="rounded-lg border border-border p-3">
                                    <h4 className="font-semibold text-foreground">
                                        Option B: Via theme functions.php
                                    </h4>
                                    <div className="relative mt-1.5 rounded-lg border border-border bg-neutral-950 p-2.5 font-mono text-[11px] text-neutral-100">
                                        <pre className="overflow-x-auto whitespace-pre-wrap">
                                            {`add_action('wp_head', function () {
    echo '<script defer src="${scriptSrc}" data-token="YOUR_TRACKING_TOKEN"></script>';
});`}
                                        </pre>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                                handleCopy(
                                                    `add_action('wp_head', function () {\n    echo '<script defer src="${scriptSrc}" data-token="YOUR_TRACKING_TOKEN"></script>';\n});`,
                                                    'wp',
                                                )
                                            }
                                            className="absolute top-2 right-2 h-6 gap-1 px-2 text-[10px]"
                                        >
                                            {copiedKey === 'wp' ? (
                                                <Check className="h-3 w-3 text-emerald-500" />
                                            ) : (
                                                <Copy className="h-3 w-3" />
                                            )}
                                            Copy
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Next.js Tab */}
                    {activeTab === 'nextjs' && (
                        <div className="space-y-3">
                            <p className="text-muted-foreground">
                                In Next.js (App Router), add the script to your
                                root layout{' '}
                                <code className="font-mono text-foreground">
                                    app/layout.tsx
                                </code>
                                :
                            </p>
                            <div className="relative rounded-lg border border-border bg-neutral-950 p-3 font-mono text-neutral-100 shadow-inner dark:bg-black/80">
                                <pre className="overflow-x-auto text-[11px] break-all whitespace-pre-wrap">
                                    {`import Script from 'next/script';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <Script
          strategy="afterInteractive"
          src="${scriptSrc}"
          data-token="YOUR_TRACKING_TOKEN"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}`}
                                </pre>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        handleCopy(
                                            `import Script from 'next/script';\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang="en">\n      <head>\n        <Script\n          strategy="afterInteractive"\n          src="${scriptSrc}"\n          data-token="YOUR_TRACKING_TOKEN"\n        />\n      </head>\n      <body>{children}</body>\n    </html>\n  );\n}`,
                                            'next',
                                        )
                                    }
                                    className="absolute top-2 right-2 h-6 gap-1 px-2 text-[10px]"
                                >
                                    {copiedKey === 'next' ? (
                                        <Check className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                        <Copy className="h-3 w-3" />
                                    )}
                                    Copy
                                </Button>
                            </div>
                            <p className="text-muted-foreground">
                                Client-side page navigation (Soft navigations)
                                are tracked automatically via monkey-patched{' '}
                                <code className="font-mono">
                                    history.pushState
                                </code>
                                .
                            </p>
                        </div>
                    )}

                    {/* React / SPA Tab */}
                    {activeTab === 'react' && (
                        <div className="space-y-3">
                            <p className="text-muted-foreground">
                                For Vite, Create React App, or Astro SPAs,
                                simply add the tag inside{' '}
                                <code className="font-mono text-foreground">
                                    index.html
                                </code>{' '}
                                inside the{' '}
                                <code className="font-mono">&lt;head&gt;</code>:
                            </p>
                            <div className="relative rounded-lg border border-border bg-neutral-950 p-3 font-mono text-neutral-100 shadow-inner dark:bg-black/80">
                                <pre className="overflow-x-auto text-[11px] break-all whitespace-pre-wrap">
                                    {`<!-- In index.html -->
<head>
  <script defer src="${scriptSrc}" data-token="YOUR_TRACKING_TOKEN"></script>
</head>`}
                                </pre>
                            </div>
                            <p className="text-muted-foreground">
                                The tracker automatically catches React Router
                                navigation events without requiring any custom
                                route listeners.
                            </p>
                        </div>
                    )}

                    {/* Shopify / Webflow Tab */}
                    {activeTab === 'shopify' && (
                        <div className="space-y-3">
                            <div className="rounded-lg border border-border p-3">
                                <h4 className="font-semibold text-foreground">
                                    Shopify
                                </h4>
                                <p className="mt-1 text-muted-foreground">
                                    1. Go to <em>Online Store → Themes</em>.
                                </p>
                                <p className="text-muted-foreground">
                                    2. Click <em>Actions → Edit code</em>.
                                </p>
                                <p className="text-muted-foreground">
                                    3. Open{' '}
                                    <code className="font-mono">
                                        theme.liquid
                                    </code>{' '}
                                    and paste the snippet right before{' '}
                                    <code className="font-mono">
                                        &lt;/head&gt;
                                    </code>
                                    .
                                </p>
                            </div>

                            <div className="rounded-lg border border-border p-3">
                                <h4 className="font-semibold text-foreground">
                                    Webflow
                                </h4>
                                <p className="mt-1 text-muted-foreground">
                                    1. Open{' '}
                                    <em>Project Settings → Custom Code</em>.
                                </p>
                                <p className="text-muted-foreground">
                                    2. Paste the snippet into the{' '}
                                    <strong>Head Code</strong> field and hit{' '}
                                    <strong>Save & Publish</strong>.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* FAQ & Compliance Tab */}
                    {activeTab === 'faq' && (
                        <div className="space-y-2.5">
                            <div className="rounded-lg border border-border p-3">
                                <h4 className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                                    <span>Do I need a Cookie Banner?</span>
                                </h4>
                                <p className="mt-1 text-muted-foreground">
                                    No. The telemetry system stores zero
                                    persistent client cookies or localStorage
                                    identifiers. Sessions are computed using a
                                    daily-rotating salted SHA-256 hash that
                                    cannot be used to cross-track users or
                                    re-identify individuals.
                                </p>
                            </div>

                            <div className="rounded-lg border border-border p-3">
                                <h4 className="flex items-center gap-1.5 font-semibold text-foreground">
                                    <AlertCircle className="h-4 w-4 text-amber-500" />
                                    <span>
                                        Why are pageviews not showing from
                                        localhost?
                                    </span>
                                </h4>
                                <p className="mt-1 text-muted-foreground">
                                    By default, hits from{' '}
                                    <code className="font-mono">localhost</code>
                                    ,{' '}
                                    <code className="font-mono">127.0.0.1</code>
                                    , and{' '}
                                    <code className="font-mono">*.local</code>{' '}
                                    are ignored to avoid skewing real user
                                    metrics. To test on localhost, append{' '}
                                    <code className="font-mono">
                                        ?yink_debug=1
                                    </code>{' '}
                                    to your browser URL.
                                </p>
                            </div>

                            <div className="rounded-lg border border-border p-3">
                                <h4 className="flex items-center gap-1.5 font-medium text-foreground">
                                    <Zap
                                        className="h-4 w-4 text-muted-foreground"
                                        strokeWidth={1.5}
                                    />
                                    <span>Core Web Vitals impact</span>
                                </h4>
                                <p className="mt-1 text-muted-foreground">
                                    The tracker script is ~1.2 KB, uses{' '}
                                    <code className="font-mono">
                                        navigator.sendBeacon
                                    </code>{' '}
                                    for asynchronous transmission, and has zero
                                    impact on Google PageSpeed Insights scores.
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
