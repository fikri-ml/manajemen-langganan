<?php

namespace Tests\Feature;

use App\Models\FundCategory;
use App\Models\FundType;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FundCategoryTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;
    protected FundType $fundType;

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

        $this->fundType = FundType::create([
            'id' => 'ZAKAT',
            'name' => 'Zakat',
            'description' => 'Dana zakat',
            'active' => true,
        ]);
    }

    public function test_can_list_fund_categories(): void
    {
        FundCategory::create([
            'id' => 'ZAKAT_MAAL',
            'fund_type_id' => $this->fundType->id,
            'name' => 'Zakat Maal',
            'description' => 'Zakat harta',
            'calculation_method' => 'percentage',
            'rate' => 2.5,
            'nisab_method' => 'gold_85g',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->get(route('admin.fund-categories.index'));

        $response->assertStatus(200);
    }

    public function test_can_create_fund_category_with_uppercase_string_id(): void
    {
        $response = $this->actingAs($this->adminUser)
            ->post(route('admin.fund-categories.store'), [
                'fund_type_id' => $this->fundType->id,
                'name' => 'Zakat Fitrah',
                'description' => 'Zakat fitrah per jiwa',
                'calculation_method' => 'fixed',
                'rate' => 45000,
                'nisab_method' => 'none',
                'is_active' => true,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('fund_categories', [
            'id' => 'ZAKAT_FITRAH',
            'name' => 'Zakat Fitrah',
            'fund_type_id' => $this->fundType->id,
            'is_active' => 1,
        ]);

        $category = FundCategory::find('ZAKAT_FITRAH');
        $this->assertNotNull($category);
        $this->assertEquals('ZAKAT_FITRAH', $category->id);
    }

    public function test_duplicate_id_triggers_validation_error(): void
    {
        FundCategory::create([
            'id' => 'ZAKAT_FITRAH',
            'fund_type_id' => $this->fundType->id,
            'name' => 'Zakat Fitrah',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->post(route('admin.fund-categories.store'), [
                'fund_type_id' => $this->fundType->id,
                'name' => 'Zakat Fitrah',
                'description' => 'Zakat fitrah duplikat',
                'is_active' => true,
            ]);

        $response->assertSessionHasErrors(['id', 'name']);
    }

    public function test_can_update_fund_category(): void
    {
        $category = FundCategory::create([
            'id' => 'ZAKAT_TABUNGAN',
            'fund_type_id' => $this->fundType->id,
            'name' => 'Zakat Tabungan',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->put(route('admin.fund-categories.update', $category->id), [
                'fund_type_id' => $this->fundType->id,
                'name' => 'Zakat Tabungan & Deposito',
                'description' => 'Zakat simpanan bank',
                'is_active' => false,
            ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('fund_categories', [
            'id' => 'ZAKAT_TABUNGAN',
            'name' => 'Zakat Tabungan & Deposito',
            'is_active' => 0,
        ]);
    }

    public function test_can_delete_fund_category(): void
    {
        $category = FundCategory::create([
            'id' => 'KAT_SEMENTARA',
            'fund_type_id' => $this->fundType->id,
            'name' => 'Kategori Sementara',
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->adminUser)
            ->delete(route('admin.fund-categories.destroy', $category->id));

        $response->assertRedirect();

        $this->assertDatabaseMissing('fund_categories', [
            'id' => 'KAT_SEMENTARA',
        ]);
    }
}
