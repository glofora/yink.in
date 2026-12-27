<?php

namespace App\Jobs;

use App\Models\Click;
use App\Models\Link;
use GeoIp2\Database\Reader;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Jenssegers\Agent\Agent;
use Stevebauman\Location\Facades\Location;
use Throwable;

class ProcessClickJob implements ShouldQueue
{
    use Queueable;

    /**
     * The payload containing click metadata.
     *
     * @param array{
     *     link_id: int,
     *     ip: string|null,
     *     user_agent: string|null,
     *     referrer: string|null,
     *     accept_language?: string|null,
     *     query_params?: array<array-key, mixed>|null,
     *     screen_resolution?: string|null,
     *     clicked_at?: string,
     * } $payload
     */
    public function __construct(public array $payload)
    {
        $this->onQueue('clicks');
    }

    private static function agentLabel(string|bool $value): ?string
    {
        return is_string($value) && $value !== '' ? $value : null;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $linkId = $this->payload['link_id'];
        if (! $linkId) {
            return;
        }

        $link = Link::find($linkId);
        if (! $link) {
            return;
        }

        $userAgent = $this->payload['user_agent'] ?? '';
        $agent = new Agent;
        if ($userAgent) {
            $agent->setUserAgent($userAgent);
        }

        // Determine device type
        $deviceType = 'desktop';
        if ($agent->isRobot()) {
            $deviceType = 'bot';
        } elseif ($agent->isTablet()) {
            $deviceType = 'tablet';
        } elseif ($agent->isMobile()) {
            $deviceType = 'mobile';
        }

        $browser = self::agentLabel($agent->browser());
        $browserVersion = $browser ? ($agent->version($browser) ?: null) : null;
        $os = self::agentLabel($agent->platform());
        $osVersion = $os ? ($agent->version($os) ?: null) : null;
        $deviceBrand = self::agentLabel($agent->device());
        if ($deviceBrand !== null && strtolower($deviceBrand) === 'webkit') {
            $deviceBrand = null;
        }

        // Salted SHA-256 hash of IP
        $rawIp = $this->payload['ip'] ?? '127.0.0.1';
        $salt = config('app.key') ?: 'yinkin-salt-key';
        $ipHash = hash_hmac('sha256', $rawIp, $salt);

        // Parse root referrer domain & classify channel
        $referrer = $this->payload['referrer'] ?? null;
        $referrerDomain = self::extractRootDomain($referrer);
        $channel = self::classifyChannel($referrerDomain);

        // UTM campaign parameters
        $utm = self::extractUtmParams($this->payload['query_params'] ?? [], $referrer);

        // Language resolution
        $langInfo = self::parseAcceptLanguage($this->payload['accept_language'] ?? null);

        // Resolve GeoIP location (country, region, city)
        $geo = $this->resolveGeoLocation($rawIp);

        // Screen resolution
        $screenResolution = $this->payload['screen_resolution'] ?? null;
        if (! empty($screenResolution)) {
            $screenResolution = substr(preg_replace('/[^0-9xX]/', '', (string) $screenResolution), 0, 30);
        }

        // Record the click
        Click::create([
            'link_id' => $link->id,
            'ip_hash' => $ipHash,
            'referrer' => $referrer ? substr($referrer, 0, 500) : null,
            'referrer_domain' => $referrerDomain ? substr($referrerDomain, 0, 150) : null,
            'channel' => $channel,
            'utm_source' => $utm['utm_source'] ? substr($utm['utm_source'], 0, 100) : null,
            'utm_medium' => $utm['utm_medium'] ? substr($utm['utm_medium'], 0, 100) : null,
            'utm_campaign' => $utm['utm_campaign'] ? substr($utm['utm_campaign'], 0, 100) : null,
            'utm_term' => $utm['utm_term'] ? substr($utm['utm_term'], 0, 100) : null,
            'utm_content' => $utm['utm_content'] ? substr($utm['utm_content'], 0, 100) : null,
            'country_code' => $geo['country_code'] ?: 'XX',
            'country_name' => $geo['country_name'] ?: null,
            'region' => $geo['region'] ?: null,
            'city' => $geo['city'] ?: null,
            'language' => $langInfo['code'] ? substr($langInfo['code'], 0, 20) : null,
            'language_name' => $langInfo['name'] ? substr($langInfo['name'], 0, 60) : null,
            'device_type' => $deviceType,
            'device_brand' => $deviceBrand ? substr($deviceBrand, 0, 60) : null,
            'browser' => $browser ? substr($browser, 0, 50) : null,
            'browser_version' => $browserVersion ? substr((string) $browserVersion, 0, 30) : null,
            'os' => $os ? substr($os, 0, 50) : null,
            'os_version' => $osVersion ? substr((string) $osVersion, 0, 30) : null,
            'screen_resolution' => $screenResolution ?: null,
            'clicked_at' => $this->payload['clicked_at'] ?? now()->toDateTimeString(),
        ]);

        // Directly increment total_clicks counter
        $link->increment('total_clicks');
    }

