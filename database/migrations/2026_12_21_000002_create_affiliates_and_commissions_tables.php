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
        Schema::create('affiliates', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('referral_code', 32)->unique();
            $table->boolean('is_active')->default(true);
            $table->unsignedBigInteger('clicks_count')->default(0);
            $table->timestamps();
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUlid('affiliate_id')
                ->nullable()
                ->after('client_subscription_id')
                ->constrained('affiliates')
                ->nullOnDelete();
            $table->string('referral_code_used', 32)
                ->nullable()
                ->after('affiliate_id')
                ->index();
        });

        Schema::create('affiliate_commissions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('affiliate_id')->constrained('affiliates')->cascadeOnDelete();
            $table->foreignUlid('transaction_id')->unique()->constrained('transactions')->cascadeOnDelete();
            $table->foreignUlid('referred_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('referral_code', 32);
            $table->decimal('order_amount', 15, 2)->default(0);
            $table->decimal('commission_rate', 5, 2)->default(10.00);
            $table->decimal('commission_amount', 15, 2)->default(0);
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('affiliate_commissions');

        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('affiliate_id');
            $table->dropColumn('referral_code_used');
        });

        Schema::dropIfExists('affiliates');
    }
};
