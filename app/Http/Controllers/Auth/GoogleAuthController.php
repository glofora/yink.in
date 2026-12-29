<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\GoogleIdentity;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Client\ConnectionException;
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

        try {
            $tokenResponse = Http::timeout(10)->asForm()->post($tokenUri, [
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

            $profileResponse = Http::timeout(10)->withToken((string) $accessToken)->get($userinfoUri);
        } catch (ConnectionException) {
            return redirect()->route('login')->withErrors([
                'email' => 'Could not reach Google. Please try signing in again.',
            ]);
        }

        $profile = $profileResponse->json();

        if (! $profileResponse->successful() || ! is_array($profile)) {
            return redirect()
                ->route('login')
                ->withErrors(['email' => 'Failed to fetch Google user profile.']);
        }

        return $this->authenticateGoogleUser($request, $profile);
    }

    public function token(Request $request): RedirectResponse
    {
        $credential = $request->input('credential');
        $profile = is_string($credential) && strlen($credential) <= 8192
            ? GoogleIdentity::verify($request, $credential)
            : null;

        if (! $profile) {
            return redirect()->route('login')->withErrors(['email' => 'Google sign-in failed. Please try again.']);
        }

        return $this->authenticateGoogleUser($request, $profile);
    }

    /** @param array<string, mixed> $profile */
    private function authenticateGoogleUser(Request $request, array $profile): RedirectResponse
    {
        $request->session()->forget(['google_link', 'login.id', 'login.remember']);
        $googleId = trim((string) ($profile['sub'] ?? ''));
        $email = Str::lower(trim((string) ($profile['email'] ?? '')));
        if ($googleId === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)
            || ! in_array($profile['email_verified'] ?? null, [true, 'true'], true)) {
            return redirect()->route('login')->withErrors(['email' => 'Your Google account must have a verified email address.']);
        }

        $authoritative = str_ends_with($email, '@gmail.com') || filled($profile['hd'] ?? null);
        $user = User::where('google_id', $googleId)->first() ?? User::where('email', $email)->first();
        if ($user && (Str::lower($user->email) !== $email || ($user->google_id !== null && $user->google_id !== $googleId))) {
            return redirect()->route('login')->withErrors(['email' => 'This Google account does not match the linked account. Sign in with your password.']);
        }

        if (! $user) {
            $user = User::create([
                'name' => trim((string) ($profile['name'] ?? '')) ?: Str::before($email, '@'),
                'email' => $email,
                'google_id' => $googleId,
                'email_verified_at' => $authoritative ? now() : null,
                'password' => Hash::make(Str::random(40)),
            ]);
            event(new Registered($user));
        } elseif ($user->google_id === null) {
            $confirmPassword = ! $authoritative || ! $user->hasVerifiedEmail();
            if ($confirmPassword || $user->hasEnabledTwoFactorAuthentication()) {
                $request->session()->put('google_link', [
                    'user' => $user->id, 'email' => $email, 'sub' => $googleId, 'expires' => time() + 300,
                ]);
                if ($confirmPassword) {
                    return redirect()->route('login')->with('status', 'To link Google, sign in with your existing email and password within five minutes.');
                }
            } else {
                $updated = User::whereKey($user->id)->whereNull('google_id')->where('email', $user->email)
                    ->update(['google_id' => $googleId]);
                if (! $updated) {
                    return redirect()->route('login')->withErrors(['email' => 'Your account changed. Please sign in again.']);
                }
                $user->refresh();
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
