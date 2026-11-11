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
            // Quick 3-second timeout, follow up to 3 redirects, limit response size
            $response = Http::timeout(3)
                ->connectTimeout(2)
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
     * Extract og:title, twitter:title, or <title> from HTML string using UTF-8 safe trimming.
     */
    protected static function extractMetaTitle(string $html): ?string
    {
        $patterns = [
            '/<meta[^>]+property=["\']og:title["\'][^>]+content=(["\'])(.*?)\1/is',
            '/<meta[^>]+content=(["\'])(.*?)\1[^>]+property=["\']og:title["\']/is',
            '/<meta[^>]+name=["\']twitter:title["\'][^>]+content=(["\'])(.*?)\1/is',
            '/<meta[^>]+content=(["\'])(.*?)\1[^>]+name=["\']twitter:title["\']/is',
            '/<title[^>]*>(.*?)<\/title>/is',
        ];

        foreach ($patterns as $index => $pattern) {
            if (preg_match($pattern, $html, $matches)) {
                $raw = $index < 4 ? ($matches[2] ?? '') : ($matches[1] ?? '');
                $decoded = html_entity_decode($raw, ENT_QUOTES | ENT_HTML5, 'UTF-8');
                $cleaned = preg_replace('/\s+/u', ' ', trim(strip_tags($decoded)));
                $normalized = is_string($cleaned) ? $cleaned : trim($decoded);

                if ($normalized !== '') {
                    if (function_exists('mb_scrub')) {
                        $normalized = mb_scrub($normalized, 'UTF-8');
                    }

                    return mb_substr($normalized, 0, 1000, 'UTF-8');
                }
            }
        }

        return null;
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

