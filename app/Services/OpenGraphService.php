<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Throwable;

class OpenGraphService
{
    /**
     * Extract Open Graph metadata (og:image and title) from a destination URL.
     *
     * @return array{image: ?string, title: ?string}
     */
    public static function extractMetadata(string $url): array
    {
        $result = [
            'image' => null,
            'title' => null,
        ];

        if (! UrlValidator::isSafeUrl($url)) {
            return $result;
        }

        try {
            // 6-second timeout so slower news/WordPress sites still return full metadata
            $response = Http::timeout(6)
                ->connectTimeout(3)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
                    'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                    'Accept-Language' => 'en-US,en;q=0.9',
                ])
                ->get($url);

            if (! $response->successful()) {
                return $result;
            }

            $contentType = (string) $response->header('Content-Type');
            if ($contentType !== '' && ! str_contains(strtolower($contentType), 'text/html')) {
                return $result;
            }

            // Examine up to 256KB of HTML so meta tags after inline <head> assets are included
            $html = substr($response->body(), 0, 262144);

            // 1. Extract og:image or twitter:image
            $image = self::extractMetaImage($html, $url);
            if ($image && UrlValidator::isSafeUrl($image)) {
                $result['image'] = $image;
            }

            // 2. Extract og:title or HTML <title>
            $title = self::extractMetaTitle($html);
            if ($title) {
                $result['title'] = $title;
            }
        } catch (Throwable) {
            // Fail silently so short link creation is never blocked
        }

        return $result;
    }

    /**
     * Extract og:image, twitter:image, or rel="image_src" from HTML string.
     */
    protected static function extractMetaImage(string $html, string $baseUrl): ?string
    {
        $patterns = [
            '/<meta[^>]+property=["\']og:image(?::url)?["\'][^>]+content=["\']([^"\']+)["\']/i',
            '/<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image(?::url)?["\']/i',
            '/<meta[^>]+name=["\']twitter:image(?::src)?["\'][^>]+content=["\']([^"\']+)["\']/i',
            '/<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image(?::src)?["\']/i',
            '/<link[^>]+rel=["\'](?:image_src|shortcut icon|icon)["\'][^>]+href=["\']([^"\']+)["\']/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $html, $matches)) {
                $rawUrl = trim(html_entity_decode($matches[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
                if ($rawUrl === '' || str_starts_with($rawUrl, 'data:')) {
                    continue;
                }
                $resolved = self::resolveRelativeUrl($rawUrl, $baseUrl);
                if ($resolved && filter_var($resolved, FILTER_VALIDATE_URL)) {
                    return substr($resolved, 0, 2048);
                }
            }
        }

        return null;
    }

    /**
     * Extract the fullest available title from og:title, twitter:title, JSON-LD headline, <h1>, or <title>.
     */
    protected static function extractMetaTitle(string $html): ?string
    {
        $ogTitle = self::matchTitlePatterns($html, [
            '/<meta[^>]+property=["\']og:title["\'][^>]+content=(["\'])(.*?)\1/is',
            '/<meta[^>]+content=(["\'])(.*?)\1[^>]+property=["\']og:title["\']/is',
        ], 2);

        $twitterTitle = self::matchTitlePatterns($html, [
            '/<meta[^>]+name=["\']twitter:title["\'][^>]+content=(["\'])(.*?)\1/is',
            '/<meta[^>]+content=(["\'])(.*?)\1[^>]+name=["\']twitter:title["\']/is',
        ], 2);

        $metaTitle = self::matchTitlePatterns($html, [
            '/<meta[^>]+name=["\']title["\'][^>]+content=(["\'])(.*?)\1/is',
            '/<meta[^>]+content=(["\'])(.*?)\1[^>]+name=["\']title["\']/is',
        ], 2);

        $htmlTitle = self::matchTitlePatterns($html, [
            '/<title[^>]*>(.*?)<\/title>/is',
        ], 1);

        $h1Title = self::matchTitlePatterns($html, [
            '/<h1[^>]*>(.*?)<\/h1>/is',
        ], 1);

        $jsonLdHeadline = self::extractJsonLdHeadline($html);

        $fullerAlternatives = array_values(array_filter([
            $twitterTitle,
            $metaTitle,
            $jsonLdHeadline,
            $h1Title,
            $htmlTitle,
        ]));

        // Prefer og:title when intact, but fall back to complete candidates if og:title was truncated upstream
        $primaryCandidates = array_values(array_filter([
            $ogTitle,
            $twitterTitle,
            $metaTitle,
            $jsonLdHeadline,
        ]));

        foreach ($primaryCandidates as $candidate) {
            if (! self::isLikelyTruncatedTitle($candidate, $fullerAlternatives)) {
                return self::finalizeTitle($candidate);
            }
        }

        // If every primary meta tag was truncated, prefer a fuller <h1> (clean headline) or <title>
        $basePrefixSource = $primaryCandidates[0] ?? null;
        if ($basePrefixSource !== null) {
            foreach ([$h1Title, $htmlTitle] as $fallback) {
                if ($fallback !== null && self::extendsTruncatedPrefix($basePrefixSource, $fallback)) {
                    return self::finalizeTitle($fallback);
                }
            }
        }

        $finalFallback = $htmlTitle ?? $h1Title ?? $primaryCandidates[0] ?? null;

        return $finalFallback !== null ? self::finalizeTitle($finalFallback) : null;
    }

    /**
     * Match and normalize the first non-empty title from regex patterns.
     *
     * @param  array<int, string>  $patterns
     */
    protected static function matchTitlePatterns(string $html, array $patterns, int $captureGroup): ?string
    {
        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $html, $matches)) {
                $normalized = self::normalizeRawTitle($matches[$captureGroup] ?? '');
                if ($normalized !== '') {
                    return $normalized;
                }
            }
        }

        return null;
    }

    /**
     * Extract a headline from embedded JSON-LD structured data when present.
     */
    protected static function extractJsonLdHeadline(string $html): ?string
    {
        if (! preg_match_all('/<script[^>]+type=["\']application\/ld\+json["\'][^>]*>(.*?)<\/script>/is', $html, $scripts)) {
            return null;
        }

        foreach ($scripts[1] as $rawJson) {
            $decoded = json_decode(trim($rawJson), true);
            if (! is_array($decoded)) {
                continue;
            }

            $headline = self::findHeadlineInJsonLd($decoded);
            if ($headline !== null) {
                $normalized = self::normalizeRawTitle($headline);
                if ($normalized !== '') {
                    return $normalized;
                }
            }
        }

        return null;
    }

    /**
     * Recursively look up a headline string inside decoded JSON-LD data.
     *
     * @param  array<mixed>  $node
     */
    protected static function findHeadlineInJsonLd(array $node): ?string
    {
        if (isset($node['headline']) && is_string($node['headline'])) {
            return $node['headline'];
        }

        foreach ($node as $value) {
            if (is_array($value)) {
                $found = self::findHeadlineInJsonLd($value);
                if ($found !== null) {
                    return $found;
                }
            }
        }

        return null;
    }

    protected static function normalizeRawTitle(string $raw): string
    {
        if (function_exists('mb_scrub')) {
            $raw = mb_scrub($raw, 'UTF-8');
        }

        $decoded = html_entity_decode($raw, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $cleaned = preg_replace('/\s+/u', ' ', trim(strip_tags($decoded)));

        return is_string($cleaned) ? $cleaned : trim($decoded);
    }

    /**
     * Detect upstream byte-cut replacement characters, trailing ellipses, or truncated prefixes.
     *
     * @param  array<int, string>  $otherCandidates
     */
    protected static function isLikelyTruncatedTitle(string $candidate, array $otherCandidates): bool
    {
        if (str_contains($candidate, "\u{FFFD}") || preg_match('/(?:\.{2,}|…)$/u', $candidate) === 1) {
            return true;
        }

        foreach ($otherCandidates as $other) {
            if ($other !== $candidate && self::extendsTruncatedPrefix($candidate, $other)) {
                return true;
            }
        }

        return false;
    }

    protected static function extendsTruncatedPrefix(string $short, string $longer): bool
    {
        $cleanShort = rtrim(str_replace("\u{FFFD}", '', $short), ".… \t\n\r\0\x0B");
        $shortLen = mb_strlen($cleanShort, 'UTF-8');
        $longerLen = mb_strlen($longer, 'UTF-8');

        if ($shortLen < 12 || $longerLen <= $shortLen + 2) {
            return false;
        }

        // Exact headline followed only by a site-name separator (" - Site", " | Site") is NOT truncated
        if (str_starts_with($longer, $cleanShort)) {
            $suffix = mb_substr($longer, $shortLen, null, 'UTF-8');
            if (preg_match('/^\s*(?:-|–|—|\||·|::)\s+\S/u', $suffix) === 1) {
                return false;
            }
        }

        // Ignore trailing broken grapheme/cluster at cut boundary (e.g. partial Malayalam vowel sign)
        $prefixLen = max(10, (int) floor($shortLen * 0.75));
        $prefix = mb_substr($cleanShort, 0, $prefixLen, 'UTF-8');

        return str_starts_with($longer, $prefix);
    }

    protected static function finalizeTitle(string $title): string
    {
        if (function_exists('mb_scrub')) {
            $title = mb_scrub($title, 'UTF-8');
        }

        return mb_substr(trim($title), 0, 1000, 'UTF-8');
    }

    /**
     * Resolve a potentially relative image URL against the base URL.
     */
    protected static function resolveRelativeUrl(string $url, string $baseUrl): ?string
    {
        if (str_starts_with($url, '//')) {
            $scheme = parse_url($baseUrl, PHP_URL_SCHEME) ?: 'https';

            return "{$scheme}:{$url}";
        }

        if (str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
            return $url;
        }

        $baseParts = parse_url($baseUrl);
        if (! isset($baseParts['host'])) {
            return null;
        }

        $scheme = $baseParts['scheme'] ?? 'https';
        $host = $baseParts['host'];
        $port = isset($baseParts['port']) ? ":{$baseParts['port']}" : '';
        $root = "{$scheme}://{$host}{$port}";

        if (str_starts_with($url, '/')) {
            return "{$root}{$url}";
        }

        $path = $baseParts['path'] ?? '/';
        $dir = rtrim(dirname($path), '/\\');

        return "{$root}{$dir}/{$url}";
    }
}
