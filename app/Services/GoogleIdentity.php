<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GoogleIdentity
{
    // Public web client registered for https://yink.in. Other installations use their own.
    private const WEB_CLIENT = '1024079738374-ng6d1k78j95r2s0441ir9agmgcvfock6.apps.googleusercontent.com';

    private static function clientId(Request $request): string
    {
        $id = trim((string) config('services.google.client_id'));
        if ($id === '' && rtrim(config('app.url'), '/') === 'https://yink.in' && $request->getHost() === 'yink.in') {
            return self::WEB_CLIENT;
        }

        return $id;
    }

    /** @return array{googleEnabled: bool, googleClientId?: string, googleNonce?: string} */
    public static function button(Request $request): array
    {
        $id = self::clientId($request);
        if ($id === '' || (filled(config('services.google.client_id')) && filled(config('services.google.client_secret')))) {
            return ['googleEnabled' => $id !== ''];
        }

        $nonce = $request->session()->get('google_nonce') ?? Str::random(48);
        $request->session()->put('google_nonce', $nonce);

        return ['googleEnabled' => true, 'googleClientId' => $id, 'googleNonce' => $nonce];
    }

    /** @return array<string, mixed>|null */
    public static function verify(Request $request, #[\SensitiveParameter] string $credential): ?array
    {
        $id = self::clientId($request);
        $nonce = $request->session()->pull('google_nonce');
        if ($id === '' || ! is_string($nonce) || $nonce === '') {
            return null;
        }

        try {
            $jwks = Cache::remember('google.oauth.jwks', 900, fn () => Http::timeout(5)
                ->get('https://www.googleapis.com/oauth2/v3/certs')->throw()->json());
            $claims = (array) JWT::decode($credential, JWK::parseKeySet($jwks));
        } catch (\Exception) {
            return null;
        }

        if (($claims['aud'] ?? null) !== $id
            || ! in_array($claims['iss'] ?? null, ['accounts.google.com', 'https://accounts.google.com'], true)
            || ! is_int($claims['exp'] ?? null) || $claims['exp'] <= time()
            || ($claims['nonce'] ?? null) !== $nonce) {
            return null;
        }

        return $claims;
    }
}
