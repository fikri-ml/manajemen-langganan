<?php

use App\Models\Menu;
use App\Models\Permission;
use App\Models\Role;
use App\Services\PermissionGeneratorService;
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
        Schema::table('affiliate_payouts', function (Blueprint $table) {
            $table->string('transfer_proof_path')->nullable()->after('rejection_reason');
            $table->text('admin_note')->nullable()->after('transfer_proof_path');
            $table->foreignUlid('reviewed_by')->nullable()->after('processed_by_user_id')->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable()->after('reviewed_by');
        });

        // Non-destructively register menu & permissions for existing roles
        $billingParent = Menu::where('slug', 'billing-module')->first();
        if ($billingParent) {
            $menu = Menu::firstOrCreate(
                ['slug' => 'affiliate-payouts'],
                [
                    'parent_id' => $billingParent->id,
                    'name' => 'Pencairan Affiliate',
                    'route' => 'admin.affiliate-payouts.index',
                    'icon' => 'ki-outline ki-wallet',
                    'order' => 3,
                    'is_active' => true,
                ]
            );

            PermissionGeneratorService::generateForMenu($menu);

            $permIds = Permission::where('menu_id', $menu->id)->pluck('id')->all();
            if (! empty($permIds)) {
                $roles = Role::whereIn('slug', ['superadmin', 'admin', 'finance'])->get();
                foreach ($roles as $role) {
                    $role->permissions()->syncWithoutDetaching($permIds);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('affiliate_payouts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropColumn([
                'transfer_proof_path',
                'admin_note',
                'reviewed_at',
            ]);
        });
    }
};
