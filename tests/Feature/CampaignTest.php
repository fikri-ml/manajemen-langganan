<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CampaignTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $role = Role::create([
            'name' => 'Superadmin',
            'slug' => 'superadmin',
            'is_superadmin' => true,
        ]);

        $this->user = User::factory()->create([
            'role' => 'Administrator',
        ]);
        $this->user->roles()->attach($role);
    }

    public function test_can_view_campaigns_page(): void
    {
        $response = $this->actingAs($this->user)->get('/dns-admin/campaigns');

        $response->assertStatus(200);
    }

    public function test_can_create_timed_campaign(): void
    {
        $data = [
            'title' => 'Campaign Batas Waktu Test',
            'campaign_type' => 'TIMED',
            'target_amount' => 50000000,
            'start_date' => '2026-10-01',
            'end_date' => '2026-12-31',
            'status' => 'PUBLISHED',
            'description' => 'Deskripsi test timed campaign',
        ];

        $response = $this->actingAs($this->user)->post('/dns-admin/campaigns', $data);

        $response->assertRedirect();
        $this->assertDatabaseHas('campaigns', [
            'title' => 'Campaign Batas Waktu Test',
            'slug' => 'campaign-batas-waktu-test',
            'campaign_type' => 'TIMED',
            'target_amount' => 50000000,
            'end_date' => '2026-12-31',
            'status' => 'PUBLISHED',
        ]);
    }

    public function test_can_create_open_goal_campaign(): void
    {
        $data = [
            'title' => 'Campaign Open Goal Test',
            'campaign_type' => 'OPEN_GOAL',
            'target_amount' => 0,
            'start_date' => '2026-10-01',
            'end_date' => '2026-12-31', // should be set to null by service
            'status' => 'DRAFT',
            'description' => 'Deskripsi test open goal campaign',
        ];

        $response = $this->actingAs($this->user)->post('/dns-admin/campaigns', $data);

        $response->assertRedirect();
        $this->assertDatabaseHas('campaigns', [
            'title' => 'Campaign Open Goal Test',
            'slug' => 'campaign-open-goal-test',
            'campaign_type' => 'OPEN_GOAL',
            'end_date' => null,
            'status' => 'DRAFT',
        ]);
    }

    public function test_can_update_campaign(): void
    {
        $campaign = Campaign::create([
            'title' => 'Campaign Lama',
            'slug' => 'campaign-lama',
            'campaign_type' => 'TIMED',
            'target_amount' => 10000000,
            'status' => 'DRAFT',
        ]);

        $updateData = [
            'title' => 'Campaign Diperbarui',
            'slug' => 'campaign-diperbarui',
            'campaign_type' => 'TIMED',
            'target_amount' => 20000000,
            'status' => 'PUBLISHED',
        ];

        $response = $this->actingAs($this->user)->put("/dns-admin/campaigns/{$campaign->id}", $updateData);

        $response->assertRedirect();
        $this->assertDatabaseHas('campaigns', [
            'id' => $campaign->id,
            'title' => 'Campaign Diperbarui',
            'target_amount' => 20000000,
            'status' => 'PUBLISHED',
        ]);
    }

    public function test_can_delete_campaign(): void
    {
        $campaign = Campaign::create([
            'title' => 'Campaign Hapus',
            'slug' => 'campaign-hapus',
            'campaign_type' => 'TIMED',
            'status' => 'DRAFT',
        ]);

        $response = $this->actingAs($this->user)->delete("/dns-admin/campaigns/{$campaign->id}");

        $response->assertRedirect();
        $this->assertDatabaseMissing('campaigns', [
            'id' => $campaign->id,
        ]);
    }
}
