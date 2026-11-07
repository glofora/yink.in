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
        Schema::table('clicks', function (Blueprint $table) {
            $table->string('browser_version', 30)->nullable()->after('browser');
            $table->string('os_version', 30)->nullable()->after('os');
            $table->string('device_brand', 60)->nullable()->after('device_type');
            $table->string('language', 20)->nullable()->after('city');
            $table->string('language_name', 60)->nullable()->after('language');
            $table->string('region', 100)->nullable()->after('city');
            $table->string('channel', 50)->default('Direct')->index()->after('referrer_domain');
            $table->string('utm_source', 100)->nullable()->index()->after('channel');
            $table->string('utm_medium', 100)->nullable()->after('utm_source');
            $table->string('utm_campaign', 100)->nullable()->after('utm_medium');
            $table->string('utm_term', 100)->nullable()->after('utm_campaign');
            $table->string('utm_content', 100)->nullable()->after('utm_term');
            $table->string('screen_resolution', 30)->nullable()->after('utm_content');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('clicks', function (Blueprint $table) {
            $table->dropColumn([
                'browser_version',
                'os_version',
                'device_brand',
                'language',
                'language_name',
                'region',
                'channel',
                'utm_source',
                'utm_medium',
                'utm_campaign',
                'utm_term',
                'utm_content',
                'screen_resolution',
            ]);
        });
    }
};

