<?php

namespace Tests\Feature\Admin;

use App\Mail\AdminLimitRequestNotification;
use App\Models\ApiKey;
use App\Models\ApiKeyLimitRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AdminManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_non_admin_cannot_access_clients_or_limit_requests(): void
    {
        $user = User::factory()->create(['is_admin' => false]);

        $this->actingAs($user)->get(route('admin.clients.index'))->assertForbidden();
        $this->actingAs($user)->get(route('admin.limit-requests.index'))->assertForbidden();
    }

    public function test_admin_can_view_paginated_clients_list_with_search_and_filters(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $clients = User::factory()->count(20)->create();

        // Create keys for some clients
        ApiKey::create([
            'user_id' => $clients[0]->id,
            'name' => 'Client Key 1',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...1111',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->get(route('admin.clients.index', [
            'search' => $clients[0]->name,
            'filter' => 'has_keys',
        ]));

        $response->assertOk();
    }

    public function test_admin_can_update_client_key_limits(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Integration Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...2222',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'yearly_limit' => null,
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->patch(route('admin.clients.keys.limits', $apiKey), [
            'daily_limit' => 1500,
            'monthly_limit' => 45000,
            'yearly_limit' => 500000,
        ]);

        $response->assertRedirect();
        $freshKey = $apiKey->fresh();
        $this->assertEquals(1500, $freshKey->daily_limit);
        $this->assertEquals(45000, $freshKey->monthly_limit);
        $this->assertEquals(500000, $freshKey->yearly_limit);
    }

    public function test_admin_can_toggle_client_key_active_status(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Active Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...3333',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->patch(route('admin.clients.keys.toggle', $apiKey));

        $response->assertRedirect();
        $this->assertFalse($apiKey->fresh()->is_active);

        // Toggle back to true
        $response = $this->actingAs($admin)->patch(route('admin.clients.keys.toggle', $apiKey));
        $this->assertTrue($apiKey->fresh()->is_active);
    }

    public function test_admin_can_view_paginated_limit_requests(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Client Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...4444',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $client->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 1000,
            'requested_monthly_limit' => 30000,
            'reason' => 'Scaling our system to process more orders.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->get(route('admin.limit-requests.index', [
            'status' => 'pending',
            'search' => 'orders',
        ]));

        $response->assertOk();
    }

    public function test_admin_can_approve_limit_request(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Production Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...5555',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $client->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 2000,
            'requested_monthly_limit' => 60000,
            'reason' => 'Product launch campaign.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->post(route('admin.limit-requests.approve', $limitRequest), [
            'approved_daily_limit' => 2000,
            'approved_monthly_limit' => 60000,
            'admin_notes' => 'Approved for launch campaign.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('approved', $limitRequest->fresh()->status);
        $this->assertEquals($admin->id, $limitRequest->fresh()->admin_id);
        $this->assertEquals(2000, $apiKey->fresh()->daily_limit);
        $this->assertEquals(60000, $apiKey->fresh()->monthly_limit);
    }

    public function test_admin_can_reject_limit_request(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Spam Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...6666',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $client->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 100000,
            'requested_monthly_limit' => 1000000,
            'reason' => 'Need unlimited traffic without reason.',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($admin)->post(route('admin.limit-requests.reject', $limitRequest), [
            'admin_notes' => 'Request denied due to insufficient justification.',
        ]);

        $response->assertRedirect();
        $this->assertEquals('rejected', $limitRequest->fresh()->status);
        $this->assertEquals('Request denied due to insufficient justification.', $limitRequest->fresh()->admin_notes);
        $this->assertEquals(100, $apiKey->fresh()->daily_limit);
    }

    public function test_admin_receives_email_notification_when_user_submits_limit_request(): void
    {
        Mail::fake();

        $admin = User::factory()->create([
            'email' => 'admin@yink.in',
            'is_admin' => true,
        ]);

        $client = User::factory()->create([
            'email' => 'client@example.com',
            'is_admin' => false,
        ]);

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'Client API Key',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...7777',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $response = $this->actingAs($client)->post(route('api-keys.request-extension', $apiKey), [
            'requested_daily_limit' => 500,
            'requested_monthly_limit' => 15000,
            'reason' => 'Expanding integration across mobile app users.',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        Mail::assertSent(AdminLimitRequestNotification::class, function ($mail) use ($admin) {
            return $mail->hasTo('admin@yink.in')
                && $mail->limitRequest->requested_daily_limit === 500
                && $mail->limitRequest->requested_monthly_limit === 15000;
        });
    }

    public function test_admin_can_edit_limit_request(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $client = User::factory()->create();

        $apiKey = ApiKey::create([
            'user_id' => $client->id,
            'name' => 'API Key to Edit',
            'key' => ApiKey::generateSecret(),
            'key_preview' => 'yink_live_...8888',
            'daily_limit' => 100,
            'monthly_limit' => 3000,
            'is_active' => true,
        ]);

        $limitRequest = ApiKeyLimitRequest::create([
            'api_key_id' => $apiKey->id,
            'user_id' => $client->id,
            'current_daily_limit' => 100,
            'current_monthly_limit' => 3000,
            'requested_daily_limit' => 500,
            'requested_monthly_limit' => 15000,
            'reason' => 'Need slightly higher rate limit.',
            'status' => 'pending',
        ]);

        // Admin edits the request to higher numbers, sets to approved, and applies to key
        $response = $this->actingAs($admin)->put(route('admin.limit-requests.update', $limitRequest), [
            'requested_daily_limit' => 2500,
            'requested_monthly_limit' => 75000,
            'status' => 'approved',
            'apply_to_key' => true,
            'admin_notes' => 'Custom approved higher tier limits.',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $freshRequest = $limitRequest->fresh();
        $this->assertEquals(2500, $freshRequest->requested_daily_limit);
        $this->assertEquals(75000, $freshRequest->requested_monthly_limit);
        $this->assertEquals('approved', $freshRequest->status);
        $this->assertEquals('Custom approved higher tier limits.', $freshRequest->admin_notes);
        $this->assertEquals($admin->id, $freshRequest->admin_id);

        // Key limits synchronized
        $freshKey = $apiKey->fresh();
        $this->assertEquals(2500, $freshKey->daily_limit);
        $this->assertEquals(75000, $freshKey->monthly_limit);
    }
}

