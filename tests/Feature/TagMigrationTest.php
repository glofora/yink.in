<?php

namespace Tests\Feature;

use App\Models\Link;
use App\Models\Tag;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class TagMigrationTest extends TestCase
{
    use RefreshDatabase;

    private function migration(): Migration
    {
        return require database_path('migrations/2026_11_10_000001_create_tags_and_link_tag_tables.php');
    }

    public function test_retry_after_creating_only_tags_reuses_the_existing_tag(): void
    {
        $link = Link::factory()->create(['original_url' => 'https://www.example.com/page']);
        $tag = Tag::create(['user_id' => $link->user_id, 'name' => 'example.com']);
        Schema::drop('link_tag');

        $this->migration()->up();
        $this->migration()->up();

        $this->assertDatabaseCount('tags', 1);
        $this->assertDatabaseCount('link_tag', 1);
        $this->assertDatabaseHas('link_tag', ['link_id' => $link->id, 'tag_id' => $tag->id]);
    }

    public function test_retry_preserves_custom_tags_and_backfills_only_untagged_links(): void
    {
        $first = Link::factory()->create(['original_url' => 'https://custom.example.com']);
        $tag = Tag::create(['user_id' => $first->user_id, 'name' => 'workshop']);
        $first->tags()->attach($tag);
        $second = Link::factory()->create(['original_url' => 'https://www.example.org/workshop']);

        $this->migration()->up();

        $this->assertDatabaseCount('link_tag', 2);
        $this->assertSame(['workshop'], $first->tags()->pluck('name')->all());
        $this->assertSame(['example.org'], $second->tags()->pluck('name')->all());
    }
}