    /**
     * Resolve Geo-IP information using local MaxMind reader or Location facade.
     *
     * @return array{country_code: string, country_name: string|null, region: string|null, city: string|null}
     */
    protected function resolveGeoLocation(string $ip): array
    {
        $result = [
            'country_code' => 'XX',
            'country_name' => null,
            'region' => null,
            'city' => null,
        ];

        // For local loopback / private IPs during development, provide realistic testing geo data
        if (in_array($ip, ['127.0.0.1', '::1', 'localhost'], true) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
            return [
                'country_code' => 'IN',
                'country_name' => 'India',
                'region' => 'Karnataka',
                'city' => 'Bengaluru',
            ];
        }

        // 1. Try local MaxMind MMDB reader directly if file exists
        $mmdbPath = config('location.maxmind.local.path', database_path('maxmind/GeoLite2-City.mmdb'));
        if (file_exists($mmdbPath)) {
            try {
                $reader = new Reader($mmdbPath);
                $record = $reader->city($ip);

                $result['country_code'] = $record->country->isoCode ?: 'XX';
                $result['country_name'] = $record->country->name ?: null;
                $result['region'] = $record->mostSpecificSubdivision->name ?: null;
                $result['city'] = $record->city->name ?: null;

                return $result;
            } catch (Throwable) {
                // Fall back below
            }
        }

        // 2. Try stevebauman/location
        try {
            $location = Location::get($ip);
            if ($location && ! empty($location->countryCode)) {
                $result['country_code'] = strtoupper((string) $location->countryCode);
                $result['country_name'] = $location->countryName ?: null;
                $result['region'] = $location->regionName ?: null;
                $result['city'] = $location->cityName ?: null;

                return $result;
            }
        } catch (Throwable) {
            // Keep default
        }

        return $result;
    }

    /**
     * Parse Accept-Language header into language code and readable name.
     *
     * @return array{code: string|null, name: string|null}
     */
    public static function parseAcceptLanguage(?string $header): array
    {
        if (empty($header)) {
            return ['code' => null, 'name' => null];
        }

        // e.g. "en-US,en;q=0.9,hi;q=0.8" -> "en-US"
        $parts = explode(',', $header);
        $primary = trim(explode(';', $parts[0])[0]);

        if (empty($primary)) {
            return ['code' => null, 'name' => null];
        }

        $base = strtolower(explode('-', $primary)[0]);
        $languageNames = [
            'en' => 'English',
            'hi' => 'Hindi',
            'es' => 'Spanish',
            'fr' => 'French',
            'de' => 'German',
            'zh' => 'Chinese',
            'ja' => 'Japanese',
            'pt' => 'Portuguese',
            'ar' => 'Arabic',
            'ru' => 'Russian',
            'it' => 'Italian',
            'ko' => 'Korean',
            'nl' => 'Dutch',
            'tr' => 'Turkish',
            'pl' => 'Polish',
            'vi' => 'Vietnamese',
            'id' => 'Indonesian',
            'bn' => 'Bengali',
            'ta' => 'Tamil',
            'te' => 'Telugu',
            'mr' => 'Marathi',
            'ur' => 'Urdu',
        ];

        $name = $languageNames[$base] ?? strtoupper($base);
        if (str_contains($primary, '-')) {
            $regionCode = strtoupper(explode('-', $primary)[1]);
            $name .= " ({$regionCode})";
        }

        return [
            'code' => $primary,
            'name' => $name,
        ];
    }

