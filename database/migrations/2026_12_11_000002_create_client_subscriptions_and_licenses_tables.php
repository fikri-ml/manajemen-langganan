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
        Schema::create('client_subscriptions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUlid('subscription_product_id')->constrained('subscription_products')->cascadeOnDelete();
            $table->string('client_name');
            $table->string('billing_email');
            $table->string('target_domain');
            $table->unsignedSmallInteger('duration_months')->default(1);
            $table->decimal('amount', 15, 2)->default(0);
            $table->decimal('setup_fee', 15, 2)->default(0);
            $table->enum('status', ['PENDING', 'ACTIVE', 'GRACE_PERIOD', 'SUSPENDED', 'EXPIRED'])->default('PENDING');
            $table->timestamp('starts_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('grace_ends_at')->nullable();
            $table->boolean('auto_renew')->default(false);
            $table->timestamps();
        });

        Schema::create('client_licenses', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('client_subscription_id')->constrained('client_subscriptions')->cascadeOnDelete();
            $table->string('license_key')->unique();
            $table->string('bound_domain');
            $table->enum('status', ['ACTIVE', 'GRACE_PERIOD', 'SUSPENDED', 'REVOKED'])->default('ACTIVE');
            $table->timestamp('last_verified_at')->nullable();
            $table->timestamps();
        });

        Schema::table('transactions', function (Blueprint $table) {
            $table->foreignUlid('client_subscription_id')
                ->nullable()
                ->after('donor_id')
                ->constrained('client_subscriptions')
                ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('client_subscription_id');
        });

        Schema::dropIfExists('client_licenses');
        Schema::dropIfExists('client_subscriptions');
    }
};
