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
        // 1. Payment Categories (CASH, BANK_TRANSFER, VIRTUAL_ACCOUNT, EWALLET_QRIS, CONVENIENCE_STORE)
        Schema::create('payment_categories', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->text('description')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->softDeletes();
            $table->timestamps();
        });

        // 2. Payment Providers (CASH_OFFLINE, MOOTA, TRIPAY, DOKU, MIDTRANS)
        Schema::create('payment_providers', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('name');
            $table->string('driver_class')->nullable();
            $table->json('config')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 3. Master Banks (BCA, MANDIRI, QRIS, CASH, etc.)
        Schema::create('payment_banks', function (Blueprint $table) {
            $table->string('id')->primary(); // Kode bank e.g. BCA, MANDIRI, QRIS
            $table->string('name');
            $table->string('logo')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 4. Payment Methods (bca_va, qris_doku, bca_moota, cash_offline)
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('payment_category_id');
            $table->foreign('payment_category_id')->references('id')->on('payment_categories')->cascadeOnDelete();
            $table->string('payment_provider_id');
            $table->foreign('payment_provider_id')->references('id')->on('payment_providers')->cascadeOnDelete();
            $table->string('payment_bank_id')->nullable();
            $table->foreign('payment_bank_id')->references('id')->on('payment_banks')->nullOnDelete();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('account_number')->nullable();
            $table->string('account_holder')->nullable();
            $table->text('instructions')->nullable();
            $table->decimal('fee_flat', 15, 2)->default(0);
            $table->decimal('fee_percent', 5, 2)->default(0);
            $table->string('fee_bearer')->default('DONOR');
            $table->decimal('min_amount', 15, 2)->default(10000);
            $table->decimal('max_amount', 15, 2)->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->softDeletes();
            $table->timestamps();
        });

        // 5. Transactions (Donations & Purchases)
        Schema::create('transactions', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('transaction_number')->unique();
            $table->foreignUlid('donor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUlid('payment_method_id')->nullable()->constrained('payment_methods')->nullOnDelete();
            $table->string('payment_provider_id')->nullable();
            $table->foreign('payment_provider_id')->references('id')->on('payment_providers')->nullOnDelete();
            
            $table->string('donor_name');
            $table->string('donor_email')->nullable();
            $table->string('donor_phone')->nullable();
            $table->boolean('is_anonymous')->default(false);
            
            $table->decimal('amount', 15, 2);
            $table->decimal('unique_code', 15, 2)->default(0);
            $table->decimal('fee_amount', 15, 2)->default(0);
            $table->decimal('total_amount', 15, 2);
            
            $table->enum('payment_status', ['PENDING', 'PAID', 'EXPIRED', 'FAILED', 'REFUNDED'])->default('PENDING');
            $table->string('provider_reference')->nullable();
            $table->json('provider_payload')->nullable();
            $table->json('payment_instructions')->nullable();
            
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('expired_at')->nullable();
            $table->text('notes')->nullable();
            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('transactions');
        Schema::dropIfExists('payment_methods');
        Schema::dropIfExists('payment_banks');
        Schema::dropIfExists('payment_providers');
        Schema::dropIfExists('payment_categories');
    }
};
