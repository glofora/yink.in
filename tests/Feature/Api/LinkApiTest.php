<?php

namespace Tests\Feature\Api;

use App\Models\ApiKey;
use App\Models\Link;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LinkApiTest extends TestCase
{
    use RefreshDatabase;

    private function createApiKeyForUser(User $user, array $attributes = []): array
    {
        $plainSecret = ApiKey::generateSecret();
        $apiKey = ApiKey::create(array_merge([
            'user_id' => $user->id,
            'name' => 'Production Key',
            'key' => $plainSecret,
            'key_preview' => ApiKey::createPreview($plainSecret),
            'monthly_limit' => 100,
            'yearly_limit' => 1000,
            'is_active' => true,
        ], $attributes));

        return [$apiKey, $plainSecret];
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->postJson('/api/v1/links', [
            'url' => 'https://example.com/product/123',
        ]);

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
                'error' => 'API key required. Provide via Authorization: Bearer <key> or X-API-Key header.',
            ]);
    }

    public function test_invalid_api_key_is_rejected(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer yink_invalid_secret_key_12345')
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/product/123',
            ]);

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
                'error' => 'Invalid API key provided.',
            ]);
    }

    public function test_inactive_api_key_is_rejected(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, ['is_active' => false]);

        $response = $this->withHeader('X-API-Key', $plainSecret)
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/product/123',
            ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'error' => 'This API key has been deactivated.',
            ]);
    }

    public function test_expired_api_key_is_rejected(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, [
            'expires_at' => now()->subDay(),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/product/123',
            ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'error' => 'This API key has expired.',
            ]);
    }

    public function test_creates_short_link_successfully_via_bearer_token(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, [
            'monthly_limit' => 50,
            'yearly_limit' => 500,
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'https://github.com/features/actions',
                'title' => 'GitHub Actions Docs',
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'id',
                    'short_code',
                    'custom_slug',
                    'short_url',
                    'original_url',
                    'title',
                    'qr_code_svg',
                    'qr_code_png',
                    'created_at',
                ],
                'limits' => [
                    'monthly' => ['limit', 'used', 'remaining', 'exceeded'],
                    'yearly' => ['limit', 'used', 'remaining', 'exceeded'],
                ],
            ]);

        $this->assertDatabaseHas('links', [
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
            'original_url' => 'https://github.com/features/actions',
            'title' => 'GitHub Actions Docs',
        ]);

        $json = $response->json();
        $this->assertEquals(1, $json['limits']['monthly']['used']);
        $this->assertEquals(49, $json['limits']['monthly']['remaining']);
    }

    public function test_creates_short_link_with_custom_slug(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user);

        $response = $this->withHeader('X-API-Key', $plainSecret)
            ->postJson('/api/v1/links', [
                'url' => 'https://laravel.com',
                'custom_slug' => 'laravel-home-2026',
            ]);

        $response->assertStatus(201);
        $this->assertEquals('laravel-home-2026', $response->json('data.custom_slug'));
        $this->assertStringEndsWith('/laravel-home-2026', $response->json('data.short_url'));
    }

    public function test_enforces_daily_limit_when_exceeded(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, [
            'daily_limit' => 2,
            'monthly_limit' => 100,
            'yearly_limit' => 1000,
        ]);

        // Pre-create 2 links today
        Link::factory()->count(2)->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
            'created_at' => now(),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/blocked-daily-link',
            ]);

        $response->assertStatus(429);
        $this->assertStringContainsString('Daily link generation limit reached', $response->json('error'));
        $this->assertEquals(0, $response->json('limits.daily.remaining'));
    }

    public function test_enforces_monthly_limit_when_exceeded(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, [
            'monthly_limit' => 2,
            'yearly_limit' => 100,
        ]);

        // Pre-create 2 links this month
        Link::factory()->count(2)->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
            'created_at' => now(),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/blocked-link',
            ]);

        $response->assertStatus(429);
        $this->assertStringContainsString('Monthly link generation limit reached', $response->json('error'));
        $this->assertEquals(0, $response->json('limits.monthly.remaining'));
    }

    public function test_enforces_yearly_limit_when_exceeded(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user, [
            'monthly_limit' => 50,
            'yearly_limit' => 3,
        ]);

        // Pre-create 3 links this year
        Link::factory()->count(3)->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
            'created_at' => now()->startOfYear()->addDays(5),
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'https://example.com/blocked-yearly-link',
            ]);

        $response->assertStatus(429);
        $this->assertStringContainsString('Yearly link generation limit reached', $response->json('error'));
        $this->assertEquals(0, $response->json('limits.yearly.remaining'));
    }

    public function test_rejects_ssrf_and_unsafe_urls(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->postJson('/api/v1/links', [
                'url' => 'http://127.0.0.1:8080/admin',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['original_url']);
    }

    public function test_can_retrieve_paginated_links(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user);

        Link::factory()->count(3)->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->getJson('/api/v1/links');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data',
                'pagination' => ['total', 'current_page', 'per_page'],
            ]);

        $this->assertCount(3, $response->json('data'));
    }

    public function test_can_retrieve_single_link_details(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user);

        $link = Link::factory()->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
            'short_code' => 'abc1234',
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->getJson("/api/v1/links/{$link->short_code}");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $link->id,
                    'short_code' => 'abc1234',
                    'original_url' => $link->original_url,
                ],
            ]);
    }

    public function test_can_delete_link(): void
    {
        $user = User::factory()->create();
        [$apiKey, $plainSecret] = $this->createApiKeyForUser($user);

        $link = Link::factory()->create([
            'user_id' => $user->id,
            'api_key_id' => $apiKey->id,
        ]);

        $response = $this->withHeader('Authorization', "Bearer {$plainSecret}")
            ->deleteJson("/api/v1/links/{$link->short_code}");

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertDatabaseMissing('links', ['id' => $link->id]);
    }
}
