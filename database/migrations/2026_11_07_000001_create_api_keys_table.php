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
        Schema::create('api_keys', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 100);
            $table->string('key', 64)->unique()->index();
            $table->string('key_preview', 20);
            $table->unsignedInteger('monthly_limit')->nullable();
            $table->unsignedInteger('yearly_limit')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        Schema::table('links', function (Blueprint $table) {
            $table->foreignId('api_key_id')->nullable()->after('user_id')->constrained('api_keys')->nullOnDelete();
            $table->index(['api_key_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('links', function (Blueprint $table) {
            $table->dropForeign(['api_key_id']);
            $table->dropIndex(['api_key_id', 'created_at']);
            $table->dropColumn('api_key_id');
        });

        Schema::dropIfExists('api_keys');
    }
};

