<?php

namespace Database\Seeders;

use App\Models\Action;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;

class RbacSeeder extends Seeder
{
    /**
     * Seed actions, menus, permissions, and roles.
     */
    public function run(): void
    {
        // 1. Master Actions
        $actions = [
            ['code' => 'view',     'label' => 'Lihat Data / Menu', 'description' => 'Melihat list & detail data'],
            ['code' => 'create',   'label' => 'Tambah Data Baru', 'description' => 'Membuat data baru'],
            ['code' => 'edit',     'label' => 'Ubah Data', 'description' => 'Memperbarui data yang ada'],
            ['code' => 'delete',   'label' => 'Hapus Data', 'description' => 'Menghapus data'],
            ['code' => 'export',   'label' => 'Export Data (Excel/PDF)', 'description' => 'Mengeksport data'],
            ['code' => 'print',    'label' => 'Cetak Dokumen', 'description' => 'Mencetak dokumen / kwitansi'],
            ['code' => 'verify',   'label' => 'Verifikasi Pembayaran', 'description' => 'Memverifikasi bukti transfer / invoice'],
            ['code' => 'disburse', 'label' => 'Pencairan / Settlement', 'description' => 'Menyetujui pencairan atau settlement dana'],
            ['code' => 'refund',   'label' => 'Pengembalian Dana', 'description' => 'Mengembalikan dana (refund)'],
            ['code' => 'approve',  'label' => 'Persetujuan / Approval', 'description' => 'Memberikan persetujuan umum'],
        ];

        foreach ($actions as $act) {
            Action::updateOrCreate(['code' => $act['code']], $act);
        }

        // 2. Seed Menus via MenuSeeder
        $this->call(MenuSeeder::class);

        // 3. Default Protected Roles
        $superadminRole = Role::updateOrCreate(
            ['slug' => 'superadmin'],
            [
                'name' => 'Superadmin',
                'description' => 'Akses tertinggi sistem dengan bypass otorisasi penuh.',
                'is_superadmin' => true,
                'is_default' => true,
            ]
        );

        $adminRole = Role::updateOrCreate(
            ['slug' => 'admin'],
            [
                'name' => 'Admin',
                'description' => 'Administrator organisasi yang mengelola operasional harian.',
                'is_superadmin' => false,
                'is_default' => true,
            ]
        );

        $financeRole = Role::updateOrCreate(
            ['slug' => 'finance'],
            [
                'name' => 'Finance',
                'description' => 'Tim billing & keuangan yang mengelola transaksi, invoice, dan langganan.',
                'is_superadmin' => false,
                'is_default' => true,
            ]
        );

        // 4. Sync permissions idempotently
        $allPermissionIds = Permission::pluck('id')->all();
        $superadminRole->permissions()->sync($allPermissionIds);
        $adminRole->permissions()->sync($allPermissionIds);

        $financePermissionIds = Permission::where(function ($query) {
            $query->where('name', 'like', 'dashboard.%')
                ->orWhere('name', 'like', 'transactions.%')
                ->orWhere('name', 'like', 'payments.%')
                ->orWhere('name', 'like', 'subscriptions.%')
                ->orWhereIn('name', ['licenses.view', 'products.view']);
        })->pluck('id')->all();
        $financeRole->permissions()->sync($financePermissionIds);

        // 5. Sync existing admin users to their roles (idempotent when run standalone)
        $roleAssignments = [
            'superadmin@subsengine.id' => $superadminRole,
            'admin@subsengine.id' => $adminRole,
            'billing@subsengine.id' => $financeRole,
        ];

        foreach ($roleAssignments as $email => $role) {
            $user = User::where('email', $email)->first();
            if ($user) {
                $user->roles()->sync([$role->id]);
            }
        }

        Cache::flush();
    }
}