    /**
     * Classify referrer domain into marketing channels.
     */
    public static function classifyChannel(?string $domain): string
    {
        if (empty($domain)) {
            return 'Direct';
        }

        $domain = strtolower($domain);

        // Social platforms
        $social = [
            'twitter.com', 'x.com', 't.co', 'facebook.com', 'instagram.com',
            'linkedin.com', 'lnkd.in', 'youtube.com', 'youtu.be', 'tiktok.com',
            'reddit.com', 'pinterest.com', 'threads.net', 'bsky.app', 'whatsapp.com',
            'telegram.org', 'discord.com',
        ];
        foreach ($social as $item) {
            if ($domain === $item || str_ends_with($domain, '.'.$item)) {
                return 'Social';
            }
        }

        // Search engines
        $search = [
            'google.com', 'google.', 'bing.com', 'yahoo.com', 'duckduckgo.com',
            'baidu.com', 'yandex.com', 'ecosia.org', 'ask.com',
        ];
        foreach ($search as $item) {
            if (str_contains($domain, $item)) {
                return 'Search';
            }
        }

        // Email web clients
        $email = [
            'mail.google.com', 'outlook.live.com', 'mail.yahoo.com', 'proton.me',
        ];
        foreach ($email as $item) {
            if ($domain === $item || str_ends_with($domain, '.'.$item)) {
                return 'Email';
            }
        }

        return 'Referral';
    }

    /**
     * Extract UTM marketing campaign parameters from query array or referrer URL.
     *
     * @param  array<array-key, mixed>  $query
     * @return array{utm_source: string|null, utm_medium: string|null, utm_campaign: string|null, utm_term: string|null, utm_content: string|null}
     */
    public static function extractUtmParams(array $query, ?string $referrer): array
    {
        $utm = [
            'utm_source' => is_string($query['utm_source'] ?? null) ? $query['utm_source'] : null,
            'utm_medium' => is_string($query['utm_medium'] ?? null) ? $query['utm_medium'] : null,
            'utm_campaign' => is_string($query['utm_campaign'] ?? null) ? $query['utm_campaign'] : null,
            'utm_term' => is_string($query['utm_term'] ?? null) ? $query['utm_term'] : null,
            'utm_content' => is_string($query['utm_content'] ?? null) ? $query['utm_content'] : null,
        ];

        // If not in query, check if present in referrer query
        if (! empty($referrer) && (! $utm['utm_source'] || ! $utm['utm_campaign'])) {
            $refQuery = parse_url($referrer, PHP_URL_QUERY);
            if ($refQuery) {
                parse_str($refQuery, $refParams);
                foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as $key) {
                    if (empty($utm[$key]) && ! empty($refParams[$key])) {
                        $utm[$key] = is_string($refParams[$key]) ? $refParams[$key] : null;
                    }
                }
            }
        }

        return $utm;
    }

    /**
     * Extract root domain from URL (e.g., https://l.facebook.com/... -> facebook.com).
     */
    public static function extractRootDomain(?string $url): ?string
    {
        if (empty($url)) {
            return null;
        }

        $host = parse_url($url, PHP_URL_HOST);
        if (! $host) {
            $host = parse_url('http://'.$url, PHP_URL_HOST);
        }

        if (! $host) {
            return null;
        }

        $host = strtolower(trim($host));
        $host = preg_replace('/^www\./', '', $host);

        $parts = explode('.', $host);
        $count = count($parts);
        if ($count <= 2) {
            return $host;
        }

        $secondLast = $parts[$count - 2];
        $knownCompound = ['co', 'com', 'org', 'net', 'edu', 'gov', 'ac'];
        if (in_array($secondLast, $knownCompound, true) && strlen($parts[$count - 1]) === 2) {
            return $parts[$count - 3].'.'.$parts[$count - 2].'.'.$parts[$count - 1];
        }

        return $parts[$count - 2].'.'.$parts[$count - 1];
    }
}
