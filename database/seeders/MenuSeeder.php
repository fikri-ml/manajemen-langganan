<?php

namespace Database\Seeders;

use App\Models\Menu;
use App\Services\PermissionGeneratorService;
use Illuminate\Database\Seeder;

class MenuSeeder extends Seeder
{
    /**
     * Seed SUBSENGINE // BILLING application menus tree with CRUD permissions.
     */
    public function run(): void
    {
        $menusStructure = [
            [
                'name' => 'Dashboard Overview',
                'slug' => 'dashboard',
                'route' => 'admin.dashboard',
                'icon' => 'ki-outline ki-home-2',
                'order' => 1,
                'children' => [],
            ],
            [
                'name' => 'Katalog & Produk',
                'slug' => 'catalog-module',
                'route' => null,
                'icon' => 'ki-outline ki-package text-primary',
                'order' => 2,
                'children' => [
                    [
                        'name' => 'Daftar Produk & Paket',
                        'slug' => 'products',
                        'route' => 'admin.products.index',
                        'icon' => 'ki-outline ki-package',
                        'order' => 1,
                    ],
                ],
            ],
            [
                'name' => 'Langganan & Lisensi',
                'slug' => 'subscription-module',
                'route' => null,
                'icon' => 'ki-outline ki-key text-success',
                'order' => 3,
                'children' => [
                    [
                        'name' => 'Data Langganan Klien',
                        'slug' => 'subscriptions',
                        'route' => 'admin.subscriptions.index',
                        'icon' => 'ki-outline ki-abstract-26',
                        'order' => 1,
                    ],
                    [
                        'name' => 'License Key & Domain',
                        'slug' => 'licenses',
                        'route' => 'admin.licenses.index',
                        'icon' => 'ki-outline ki-key',
                        'order' => 2,
                    ],
                ],
            ],
            [
                'name' => 'Transaksi & Tagihan',
                'slug' => 'billing-module',
                'route' => null,
                'icon' => 'ki-outline ki-wallet text-warning',
                'order' => 4,
                'children' => [
                    [
                        'name' => 'Riwayat Invoice',
                        'slug' => 'transactions',
                        'route' => 'admin.transactions.index',
                        'icon' => 'ki-outline ki-document',
                        'order' => 1,
                    ],
                    [
                        'name' => 'Payment Gateway',
                        'slug' => 'payments',
                        'route' => 'admin.payments.index',
                        'icon' => 'ki-outline ki-credit-cart',
                        'order' => 2,
                    ],
                    [
                        'name' => 'Pencairan Affiliate',
                        'slug' => 'affiliate-payouts',
                        'route' => 'admin.affiliate-payouts.index',
                        'icon' => 'ki-outline ki-wallet',
                        'order' => 3,
                    ],
                ],
            ],
            [
                'name' => 'User & Access',
                'slug' => 'rbac-module',
                'route' => null,
                'icon' => 'ki-outline ki-shield-tick text-info',
                'order' => 5,
                'children' => [
                    [
                        'name' => 'Kelola User',
                        'slug' => 'users',
                        'route' => 'admin.users.index',
                        'icon' => 'ki-outline ki-profile-user',
                        'order' => 1,
                    ],
                    [
                        'name' => 'Role & Otorisasi',
                        'slug' => 'roles',
                        'route' => 'admin.roles.index',
                        'icon' => 'ki-outline ki-shield-tick',
                        'order' => 2,
                    ],
                    [
                        'name' => 'Master Menu',
                        'slug' => 'menus',
                        'route' => 'admin.menus.index',
                        'icon' => 'ki-outline ki-category',
                        'order' => 3,
                    ],
                ],
            ],
            [
                'name' => 'Pengaturan Sistem',
                'slug' => 'system-settings-module',
                'route' => null,
                'icon' => 'ki-outline ki-setting-2 text-primary',
                'order' => 6,
                'children' => [
                    [
                        'name' => 'Pengaturan Web',
                        'slug' => 'web-settings',
                        'route' => 'admin.web-settings.index',
                        'icon' => 'ki-outline ki-setting-2',
                        'order' => 1,
                    ],
                    [
                        'name' => 'Identitas & Branding',
                        'slug' => 'settings',
                        'route' => 'admin.settings',
                        'icon' => 'ki-outline ki-geolocation',
                        'order' => 2,
                    ],
                ],
            ],
        ];

        $activeSlugs = [];

        foreach ($menusStructure as $m) {
            $childrenData = $m['children'] ?? [];
            unset($m['children']);
            $m['parent_id'] = null;
            $m['is_active'] = true;

            $parentMenu = Menu::updateOrCreate(['slug' => $m['slug']], $m);
            $activeSlugs[] = $parentMenu->slug;
            PermissionGeneratorService::generateForMenu($parentMenu);

            foreach ($childrenData as $ch) {
                $ch['parent_id'] = $parentMenu->id;
                $ch['is_active'] = true;

                $childMenu = Menu::updateOrCreate(['slug' => $ch['slug']], $ch);
                $activeSlugs[] = $childMenu->slug;
                PermissionGeneratorService::generateForMenu($childMenu);
            }
        }

        // Delete legacy donation/qurban/example menus so Master Menu only contains SUBSENGINE // BILLING
        Menu::whereNotIn('slug', $activeSlugs)->delete();
    }
}
