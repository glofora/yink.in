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
        Schema::create('tags', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 50);
            $table->timestamps();

            $table->unique(['user_id', 'name']);
            $table->index('user_id');
        });

        Schema::create('link_tag', function (Blueprint $table) {
            $table->id();
            $table->foreignId('link_id')->constrained('links')->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained('tags')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['link_id', 'tag_id']);
            $table->index(['tag_id', 'link_id']);
        });

        // Backfill existing links with domain tags
        if (Schema::hasTable('links') && Schema::hasTable('tags') && Schema::hasTable('link_tag')) {
            try {
                DB::table('links')->orderBy('id')->chunk(100, function ($links) {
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

                        DB::table('link_tag')->insertOrIgnore([
                            'link_id' => $link->id,
                            'tag_id' => $tagId,
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                });
            } catch (Throwable) {
                // Ignore backfill errors during fresh environment setup
            }
        }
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

