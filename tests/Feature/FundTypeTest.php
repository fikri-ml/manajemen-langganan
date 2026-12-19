<?php

namespace Tests\Feature;

use App\Models\FundType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FundTypeTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;

    protected function setUp(): void
    {
        parent::setUp();

        $role = \App\Models\Role::create([
            'name' => 'Superadmin',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->adminUser = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->adminUser->roles()->attach($role);
    }

    public function test_can_list_fund_types(): void
    {
        FundType::create([
            'id' => 'ZAKAT',
            'name' => 'Zakat',
            'description' => 'Dana zakat',
            'active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('admin.fund-types.index'));

        $response->assertStatus(200);
    }

    public function test_can_create_fund_type_with_uppercase_string_id(): void
    {
        $response = $this->actingAs($this->adminUser)
            ->post(route('admin.fund-types.store'), [
                'name' => 'Wakaf',
                'description' => 'Dana wakaf produktif',
                'active' => true,
            ]);

        $response->assertRedirect();
        
        $this->assertDatabaseHas('fund_types', [
            'id' => 'WAKAF',
            'name' => 'Wakaf',
            'active' => 1,
        ]);

        $fundType = FundType::find('WAKAF');
        $this->assertNotNull($fundType);
        $this->assertEquals('WAKAF', $fundType->id);
    }

    public function test_can_update_fund_type(): void
    {
        $fundType = FundType::create([
            'id' => 'SEDEKAH_SUBUH',
            'name' => 'Sedekah Subuh',
            'description' => 'Sedekah waktu subuh',
            'active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->put(route('admin.fund-types.update', $fundType->id), [
                'name' => 'Sedekah Subuh Updated',
                'description' => 'Deskripsi baru',
                'active' => false,
            ]);

        $response->assertRedirect();
        
        $this->assertDatabaseHas('fund_types', [
            'id' => 'SEDEKAH_SUBUH',
            'name' => 'Sedekah Subuh Updated',
            'active' => 0,
        ]);
    }

    public function test_can_delete_fund_type(): void
    {
        $fundType = FundType::create([
            'id' => 'HIBAH',
            'name' => 'Hibah',
            'description' => 'Dana hibah',
            'active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->delete(route('admin.fund-types.destroy', $fundType->id));

        $response->assertRedirect();
        
        $this->assertDatabaseMissing('fund_types', [
            'id' => 'HIBAH',
        ]);
    }
}
