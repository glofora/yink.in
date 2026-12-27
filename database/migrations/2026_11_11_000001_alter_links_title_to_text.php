<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Widen links.title to TEXT so full multi-byte UTF-8 meta titles fit without truncation.
     */
    public function up(): void
    {
        if (in_array(Schema::getColumnType('links', 'title'), ['text', 'mediumtext', 'longtext'], true)) {
            return;
        }

        Schema::table('links', function (Blueprint $table) {
            $table->text('title')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('links', function (Blueprint $table) {
            $table->string('title', 255)->nullable()->change();
        });
    }
};
