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
        Schema::table('website_pageviews', function (Blueprint $table) {
            if (! Schema::hasColumn('website_pageviews', 'utm_source')) {
                $table->string('utm_source', 100)->nullable()->after('referrer_host');
            }
            if (! Schema::hasColumn('website_pageviews', 'utm_medium')) {
                $table->string('utm_medium', 100)->nullable()->after('utm_source');
            }
            if (! Schema::hasColumn('website_pageviews', 'utm_campaign')) {
                $table->string('utm_campaign', 100)->nullable()->after('utm_medium');
            }
            if (! Schema::hasColumn('website_pageviews', 'language')) {
                $table->string('language', 20)->nullable()->after('city');
            }
            if (! Schema::hasColumn('website_pageviews', 'language_name')) {
                $table->string('language_name', 60)->nullable()->after('language');
            }

            foreach (['utm_source', 'utm_campaign'] as $column) {
                if (! Schema::hasIndex('website_pageviews', [$column])) {
                    $table->index($column);
                }
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('website_pageviews', function (Blueprint $table) {
            $table->dropColumn([
                'utm_source',
                'utm_medium',
                'utm_campaign',
                'language',
                'language_name',
            ]);
        });
    }
};
