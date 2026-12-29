<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost/auth/google/callback',
        ]);
    }

    public function test_google_redirect_sends_user_to_google_oauth_with_state(): void
    {
        $response = $this->get(route('auth.google.redirect'));

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');

        $this->assertStringStartsWith('https://accounts.google.com/o/oauth2/auth?', $location);
        $this->assertStringContainsString('client_id=test-client-id', $location);
        $this->assertStringContainsString('scope=openid+email+profile', $location);
        $this->assertNotEmpty(session('google_oauth_state'));
    }

    public function test_google_callback_creates_and_signs_in_new_user(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response([
                'access_token' => 'fake-access-token',
            ], 200),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => 'google-sub-12345',
                'email' => 'newuser@gmail.com',
                'email_verified' => true,
                'name' => 'New Google User',
            ], 200),
        ]);

        $this->get('/register')->assertOk()->assertInertia(fn ($page) => $page->where('googleEnabled', true));
        $this->get(route('auth.google.redirect'))->assertRedirect();
        $response = $this
            ->get(route('auth.google.callback', [
                'state' => session('google_oauth_state'),
                'code' => 'auth-code-123',
            ]));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticated();

        $user = User::where('email', 'newuser@gmail.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('google-sub-12345', $user->google_id);
        $this->assertSame('New Google User', $user->name);
        $this->get(route('dashboard'))->assertOk();
        $this->post(route('logout'));
        $this->assertGuest();
        $this->get(route('auth.google.redirect'));
        $this->get(route('auth.google.callback', ['state' => session('google_oauth_state'), 'code' => 'second-code']))->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($user);
        $this->assertDatabaseCount('users', 1);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_google_callback_links_existing_user_by_email(): void
    {
        $existing = User::factory()->create([
            'email' => 'existing@gmail.com',
            'google_id' => null,
        ]);

        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response([
                'access_token' => 'fake-access-token',
            ], 200),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => 'google-sub-999',
                'email' => 'existing@gmail.com',
                'email_verified' => true,
                'name' => 'Existing User',
            ], 200),
        ]);

        $response = $this->withSession(['google_oauth_state' => 'state-xyz'])
            ->get(route('auth.google.callback', [
                'state' => 'state-xyz',
                'code' => 'auth-code-999',
            ]));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticatedAs($existing);
        $this->assertSame('google-sub-999', $existing->fresh()->google_id);
    }

    public function test_google_network_failure_returns_to_login(): void
    {
        Http::fake(['https://oauth2.googleapis.com/token' => Http::failedConnection()]);
        $this->get(route('auth.google.redirect'));
        $this->get(route('auth.google.callback', [
            'state' => session('google_oauth_state'),
            'code' => 'test-code',
        ]))->assertRedirect(route('login'))->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_google_callback_rejects_invalid_state(): void
    {
        $response = $this->withSession(['google_oauth_state' => 'expected-state'])
            ->get(route('auth.google.callback', [
                'state' => 'wrong-state',
                'code' => 'auth-code-123',
            ]));

        $response->assertRedirect(route('login'));
        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_google_redirect_normalizes_bare_origin_redirect_uri(): void
    {
        Http::preventStrayRequests();
        config(['services.google.redirect' => 'http://127.0.0.1:8000']);

        $response = $this->get(route('auth.google.redirect'));

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');

        $this->assertStringContainsString(
            'redirect_uri='.urlencode('http://127.0.0.1:8000/auth/google/callback'),
            $location
        );
    }

    private function credential(array $overrides = []): string
    {
        config(['services.google.client_secret' => null]);
        $this->get('/register')->assertOk()->assertInertia(fn ($page) => $page
            ->where('googleClientId', 'test-client-id')->has('googleNonce'));
        $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $rsa = openssl_pkey_get_details($key)['rsa'];
        Http::fake(['https://www.googleapis.com/oauth2/v3/certs' => Http::response(['keys' => [[
            'kid' => 'test', 'alg' => 'RS256', 'kty' => 'RSA',
            'n' => JWT::urlsafeB64Encode($rsa['n']), 'e' => JWT::urlsafeB64Encode($rsa['e']),
        ]]])]);

        return JWT::encode($overrides + [
            'aud' => 'test-client-id', 'iss' => 'https://accounts.google.com',
            'exp' => time() + 3600, 'nonce' => session('google_nonce'),
            'sub' => 'google-123', 'email' => 'person@gmail.com',
            'email_verified' => true, 'name' => 'Test Person',
        ], $key, 'RS256', 'test');
    }

    public function test_signed_token_registers_once_and_cannot_be_replayed(): void
    {
        $credential = $this->credential();
        $this->post(route('auth.google.token'), compact('credential'))->assertRedirect(route('dashboard'));
        $user = User::sole();
        $this->assertAuthenticatedAs($user);
        $this->assertSame('google-123', $user->google_id);
        $this->assertTrue($user->hasVerifiedEmail());
        $this->post(route('logout'));
        $this->get('/register');
        $this->post(route('auth.google.token'), compact('credential'))->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public static function invalidClaims(): array
    {
        return [
            [['aud' => 'another-client']], [['iss' => 'unknown']], [['exp' => time() - 60]],
            [['nonce' => 'wrong']], [['email_verified' => false]],
        ];
    }

    #[DataProvider('invalidClaims')]
    public function test_invalid_credentials_are_rejected(array $claims): void
    {
        $credential = $this->credential($claims);
        $this->post(route('auth.google.token'), compact('credential'))->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->assertDatabaseCount('users', 0);
    }

    public function test_external_email_requires_password_before_linking(): void
    {
        $user = User::factory()->create();
        $credential = $this->credential(['email' => $user->email]);
        $this->post(route('auth.google.token'), compact('credential'))->assertRedirect(route('login'));
        $this->assertGuest();
        $this->assertNull($user->fresh()->google_id);
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
        $this->assertAuthenticatedAs($user);
        $this->assertSame('google-123', $user->fresh()->google_id);
    }
}
