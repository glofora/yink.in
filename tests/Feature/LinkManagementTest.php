<?php

namespace Tests\Feature;

use App\Models\Link;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LinkManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_view_dashboard(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('dashboard'));

        $response->assertOk();
    }

    public function test_authenticated_user_can_create_short_link(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('links.store'), [
            'original_url' => 'https://laravel.com/docs/11.x',
            'title' => 'Laravel Documentation',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('links', [
            'user_id' => $user->id,
            'original_url' => 'https://laravel.com/docs/11.x',
            'title' => 'Laravel Documentation',
            'is_active' => true,
        ]);

        $link = Link::where('user_id', $user->id)->first();
        $this->assertNotNull($link->short_code);
        $this->assertEquals(6, strlen($link->short_code));
    }

    public function test_authenticated_user_can_create_short_link_with_custom_slug(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('links.store'), [
            'original_url' => 'https://github.com/laravel/framework',
            'title' => 'Laravel Framework Repo',
            'custom_slug' => 'laravel-repo',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('links', [
            'user_id' => $user->id,
            'custom_slug' => 'laravel-repo',
        ]);
    }

    public function test_prevents_private_network_ssrf_urls(): void
    {
        $user = User::factory()->create();

        $privateUrls = [
            'http://localhost/admin',
            'http://127.0.0.1:8000/secret',
            'http://192.168.1.1/router',
            'http://10.0.0.5/api',
            'http://169.254.169.254/latest/meta-data/',
        ];

        foreach ($privateUrls as $url) {
            $response = $this->actingAs($user)->post(route('links.store'), [
                'original_url' => $url,
            ]);

            $response->assertSessionHasErrors('original_url');
        }

        $this->assertDatabaseCount('links', 0);
    }

    public function test_prevents_reserved_slugs(): void
    {
        $user = User::factory()->create();

        $reservedSlugs = ['login', 'register', 'dashboard', 'analytics', 'horizon', 'admin', 'logout'];

        foreach ($reservedSlugs as $slug) {
            $response = $this->actingAs($user)->post(route('links.store'), [
                'original_url' => 'https://example.com',
                'custom_slug' => $slug,
            ]);

            $response->assertSessionHasErrors('custom_slug');
        }
    }

    public function test_check_slug_endpoint_reports_availability(): void
    {
        $user = User::factory()->create();
        Link::factory()->create([
            'user_id' => $user->id,
            'custom_slug' => 'taken-slug',
        ]);

        // Taken slug
        $res = $this->actingAs($user)->getJson('/links/check-slug?slug=taken-slug');
        $res->assertOk()->assertJson(['available' => false]);

        // Reserved slug
        $res = $this->actingAs($user)->getJson('/links/check-slug?slug=dashboard');
        $res->assertOk()->assertJson(['available' => false]);

        // Available slug
        $res = $this->actingAs($user)->getJson('/links/check-slug?slug=awesome-campaign-2026');
        $res->assertOk()->assertJson(['available' => true]);
    }

    public function test_authenticated_user_can_toggle_active_status(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->patch(route('links.toggle', $link));
        $response->assertRedirect();
        $this->assertFalse($link->fresh()->is_active);

        $this->actingAs($user)->patch(route('links.toggle', $link));
        $this->assertTrue($link->fresh()->is_active);
    }

    public function test_authenticated_user_can_update_link(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create([
            'user_id' => $user->id,
            'original_url' => 'https://old-destination.com',
            'title' => 'Old Title',
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->put(route('links.update', $link), [
            'original_url' => 'https://new-destination.com',
            'title' => 'New Title',
            'custom_slug' => 'new-slug',
            'is_active' => true,
        ]);

        $response->assertRedirect();
        $fresh = $link->fresh();
        $this->assertEquals('https://new-destination.com', $fresh->original_url);
        $this->assertEquals('New Title', $fresh->title);
        $this->assertEquals('new-slug', $fresh->custom_slug);
    }

    public function test_authenticated_user_can_delete_link(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create(['user_id' => $user->id]);

        $response = $this->actingAs($user)->delete(route('links.destroy', $link));

        $response->assertRedirect();
        $this->assertDatabaseMissing('links', ['id' => $link->id]);
    }

    public function test_user_can_download_qr_code(): void
    {
        $user = User::factory()->create();
        $link = Link::factory()->create(['user_id' => $user->id]);

        // Download SVG
        $resSvg = $this->actingAs($user)->get(route('links.qr', ['link' => $link, 'format' => 'svg']));
        $resSvg->assertOk();
        $this->assertStringContainsString('image/svg+xml', $resSvg->headers->get('Content-Type') ?? '');

        // Download PNG
        $resPng = $this->actingAs($user)->get(route('links.qr', ['link' => $link, 'format' => 'png']));
        $resPng->assertOk();
        $this->assertStringContainsString('image/png', $resPng->headers->get('Content-Type') ?? '');
    }
}

