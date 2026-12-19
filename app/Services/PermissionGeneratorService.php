<?php

namespace App\Services;

use App\Models\Action;
use App\Models\Menu;
use App\Models\Permission;

class PermissionGeneratorService
{
    /**
     * Auto generate permissions for a specific menu and list of action codes.
     */
    public static function generateForMenu(Menu $menu, ?array $actionCodes = null): void
    {
        $actions = $actionCodes 
            ? Action::whereIn('code', $actionCodes)->get() 
            : Action::all();

        foreach ($actions as $action) {
            $permissionName = "{$menu->slug}.{$action->code}";
            Permission::firstOrCreate(
                [
                    'menu_id' => $menu->id,
                    'action_id' => $action->id,
                ],
                [
                    'name' => $permissionName,
                    'label' => "{$action->label} - {$menu->name}",
                ]
            );
        }
    }
}
