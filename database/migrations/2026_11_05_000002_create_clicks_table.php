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
        Schema::create('clicks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('link_id')->constrained('links')->cascadeOnDelete();
            $table->char('ip_hash', 64);
            $table->string('referrer', 500)->nullable();
            $table->string('referrer_domain', 150)->nullable()->index();
            $table->char('country_code', 2)->default('XX')->index();
            $table->string('country_name', 100)->nullable();
            $table->string('city', 100)->nullable();
            $table->enum('device_type', ['mobile', 'desktop', 'tablet', 'bot'])->default('desktop')->index();
            $table->string('browser', 50)->nullable();
            $table->string('os', 50)->nullable();
            $table->timestamp('clicked_at')->index();

            $table->index(['link_id', 'clicked_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('clicks');
    }
};

