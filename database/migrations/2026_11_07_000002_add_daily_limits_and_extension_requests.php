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
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->after('email')->index();
        });

        Schema::table('api_keys', function (Blueprint $table) {
            $table->unsignedInteger('daily_limit')->nullable()->default(100)->after('key_preview');
        });

        Schema::create('api_key_limit_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('api_key_id')->constrained('api_keys')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('current_daily_limit')->nullable();
            $table->unsignedInteger('current_monthly_limit')->nullable();
            $table->unsignedInteger('requested_daily_limit');
            $table->unsignedInteger('requested_monthly_limit');
            $table->text('reason');
            $table->string('status', 20)->default('pending')->index(); // pending, approved, rejected
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('admin_notes')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['api_key_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('api_key_limit_requests');

        Schema::table('api_keys', function (Blueprint $table) {
            $table->dropColumn('daily_limit');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_admin');
        });
    }
};

