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
        Schema::table('links', function (Blueprint $table) {
            if (! Schema::hasColumn('links', 'has_qr')) {
                $table->boolean('has_qr')->default(false)->after('og_image_url');
            }

            if (! Schema::hasIndex('links', ['has_qr'])) {
                $table->index('has_qr');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('links', function (Blueprint $table) {
            $table->dropColumn('has_qr');
        });
    }
};
