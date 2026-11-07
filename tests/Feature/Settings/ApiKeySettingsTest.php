<?php

namespace Tests\Feature\Settings;

use App\Models\ApiKey;
use App\Models\ApiKeyLimitRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiKeySettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_view_developer_access(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('api-keys.index'));

        $response->assertOk();
    }

    public function test_normal_user_creates_key_with_default_quotas(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('api-keys.store'), [
            'name' => 'Mobile App Integration',
        ]);

        $response->assertRedirect(route('api-keys.index'));
        $response->assertSessionHas('new_key');

        $this->assertDatabaseHas('api_keys', [
            'user_id' => $user->id,
            'name' => 'Mobile App Integration',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);
    }

    public function test_normal_user_cannot_exceed_maximum_limits_on_creation(): void
    {
        $user = User::factory()->create();

        // Attempt daily > 100
        $response = $this->actingAs($user)->post(route('api-keys.store'), [
            'name' => 'Exceeded Daily Key',
            'daily_limit' => 200,
            'monthly_limit' => 1000,
        ]);

        $response->assertSessionHasErrors(['daily_limit']);

        // Attempt monthly > 3000
        $response = $this->actingAs($user)->post(route('api-keys.store'), [
            'name' => 'Exceeded Monthly Key',
            'daily_limit' => 50,
            'monthly_limit' => 5000,
        ]);

        $response->assertSessionHasErrors(['monthly_limit']);
    }

    public function test_admin_can_create_key_with_higher_limits(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);

        $response = $this->actingAs($admin)->post(route('api-keys.store'), [
            'name' => 'Enterprise System Key',
            'daily_limit' => 5000,
            'monthly_limit' => 150000,
        ]);

        $response->assertRedirect(route('api-keys.index'));
        $this->assertDatabaseHas('api_keys', [
            'user_id' => $admin->id,
            'name' => 'Enterprise System Key',
            'daily_limit' => 5000,
            'monthly_limit' => 150000,
        ]);
    }

    public function test_normal_user_can_submit_limit_extension_request(): void
    {
        $user = User::factory()->create();
        $apiKey = ApiKey::create([
            'user_id' => $user->id,
            'name' => 'Production API',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...test',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->post(route('api-keys.request-extension', $apiKey), [
            'requested_daily_limit' => 1000,
            'requested_monthly_limit' => 25000,
            'reason' => 'Launching our high volume product campaign with 1,000 links a day.',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('api_key_limit_requests', [
            'api_key_id' => $apiKey->id,
            'user_id' => $user->id,
            'requested_daily_limit' => 1000,
            'requested_monthly_limit' => 25000,
            'status' => 'pending',
        ]);
    }

    public function test_admin_can_approve_limit_extension_and_it_updates_key_quotas(): void
    {
        $user = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);

        $apiKey = ApiKey::create([
            'user_id' => $user->id,
            'name' => 'Production API',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...test',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $user->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 800,
            'requested_monthly_limit' => 20000,
            'reason' => 'High volume client needs elevated quotas.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->post(route('api-keys.requests.approve', $limitRequest), [
            'approved_daily_limit' => 800,
            'approved_monthly_limit' => 20000,
            'admin_notes' => 'Approved for client campaign.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('approved', $limitRequest->fresh()->status);
        $this->assertEquals($admin->id, $limitRequest->fresh()->admin_id);

        // Verify API key quotas were increased
        $freshKey = $apiKey->fresh();
        $this->assertEquals(800, $freshKey->daily_limit);
        $this->assertEquals(20000, $freshKey->monthly_limit);
    }

    public function test_admin_can_reject_limit_extension(): void
    {
        $user = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);

        $apiKey = ApiKey::create([
            'user_id' => $user->id,
            'name' => 'Production API',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...test',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $user->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 50000,
            'requested_monthly_limit' => 1000000,
            'reason' => 'Need huge limits without explanation.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->post(route('api-keys.requests.reject', $limitRequest), [
            'admin_notes' => 'Please provide more details on expected traffic.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('rejected', $limitRequest->fresh()->status);
        $this->assertEquals('Please provide more details on expected traffic.', $limitRequest->fresh()->admin_notes);

        // API Key quotas remain unchanged
        $this->assertEquals(100, $apiKey->fresh()->daily_limit);
        $this->assertEquals(3000, $apiKey->fresh()->monthly_limit);
    }

    public function test_non_admin_cannot_approve_or_reject_requests(): void
    {
        $owner = User::factory()->create();
        $attacker = User::factory()->create(['is_admin' => false]);

        $apiKey = ApiKey::create([
            'user_id' => $owner->id,
            'name' => 'Owner Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...test',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $owner->id,
            'requested_daily_limit' => 500,
            'requested_monthly_limit' => 10000,
            'reason' => 'Need limits increased.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($attacker)->post(route('api-keys.requests.approve', $limitRequest), [
            'approved_daily_limit' => 500,
            'approved_monthly_limit' => 10000,
        ]);
        $response->assertForbidden();

        $response = $this->actingAs($attacker)->post(route('api-keys.requests.reject', $limitRequest), [
            'admin_notes' => 'Rejected',
        ]);
        $response->assertForbidden();
    }
}
