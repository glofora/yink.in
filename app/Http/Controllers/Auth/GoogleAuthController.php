<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Fortify\Features;

class GoogleAuthController extends Controller
{
    /**
     * Redirect the user to Google's OAuth 2.0 consent screen.
     */
    public function redirect(Request $request): RedirectResponse
    {
        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');

        if (blank($clientId) || blank($clientSecret)) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Google sign-in is not configured.']);
        }

        $state = Str::random(40);
        $request->session()->put('google_oauth_state', $state);

        $redirectUri = $this->resolveRedirectUri();
        $authUri = (string) config('services.google.auth_uri', 'https://accounts.google.com/o/oauth2/auth');

        $query = http_build_query([
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]);

        return redirect()->away("{$authUri}?{$query}");
    }

    /**
     * Handle the OAuth 2.0 callback from Google and sign up or sign in the user.
     */
    public function callback(Request $request): RedirectResponse
    {
        if ($request->filled('error')) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Google authentication was cancelled or denied.']);
        }

        $expectedState = (string) $request->session()->pull('google_oauth_state', '');
        $receivedState = (string) $request->query('state', '');
        $code = (string) $request->query('code', '');

        if ($expectedState === '' || ! hash_equals($expectedState, $receivedState) || $code === '') {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Invalid Google authentication state. Please try again.']);
        }

        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');
        $redirectUri = $this->resolveRedirectUri();
        $tokenUri = (string) config('services.google.token_uri', 'https://oauth2.googleapis.com/token');
        $userinfoUri = (string) config('services.google.userinfo_uri', 'https://openidconnect.googleapis.com/v1/userinfo');

        $tokenResponse = Http::asForm()->post($tokenUri, [
            'client_id' => $clientId,
            'client_secret' => $clientSecret,
            'code' => $code,
            'redirect_uri' => $redirectUri,
            'grant_type' => 'authorization_code',
        ]);

        $accessToken = $tokenResponse->json('access_token');
        if (! $tokenResponse->successful() || blank($accessToken)) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Failed to exchange Google authorization code.']);
        }

        $profileResponse = Http::withToken((string) $accessToken)->get($userinfoUri);
        $profile = $profileResponse->json();

        if (! $profileResponse->successful() || ! is_array($profile)) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Failed to fetch Google user profile.']);
        }

        $googleId = (string) ($profile['sub'] ?? '');
        $email = Str::lower(trim((string) ($profile['email'] ?? '')));
        $emailVerified = (bool) ($profile['email_verified'] ?? false);

        if ($googleId === '' || $email === '' || ! $emailVerified) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Your Google account must have a verified email address.']);
        }

        return $this->authenticateGoogleUser(
            $request,
            $googleId,
            $email,
            (string) ($profile['name'] ?? '')
        );
    }

    /**
     * Verify a Google Identity Services ID token credential and sign up or sign in the user.
     */
    public function token(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'credential' => ['required', 'string'],
        ]);

        $clientId = (string) config('services.google.client_id', '');
        if ($clientId === '') {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Google sign-in is not configured.']);
        }

        $tokenInfoUri = (string) config('services.google.tokeninfo_uri', 'https://oauth2.googleapis.com/tokeninfo');
        $response = Http::get($tokenInfoUri, [
            'id_token' => $validated['credential'],
        ]);

        $payload = $response->json();
        if (! $response->successful() || ! is_array($payload)) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Unable to verify Google credentials. Please try again.']);
        }

        $audience = (string) ($payload['aud'] ?? '');
        $issuer = (string) ($payload['iss'] ?? '');
        $expiresAt = (int) ($payload['exp'] ?? 0);

        if (
            ! hash_equals($clientId, $audience)
            || ! in_array($issuer, ['https://accounts.google.com', 'accounts.google.com'], true)
            || $expiresAt <= time()
        ) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Google credential verification failed. Please try again.']);
        }

        $googleId = (string) ($payload['sub'] ?? '');
        $email = Str::lower(trim((string) ($payload['email'] ?? '')));
        $emailVerified = filter_var($payload['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN);

        if ($googleId === '' || $email === '' || ! $emailVerified) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Your Google account must have a verified email address.']);
        }

        return $this->authenticateGoogleUser(
            $request,
            $googleId,
            $email,
            (string) ($payload['name'] ?? '')
        );
    }

    /**
     * Find or create the user for a verified Google account and complete sign-in.
     */
    protected function authenticateGoogleUser(
        Request $request,
        string $googleId,
        string $email,
        string $name
    ): RedirectResponse {
        $user = User::query()
            ->where('google_id', $googleId)
            ->orWhere('email', $email)
            ->first();

        if ($user === null) {
            $resolvedName = trim($name);
            if ($resolvedName === '') {
                $resolvedName = Str::before($email, '@');
            }

            $user = User::create([
                'name' => $resolvedName,
                'email' => $email,
                'google_id' => $googleId,
                'email_verified_at' => now(),
                'password' => Hash::make(Str::random(40)),
            ]);
        } else {
            $updates = [];
            if (blank($user->google_id)) {
                $updates['google_id'] = $googleId;
            }
            if ($user->email_verified_at === null) {
                $updates['email_verified_at'] = now();
            }
            if ($updates !== []) {
                $user->forceFill($updates)->save();
            }
        }

        if (
            Features::canManageTwoFactorAuthentication()
            && $user->hasEnabledTwoFactorAuthentication()
        ) {
            $request->session()->put([
                'login.id' => $user->getKey(),
                'login.remember' => true,
            ]);

            return redirect()->route('two-factor.login');
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Resolve the OAuth redirect URI, appending the callback path when given a bare origin.
     */
    protected function resolveRedirectUri(): string
    {
        $configured = trim((string) config('services.google.redirect', ''));

        if ($configured === '') {
            return route('auth.google.callback');
        }

        $path = parse_url($configured, PHP_URL_PATH);
        if ($path === null || $path === '' || $path === '/') {
            return rtrim($configured, '/').route('auth.google.callback', absolute: false);
        }

        return $configured;
    }
}
