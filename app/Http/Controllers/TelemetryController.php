<?php

namespace App\Http\Controllers;

use App\Models\TrackedWebsite;
use App\Models\WebsitePageview;
use GeoIp2\Database\Reader;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Jenssegers\Agent\Agent;
use Stevebauman\Location\Facades\Location;
use Throwable;

class TelemetryController extends Controller
{
    /**
     * Handle preflight OPTIONS request for telemetry beacons.
     */
    public function handleOptions(): Response
    {
        return response('', 204, $this->corsHeaders());
    }

    /**
     * Ingest client telemetry pageview beacon.
     */
    public function collect(Request $request): Response|JsonResponse
    {
        // Support payload delivered via JSON, form data, or raw text blob (sendBeacon)
        $raw = $request->getContent();
        $data = $request->all();

        if (empty($data) && ! empty($raw)) {
            $decoded = json_decode($raw, true);
            if (is_array($decoded)) {
                $data = $decoded;
            }
        }

        $token = (string) ($data['token'] ?? '');
        if (empty($token)) {
            return response()->json(['error' => 'Missing tracking token'], 400, $this->corsHeaders());
        }

        // Validate tracked website
        $website = TrackedWebsite::where('tracking_token', $token)
            ->where('is_active', true)
            ->first();

        if (! $website) {
            return response()->json(['error' => 'Invalid or inactive tracking token'], 404, $this->corsHeaders());
        }

        // Extract client IP and User-Agent
        $ip = $request->ip() ?: '127.0.0.1';
        $userAgent = $request->userAgent() ?: '';

        // Anonymized daily salted session hash
        $salt = config('app.key') ?: 'yinkin-telemetry-salt';
        $sessionId = hash('sha256', $ip.$userAgent.$salt.date('Y-m-d'));

        // Parse User-Agent for device, browser, and OS
        $agent = new Agent;
        if (! empty($userAgent)) {
            $agent->setUserAgent($userAgent);
        }

        $deviceType = 'desktop';
        if ($agent->isRobot()) {
            $deviceType = 'bot';
        } elseif ($agent->isTablet()) {
            $deviceType = 'tablet';
        } elseif ($agent->isMobile()) {
            $deviceType = 'mobile';
        }

        $browser = $agent->browser() ?: null;
        $os = $agent->platform() ?: null;

        // Clean & normalize page URL and pathname
        $pageUrl = (string) ($data['url'] ?? '');
        if (empty($pageUrl)) {
            $pageUrl = 'https://'.$website->domain;
        }

        $pathname = (string) ($data['pathname'] ?? '');
        if (empty($pathname)) {
            $pathParsed = parse_url($pageUrl, PHP_URL_PATH);
            $pathname = $pathParsed ?: '/';
        }
        $pathname = substr($pathname, 0, 255);

        // Referrer host extraction
        $referrer = (string) ($data['referrer'] ?? '');
        $referrerHost = null;
        if (! empty($referrer)) {
            $parsedHost = parse_url($referrer, PHP_URL_HOST);
            if ($parsedHost) {
                $referrerHost = strtolower(preg_replace('/^www\./i', '', $parsedHost));
                $referrerHost = substr($referrerHost, 0, 191);
            }
        }

        // Extract UTM marketing campaign tags from URL
        $utmSource = null;
        $utmMedium = null;
        $utmCampaign = null;
        $queryString = parse_url($pageUrl, PHP_URL_QUERY);
        if ($queryString) {
            parse_str($queryString, $queryParams);
            if (is_string($queryParams['utm_source'] ?? null) && $queryParams['utm_source'] !== '') {
                $utmSource = substr($queryParams['utm_source'], 0, 100);
            }
            if (is_string($queryParams['utm_medium'] ?? null) && $queryParams['utm_medium'] !== '') {
                $utmMedium = substr($queryParams['utm_medium'], 0, 100);
            }
            if (is_string($queryParams['utm_campaign'] ?? null) && $queryParams['utm_campaign'] !== '') {
                $utmCampaign = substr($queryParams['utm_campaign'], 0, 100);
            }
        }

        // Language resolution from Accept-Language header
        $langInfo = $this->parseAcceptLanguage($request->header('Accept-Language'));

        // Screen resolution
        $screen = isset($data['screen']) ? substr(preg_replace('/[^0-9xX]/', '', (string) $data['screen']), 0, 20) : null;

        // Resolve GeoIP location
        $geo = $this->resolveGeoLocation($ip);

        // Record pageview
        WebsitePageview::create([
            'website_id' => $website->id,
            'session_id' => $sessionId,
            'page_url' => substr($pageUrl, 0, 2048),
            'pathname' => $pathname,
            'referrer_host' => $referrerHost,
            'utm_source' => $utmSource,
            'utm_medium' => $utmMedium,
            'utm_campaign' => $utmCampaign,
            'country_code' => $geo['country_code'] ?: 'XX',
            'city' => $geo['city'] ? substr($geo['city'], 0, 100) : null,
            'language' => $langInfo['code'] ? substr($langInfo['code'], 0, 20) : null,
            'language_name' => $langInfo['name'] ? substr($langInfo['name'], 0, 60) : null,
            'device_type' => $deviceType,
            'browser' => is_string($browser) && $browser !== '' ? substr($browser, 0, 50) : null,
            'os' => is_string($os) && $os !== '' ? substr($os, 0, 50) : null,
            'screen_resolution' => $screen ?: null,
            'created_at' => now(),
        ]);

        return response()->noContent(204, $this->corsHeaders());
    }

    /**
     * Resolve Geo-IP information using local MaxMind reader or Location facade.
     *
     * @return array{country_code: string, city: string|null}
     */
    protected function resolveGeoLocation(string $ip): array
    {
        $result = [
            'country_code' => 'XX',
            'city' => null,
        ];

        if (in_array($ip, ['127.0.0.1', '::1', 'localhost'], true) || str_starts_with($ip, '192.168.') || str_starts_with($ip, '10.')) {
            return [
                'country_code' => 'AE',
                'city' => 'Dubai',
            ];
        }

        // 1. Try local MaxMind MMDB reader directly if file exists
        $mmdbPath = config('location.maxmind.local.path', database_path('maxmind/GeoLite2-City.mmdb'));
        if (file_exists($mmdbPath)) {
            try {
                $reader = new Reader($mmdbPath);
                $record = $reader->city($ip);

                $result['country_code'] = $record->country->isoCode ?: 'XX';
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
    protected function parseAcceptLanguage(?string $header): array
    {
        if (empty($header)) {
            return ['code' => null, 'name' => null];
        }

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
            'ml' => 'Malayalam',
        ];

        $name = $languageNames[$base] ?? strtoupper($base);
        if (str_contains($primary, '-')) {
            $regionCode = strtoupper(explode('-', $primary)[1]);
            $name .= " ({$regionCode})";
        }

        return ['code' => $primary, 'name' => $name];
    }

    /**
     * Return permissive CORS headers for client telemetry beacons.
     *
     * @return array<string, string>
     */
    protected function corsHeaders(): array
    {
        return [
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Methods' => 'POST, OPTIONS',
            'Access-Control-Allow-Headers' => 'Content-Type, X-Requested-With, Accept',
            'Access-Control-Max-Age' => '86400',
        ];
    }
}
