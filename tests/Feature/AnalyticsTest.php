<?php

namespace Tests\Feature;

use App\Models\Click;
use App\Models\Link;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnalyticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_view_analytics_for_their_link(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create(['user_id' => $user->id]);

        // Seed some clicks
        Click::factory()->count(5)->create([
            'link_id' => $link->id,
            'clicked_at' => now()->subHours(2),
        ]);

        $response = $this->actingAs($user)->get(route('analytics.show', ['link' => $link, 'timeframe' => '24h']));
        $response->assertOk();
    }

    public function test_user_cannot_view_analytics_for_another_users_link(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();
        $link = Link::factory()->create(['user_id' => $user1->id]);

        $response = $this->actingAs($user2)->get(route('analytics.show', $link));
        $response->assertForbidden();
    }

    public function test_analytics_aggregates_different_timeframes(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create(['user_id' => $user->id]);

        // Create clicks at different intervals
        Click::factory()->create([
            'link_id' => $link->id,
            'clicked_at' => now()->subHours(3),
        ]);
        Click::factory()->create([
            'link_id' => $link->id,
            'clicked_at' => now()->subDays(4),
        ]);
        Click::factory()->create([
            'link_id' => $link->id,
            'clicked_at' => now()->subDays(20),
        ]);

        foreach (['24h', '7d', '30d', 'all'] as $tf) {
            $response = $this->actingAs($user)->get(route('analytics.show', ['link' => $link, 'timeframe' => $tf]));
            $response->assertOk();
        }
    }
}

