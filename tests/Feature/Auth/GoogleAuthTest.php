<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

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
                'email' => 'newuser@example.com',
                'email_verified' => true,
                'name' => 'New Google User',
            ], 200),
        ]);

        $response = $this->withSession(['google_oauth_state' => 'valid-state'])
            ->get(route('auth.google.callback', [
                'state' => 'valid-state',
                'code' => 'auth-code-123',
            ]));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticated();

        $user = User::where('email', 'newuser@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('google-sub-12345', $user->google_id);
        $this->assertSame('New Google User', $user->name);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_google_callback_links_existing_user_by_email(): void
    {
        $existing = User::factory()->create([
            'email' => 'existing@example.com',
            'google_id' => null,
        ]);

        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response([
                'access_token' => 'fake-access-token',
            ], 200),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
                'sub' => 'google-sub-999',
                'email' => 'existing@example.com',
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
        config(['services.google.redirect' => 'http://127.0.0.1:8000']);

        $response = $this->get(route('auth.google.redirect'));

        $response->assertRedirect();
        $location = (string) $response->headers->get('Location');

        $this->assertStringContainsString(
            'redirect_uri='.urlencode('http://127.0.0.1:8000/auth/google/callback'),
            $location
        );
    }

    public function test_google_id_token_creates_and_signs_in_new_user(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'aud' => 'test-client-id',
                'iss' => 'https://accounts.google.com',
                'exp' => (string) (time() + 3600),
                'sub' => 'google-id-token-sub-1',
                'email' => 'idtoken@example.com',
                'email_verified' => 'true',
                'name' => 'ID Token User',
            ], 200),
        ]);

        $response = $this->post(route('auth.google.token'), [
            'credential' => 'mock-google-id-token',
        ]);

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticated();

        $user = User::where('email', 'idtoken@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('google-id-token-sub-1', $user->google_id);
        $this->assertSame('ID Token User', $user->name);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_google_id_token_rejects_mismatched_audience(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'aud' => 'wrong-client-id',
                'iss' => 'https://accounts.google.com',
                'exp' => (string) (time() + 3600),
                'sub' => 'google-id-token-sub-2',
                'email' => 'attacker@example.com',
                'email_verified' => 'true',
            ], 200),
        ]);

        $response = $this->post(route('auth.google.token'), [
            'credential' => 'mock-google-id-token',
        ]);

        $response->assertRedirect(route('login'));
        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_google_id_token_rejects_unverified_email(): void
    {
        Http::fake([
            'https://oauth2.googleapis.com/tokeninfo*' => Http::response([
                'aud' => 'test-client-id',
                'iss' => 'https://accounts.google.com',
                'exp' => (string) (time() + 3600),
                'sub' => 'google-id-token-sub-3',
                'email' => 'unverified@example.com',
                'email_verified' => 'false',
            ], 200),
        ]);

        $response = $this->post(route('auth.google.token'), [
            'credential' => 'mock-google-id-token',
        ]);

        $response->assertRedirect(route('login'));
        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }
}
