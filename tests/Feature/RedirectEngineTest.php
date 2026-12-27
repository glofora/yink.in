<?php

namespace Tests\Feature;

use App\Jobs\ProcessClickJob;
use App\Models\Link;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class RedirectEngineTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_short_code_redirects_with_302(): void
    {
        Queue::fake();

        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'original_url' => 'https://example.com/target-page',
            'short_code' => 'XyZ123',
            'is_active' => true,
        ]);

        $response = $this->get('/XyZ123');

        $response->assertStatus(302);
        $response->assertRedirect('https://example.com/target-page');

        Queue::assertPushedOn('clicks', ProcessClickJob::class, function ($job) use ($link) {
            return $job->payload['link_id'] === $link->id;
        });
    }

    public function test_active_custom_slug_redirects_with_302(): void
    {
        Queue::fake();

        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'original_url' => 'https://example.com/custom-target',
            'custom_slug' => 'black-friday-2026',
            'is_active' => true,
        ]);

        $response = $this->get('/black-friday-2026');

        $response->assertStatus(302);
        $response->assertRedirect('https://example.com/custom-target');

        Queue::assertPushedOn('clicks', ProcessClickJob::class);
    }

    public function test_inactive_link_returns_404(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'short_code' => 'pausedLink',
            'is_active' => false,
        ]);

        $response = $this->get('/pausedLink');
        $response->assertNotFound();
    }

    public function test_expired_link_returns_404(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'short_code' => 'expiredLink',
            'is_active' => true,
            'expires_at' => now()->subDay(),
        ]);

        $response = $this->get('/expiredLink');
        $response->assertNotFound();
    }

    public function test_process_click_job_records_click_and_increments_total_clicks(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'total_clicks' => 0,
        ]);

        $payload = [
            'link_id' => $link->id,
            'ip' => '203.0.113.195',
            'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'referrer' => 'https://l.facebook.com/l.php?u=https%3A%2F%2Fyink.in',
            'clicked_at' => now()->toDateTimeString(),
        ];

        $job = new ProcessClickJob($payload);
        $job->handle();

        $this->assertDatabaseHas('clicks', [
            'link_id' => $link->id,
            'referrer_domain' => 'facebook.com',
            'device_type' => 'desktop',
            'browser' => 'Chrome',
        ]);

        $this->assertEquals(1, $link->fresh()->total_clicks);
    }

    public function test_process_click_job_classifies_crawler_clicks_as_bots(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'total_clicks' => 0,
        ]);

        $payload = [
            'link_id' => $link->id,
            'ip' => '66.249.66.1',
            'user_agent' => 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
            'referrer' => null,
            'clicked_at' => now()->toDateTimeString(),
        ];

        $job = new ProcessClickJob($payload);
        $job->handle();

        $this->assertDatabaseCount('clicks', 1);
        $this->assertDatabaseHas('clicks', ['link_id' => $link->id, 'device_type' => 'bot']);
        $this->assertEquals(1, $link->fresh()->total_clicks);
    }

    public function test_utm_parameters_ignore_arrays_and_preserve_valid_values(): void
    {
        $utm = ProcessClickJob::extractUtmParams([
            'utm_source' => ['invalid'],
            'utm_medium' => 'email',
            'utm_term' => ['invalid'],
        ], 'https://example.com/?utm_source=newsletter&utm_medium=social&utm_content[]=bad');

        $this->assertSame('newsletter', $utm['utm_source']);
        $this->assertSame('email', $utm['utm_medium']);
        $this->assertNull($utm['utm_term']);
        $this->assertNull($utm['utm_content']);
    }

    public function test_extract_root_domain_handles_various_formats(): void
    {
        $this->assertEquals('facebook.com', ProcessClickJob::extractRootDomain('https://l.facebook.com/path?query=1'));
        $this->assertEquals('t.co', ProcessClickJob::extractRootDomain('https://t.co/redirect'));
        $this->assertEquals('google.co.uk', ProcessClickJob::extractRootDomain('https://sub.blog.google.co.uk/search'));
        $this->assertEquals('github.com', ProcessClickJob::extractRootDomain('https://www.github.com/'));
        $this->assertNull(ProcessClickJob::extractRootDomain(null));
    }
}
