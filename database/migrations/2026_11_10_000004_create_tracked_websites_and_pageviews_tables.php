<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasTable('tracked_websites')) {
            Schema::create('tracked_websites', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->string('name', 100);
                $table->string('domain', 191);
                $table->string('tracking_token', 64)->unique();
                $table->boolean('is_active')->default(true);
                $table->timestamps();

                $table->index(['user_id', 'domain']);
            });
        } elseif (! Schema::hasColumns('tracked_websites', [
            'id', 'user_id', 'name', 'domain', 'tracking_token', 'is_active', 'created_at', 'updated_at',
        ])) {
            throw new RuntimeException('Existing tracked_websites table is missing required columns. Check its schema before retrying.');
        }

        if (! Schema::hasTable('website_pageviews')) {
            Schema::create('website_pageviews', function (Blueprint $table) {
                $table->id();
                $table->foreignId('website_id')->constrained('tracked_websites')->cascadeOnDelete();
                $table->string('session_id', 64)->index();
                $table->text('page_url');
                $table->string('pathname', 255)->index();
                $table->string('referrer_host', 191)->nullable()->index();
                $table->string('country_code', 3)->nullable()->index();
                $table->string('city', 100)->nullable();
                $table->enum('device_type', ['desktop', 'mobile', 'tablet', 'bot', 'other'])->default('desktop');
                $table->string('browser', 50)->nullable();
                $table->string('os', 50)->nullable();
                $table->string('screen_resolution', 20)->nullable();
                $table->timestamp('created_at')->useCurrent()->index();

                $table->index(['website_id', 'created_at']);
                $table->index(['website_id', 'pathname']);
                $table->index(['website_id', 'referrer_host']);
            });
        } elseif (! Schema::hasColumns('website_pageviews', [
            'id', 'website_id', 'session_id', 'page_url', 'pathname', 'referrer_host', 'country_code', 'city', 'device_type', 'browser', 'os', 'screen_resolution', 'created_at',
        ])) {
            throw new RuntimeException('Existing website_pageviews table is missing required columns. Check its schema before retrying.');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('website_pageviews');
        Schema::dropIfExists('tracked_websites');
    }
};
