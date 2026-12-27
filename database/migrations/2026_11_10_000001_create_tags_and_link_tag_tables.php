<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // MySQL can commit each table before Laravel records the migration.
        if (! Schema::hasTable('tags')) {
            Schema::create('tags', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('name', 50);
                $table->timestamps();

                $table->unique(['user_id', 'name']);
                $table->index('user_id');
            });
        } elseif (! Schema::hasColumns('tags', ['id', 'user_id', 'name', 'created_at', 'updated_at'])) {
            throw new RuntimeException('Existing tags table is missing required columns. Check its schema before retrying.');
        }

        if (! Schema::hasTable('link_tag')) {
            Schema::create('link_tag', function (Blueprint $table) {
                $table->id();
                $table->foreignId('link_id')->constrained('links')->cascadeOnDelete();
                $table->foreignId('tag_id')->constrained('tags')->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['link_id', 'tag_id']);
                $table->index(['tag_id', 'link_id']);
            });
        } elseif (! Schema::hasColumns('link_tag', ['link_id', 'tag_id', 'created_at', 'updated_at'])) {
            throw new RuntimeException('Existing link_tag table is missing required columns. Check its schema before retrying.');
        }

        DB::table('links')
            ->select(['id', 'user_id', 'original_url'])
            ->whereNotExists(function ($query) {
                $query->select('link_id')->from('link_tag')->whereColumn('link_tag.link_id', 'links.id');
            })
            ->chunkById(100, function ($links) {
                foreach ($links as $link) {
                    if (! $link->user_id || ! $link->original_url) {
                        continue;
                    }

                    $host = parse_url(trim($link->original_url), PHP_URL_HOST);
                    if (! $host) {
                        continue;
                    }

                    $host = mb_strtolower(trim($host));
                    $host = preg_replace('/^www\./i', '', $host);
                    if (! $host || mb_strlen($host) > 50) {
                        continue;
                    }

                    $tag = DB::table('tags')
                        ->where('user_id', $link->user_id)
                        ->where('name', $host)
                        ->first();

                    $tagId = $tag ? $tag->id : DB::table('tags')->insertGetId([
                        'user_id' => $link->user_id,
                        'name' => $host,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    DB::table('link_tag')->insert([
                        'link_id' => $link->id,
                        'tag_id' => $tagId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('link_tag');
        Schema::dropIfExists('tags');
    }
};
