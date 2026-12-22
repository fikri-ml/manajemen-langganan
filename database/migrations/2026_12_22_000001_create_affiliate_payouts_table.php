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
        Schema::table('affiliates', function (Blueprint $table) {
            $table->decimal('pending_balance', 15, 2)->default(0)->after('clicks_count');
            $table->decimal('available_balance', 15, 2)->default(0)->after('pending_balance');
            $table->decimal('held_balance', 15, 2)->default(0)->after('available_balance');
            $table->decimal('total_paid_out', 15, 2)->default(0)->after('held_balance');
        });

        // Non-destructively backfill existing commission balances
        $affiliates = DB::table('affiliates')->select('id')->get();
        foreach ($affiliates as $affiliate) {
            $pending = (float) DB::table('affiliate_commissions')
                ->where('affiliate_id', $affiliate->id)
                ->where('status', 'pending')
                ->sum('commission_amount');

            $approved = (float) DB::table('affiliate_commissions')
                ->where('affiliate_id', $affiliate->id)
                ->where('status', 'approved')
                ->sum('commission_amount');

            DB::table('affiliates')
                ->where('id', $affiliate->id)
                ->update([
                    'pending_balance' => $pending,
                    'available_balance' => $approved,
                ]);
        }

        Schema::create('affiliate_payouts', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->foreignUlid('affiliate_id')->constrained('affiliates')->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('payout_number', 40)->unique();
            $table->decimal('amount', 15, 2);
            $table->string('bank_name', 100);
            $table->string('account_number', 60);
            $table->string('account_holder', 150);
            $table->enum('status', ['pending', 'approved', 'paid', 'rejected'])->default('pending')->index();
            $table->text('notes')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->foreignUlid('processed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('affiliate_payouts');

        Schema::table('affiliates', function (Blueprint $table) {
            $table->dropColumn([
                'pending_balance',
                'available_balance',
                'held_balance',
                'total_paid_out',
            ]);
        });
    }
};
