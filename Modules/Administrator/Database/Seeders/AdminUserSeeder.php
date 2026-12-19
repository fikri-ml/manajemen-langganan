<?php

namespace Modules\Administrator\Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $superadminUser = User::updateOrCreate(
            ['email' => 'superadmin@subsengine.id'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('password'),
                'role' => 'Superadmin',
                'phone' => '+6281234567890',
                'status' => 'Active',
                'email_verified_at' => now(),
            ]
        );

        $adminUser = User::updateOrCreate(
            ['email' => 'admin@subsengine.id'],
            [
                'name' => 'Admin',
                'password' => Hash::make('password'),
                'role' => 'Admin',
                'phone' => '+6281987654321',
                'status' => 'Active',
                'email_verified_at' => now(),
            ]
        );

        $billingUser = User::updateOrCreate(
            ['email' => 'billing@subsengine.id'],
            [
                'name' => 'Billing Finance',
                'password' => Hash::make('password'),
                'role' => 'Finance',
                'phone' => '+6282111223344',
                'status' => 'Active',
                'email_verified_at' => now(),
            ]
        );

        // Sync roles idempotently (fallback if AdminUserSeeder is executed standalone)
        $superadminRole = Role::firstOrCreate(
            ['slug' => 'superadmin'],
            [
                'name' => 'Superadmin',
                'description' => 'Akses tertinggi sistem dengan bypass otorisasi penuh.',
                'is_superadmin' => true,
                'is_default' => true,
            ]
        );
        $superadminUser->roles()->sync([$superadminRole->id]);

        $adminRole = Role::where('slug', 'admin')->first();
        if ($adminRole) {
            $adminUser->roles()->sync([$adminRole->id]);
        }

        $financeRole = Role::where('slug', 'finance')->first();
        if ($financeRole) {
            $billingUser->roles()->sync([$financeRole->id]);
        }
    }
}
