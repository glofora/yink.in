<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const stored = localStorage.getItem('appearance');
                const appearance = stored || '{{ $appearance ?? "system" }}';
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                const isDark = appearance === 'dark' || (appearance === 'system' && prefersDark);

                document.documentElement.classList.toggle('dark', isDark);
                document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: #fafafa;
            }

            html.dark {
                background-color: #141415;
            }
        </style>

        <meta name="description" content="yink.in is an all-in-one URL shortener, dynamic QR code engine, privacy-first website analytics, and marketing intelligence platform. Track every link click, tag campaign, QR scan, and website pageview in real time without cookies.">
        <meta name="keywords" content="url shortener, website analytics, cookie-free analytics, privacy-first web analytics, link management platform, tag analytics, custom branded links, dynamic qr codes, link click analytics, utm campaign tracking, google analytics alternative, marketing attribution">
        <meta name="author" content="yink.in">
        <meta name="robots" content="index, follow">
        <link rel="canonical" href="{{ url('/') }}">

        <!-- PWA Web App Manifest & Mobile Capability -->
        <link rel="manifest" href="/manifest.json">
        <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)">
        <meta name="theme-color" content="#141415" media="(prefers-color-scheme: dark)">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="yink.in">
        <meta name="application-name" content="yink.in">
        <meta name="msapplication-TileColor" content="#4f46e5">

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192x192.png">
        <link rel="apple-touch-icon" sizes="512x512" href="/icons/icon-512x512.png">

        <!-- Open Graph / Facebook -->
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="{{ config('app.name', 'yinkin') }}">
        <meta property="og:url" content="{{ url('/') }}">
        <meta property="og:title" content="{{ config('app.name', 'yinkin') }} — URL Shortener, Website Analytics & Marketing Intelligence">
        <meta property="og:description" content="Shorten URLs, generate dynamic QR codes, and monitor websites with lightweight, cookie-free web, link, and tag analytics.">
        <meta property="og:image" content="{{ asset('og-image.png') }}">

        <!-- Twitter -->
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:url" content="{{ url('/') }}">
        <meta name="twitter:title" content="{{ config('app.name', 'yinkin') }} — URL Shortener, Website Analytics & Marketing Intelligence">
        <meta name="twitter:description" content="Shorten URLs, generate dynamic QR codes, and monitor websites with lightweight, cookie-free web, link, and tag analytics.">
        <meta name="twitter:image" content="{{ asset('og-image.png') }}">

        <!-- Structured Data (JSON-LD) for Search Engines -->
        <script type="application/ld+json">
        {!! json_encode([
            '@context' => 'https://schema.org',
            '@type' => 'SoftwareApplication',
            'name' => config('app.name', 'yinkin'),
            'operatingSystem' => 'All',
            'applicationCategory' => 'BusinessApplication',
            'description' => 'High-performance link management and cookie-free website analytics platform with instant QR codes, tag campaign intelligence, UTM attribution, geo heatmaps, and real-time telemetry.',
            'featureList' => [
                'Sub-millisecond Redis URL Shortening',
                'Privacy-First Cookie-Free Website Analytics',
                'Link & UTM Marketing Attribution Analytics',
                'Tag-Level Multi-Link Campaign Analytics',
                'Dynamic SVG & PNG QR Codes',
                'Google Analytics-Style Choropleth Geo Maps',
                'Full CSV Telemetry Exports',
            ],
            'offers' => [
                '@type' => 'Offer',
                'price' => '0',
                'priceCurrency' => 'USD',
            ],
        ], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) !!}
        </script>

        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=jetbrains-mono:400,500" rel="stylesheet" />
        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Laravel') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
