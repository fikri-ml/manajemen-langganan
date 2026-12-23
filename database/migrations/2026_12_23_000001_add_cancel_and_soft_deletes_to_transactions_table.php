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
        if (DB::getDriverName() === 'mysql') {
            $tableName = DB::getTablePrefix() . 'transactions';
            DB::statement(
                "ALTER TABLE `{$tableName}` MODIFY COLUMN `payment_status` ENUM('PENDING', 'PAID', 'CANCELLED', 'EXPIRED', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING'"
            );
        }

        Schema::table('transactions', function (Blueprint $table) {
            $table->timestamp('cancelled_at')->nullable()->after('paid_at');
            $table->text('cancel_reason')->nullable()->after('cancelled_at');
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn(['cancelled_at', 'cancel_reason']);
        });

        if (DB::getDriverName() === 'mysql') {
            $tableName = DB::getTablePrefix() . 'transactions';
            DB::statement(
                "ALTER TABLE `{$tableName}` MODIFY COLUMN `payment_status` ENUM('PENDING', 'PAID', 'EXPIRED', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING'"
            );
        }
    }
};
