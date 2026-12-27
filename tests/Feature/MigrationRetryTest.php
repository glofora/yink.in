<?php

namespace Tests\Feature;

use App\Models\Link;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class MigrationRetryTest extends TestCase
{
    use RefreshDatabase;

    public function test_pending_migrations_preserve_existing_columns_tables_and_rows(): void
    {
        $user = User::factory()->create(['google_id' => 'existing-account']);
        $link = Link::factory()->for($user)->create([
            'og_image_url' => 'https://example.org/banner.png',
            'has_qr' => true,
        ]);
        $website = DB::table('tracked_websites')->insertGetId([
            'user_id' => $user->id,
            'name' => 'Workshop',
            'domain' => 'example.org',
            'tracking_token' => 'workshop-token',
        ]);
        DB::table('website_pageviews')->insert([
            'website_id' => $website,
            'session_id' => 'workshop-session',
            'page_url' => 'https://example.org/',
            'pathname' => '/',
            'utm_campaign' => 'workshop',
        ]);

        // Simulate a restored schema with an older migration ledger.
        DB::table('migrations')->whereIn('migration', [
            '2026_11_10_000002_add_og_image_url_to_links_table',
            '2026_11_10_000003_add_has_qr_to_links_table',
            '2026_11_10_000004_create_tracked_websites_and_pageviews_tables',
            '2026_11_10_000005_add_marketing_and_language_to_website_pageviews',
            '2026_11_11_000001_alter_links_title_to_text',
            '2026_12_03_000001_add_google_id_to_users_table',
        ])->delete();

        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
        $this->artisan('migrate:status', ['--pending' => '1'])->assertSuccessful();
        $this->assertSame('https://example.org/banner.png', $link->refresh()->og_image_url);
        $this->assertTrue($link->has_qr);
        $this->assertSame('existing-account', $user->refresh()->google_id);
        $this->assertDatabaseHas('website_pageviews', ['website_id' => $website, 'utm_campaign' => 'workshop']);
    }

    public function test_partial_pageview_migration_restores_missing_column_and_index(): void
    {
        Schema::table('website_pageviews', function (Blueprint $table) {
            $table->dropIndex(['utm_source']);
            $table->dropColumn('language_name');
        });

        $migration = require database_path('migrations/2026_11_10_000005_add_marketing_and_language_to_website_pageviews.php');
        $migration->up();

        $this->assertTrue(Schema::hasIndex('website_pageviews', ['utm_source']));
        $this->assertTrue(Schema::hasColumn('website_pageviews', 'language_name'));
    }
}
