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
        Schema::table('api_keys', function (Blueprint $table) {
            $table->unsignedInteger('daily_limit')->nullable()->default(50)->change();
            $table->unsignedInteger('monthly_limit')->nullable()->default(1500)->change();
        });

        // Update default rows that were on previous 100/3000 defaults to new 50/1500 standard
        DB::table('api_keys')
            ->where('daily_limit', 100)
            ->update(['daily_limit' => 50]);

        DB::table('api_keys')
            ->where('monthly_limit', 3000)
            ->update(['monthly_limit' => 1500]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('api_keys', function (Blueprint $table) {
            $table->unsignedInteger('daily_limit')->nullable()->default(100)->change();
            $table->unsignedInteger('monthly_limit')->nullable()->default(3000)->change();
        });
    }
};

