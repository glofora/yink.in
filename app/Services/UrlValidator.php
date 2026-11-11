<?php

namespace App\Services;

class UrlValidator
{
    public const RESERVED_SLUGS = [
        'login',
        'register',
        'dashboard',
        'analytics',
        'settings',
        'horizon',
        'api',
        'admin',
        'logout',
        'password',
        'links',
        'home',
        'profile',
        'telescope',
        'health',
        'status',
        'up',
        'privacy',
        'privacy-policy',
        'terms',
        'terms-and-conditions',
        'qr-codes',
        'websites',
        'tracker',
    ];

    /**
     * Determine if a custom slug is reserved.
     */
    public static function isReservedSlug(string $slug): bool
    {
        return in_array(strtolower(trim($slug)), self::RESERVED_SLUGS, true);
    }

    /**
     * Validate whether a URL is safe and does not target private / loopback / metadata networks.
     */
    public static function isSafeUrl(string $url): bool
    {
        $parts = parse_url($url);

        if (! isset($parts['scheme'], $parts['host'])) {
            return false;
        }

        if (! in_array(strtolower($parts['scheme']), ['http', 'https'], true)) {
            return false;
        }

        $host = strtolower($parts['host']);

        // Check obvious loopback or private hostnames
        if ($host === 'localhost' || str_ends_with($host, '.localhost') || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
            return false;
        }

        // Check if host is raw IP or resolves to private IP
        $ips = [];
        if (filter_var($host, FILTER_VALIDATE_IP)) {
            $ips[] = $host;
        } else {
            // Resolve host DNS (with timeout protection via dns_get_record or gethostbynamel)
            $resolved = @gethostbynamel($host);
            if (is_array($resolved)) {
                $ips = $resolved;
            }
        }

        foreach ($ips as $ip) {
            if (self::isPrivateOrReservedIp($ip)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Check if an IP address belongs to private, loopback, or cloud metadata ranges.
     */
    public static function isPrivateOrReservedIp(string $ip): bool
    {
        // FILTER_FLAG_NO_PRIV_RANGE: Fails on RFC 1918 (10/8, 172.16/12, 192.168/16) and IPv6 private
        // FILTER_FLAG_NO_RES_RANGE: Fails on loopback (127.0.0.0/8), link-local (169.254.0.0/16), etc.
        $validPublic = filter_var(
            $ip,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_IPV4 | FILTER_FLAG_IPV6 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        );

        if ($validPublic === false) {
            return true;
        }

        // Explicit safeguard for AWS / GCP / Azure link-local metadata (169.254.169.254)
        if ($ip === '169.254.169.254' || str_starts_with($ip, '169.254.')) {
            return true;
        }

        return false;
    }
}
