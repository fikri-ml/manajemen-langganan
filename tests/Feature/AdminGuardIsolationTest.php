<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Inertia\Testing\AssertableInertia as Assert;
use Modules\Administrator\Database\Seeders\AdminUserSeeder;
use Tests\TestCase;

class AdminGuardIsolationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed([
            RbacSeeder::class,
            AdminUserSeeder::class,
        ]);
    }

    public function test_member_logged_in_on_main_page_is_redirected_to_admin_login_not_403(): void
    {
        $member = User::factory()->create([
            'email' => 'member@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        // Log in as member via main page login
        $this->post('/client/login', [
            'email' => $member->email,
            'password' => 'secret1234',
        ])->assertRedirect(route('client.billing.portal'));

        // Member is authenticated on web guard, NOT on admin guard
        $this->assertTrue(Auth::guard('web')->check());
        $this->assertFalse(Auth::guard('admin')->check());

        // Opening /dns-admin or /dns-admin/users redirects to /dns-admin/login (no 403!)
        $this->get('/dns-admin')->assertRedirect('/dns-admin/login');
        $this->get('/dns-admin/users')->assertRedirect('/dns-admin/login');

        // Member can view the /dns-admin/login page while logged in on the main page
        $this->get('/dns-admin/login')->assertOk();
    }

    public function test_member_cannot_authenticate_on_admin_login_endpoint(): void
    {
        $member = User::factory()->create([
            'email' => 'member-only@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        $response = $this->post('/dns-admin/login', [
            'email' => $member->email,
            'password' => 'secret1234',
        ]);

        $response->assertSessionHasErrors('email');
        $this->assertFalse(Auth::guard('admin')->check());
    }

    public function test_admin_and_superadmin_can_login_and_access_dns_admin(): void
    {
        $this->post('/dns-admin/login', [
            'email' => 'superadmin@subsengine.id',
            'password' => 'password',
        ])->assertRedirect('/dns-admin');

        $this->assertTrue(Auth::guard('admin')->check());
        $this->get('/dns-admin')->assertOk();
        $this->get('/dns-admin/users')->assertOk();

        // Logout admin without breaking separate web session
        $member = User::factory()->create(['role' => 'Member', 'status' => 'Active']);
        Auth::guard('web')->login($member);

        $this->post('/dns-admin/logout')->assertRedirect('/dns-admin/login');
        $this->assertFalse(Auth::guard('admin')->check());
        $this->assertTrue(Auth::guard('web')->check());
    }

    public function test_admin_and_member_can_stay_logged_in_simultaneously_and_logout_independently(): void
    {
        $member = User::factory()->create([
            'email' => 'dual-member@subsengine.test',
            'password' => 'secret1234',
            'role' => 'Member',
            'status' => 'Active',
        ]);

        // 1. Login Admin and Member in the same browser session (forwarding exact session cookie like a browser)
        $cookieName = config('session.cookie');

        $adminLoginRes = $this->post('/dns-admin/login', [
            'email' => 'superadmin@subsengine.id',
            'password' => 'password',
        ])->assertRedirect('/dns-admin');
        $cookieVal = $adminLoginRes->getCookie($cookieName, false)?->getValue();

        $memberLoginRes = $this->withUnencryptedCookie($cookieName, $cookieVal)->post('/client/login', [
            'email' => $member->email,
            'password' => 'secret1234',
        ])->assertRedirect(route('client.billing.portal'));
        $cookieVal = $memberLoginRes->getCookie($cookieName, false)?->getValue() ?? $cookieVal;

        $this->assertTrue(Auth::guard('admin')->check());
        $this->assertTrue(Auth::guard('web')->check());

        // 2. Both auth.admin and auth.member are shared independently
        $this->withUnencryptedCookie($cookieName, $cookieVal)->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.member.email', $member->email)
                ->where('auth.admin.email', 'superadmin@subsengine.id')
            );

        $this->withUnencryptedCookie($cookieName, $cookieVal)->get('/dns-admin')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('auth.admin.email', 'superadmin@subsengine.id')
                ->where('auth.admin.is_superadmin', true)
                ->where('auth.member.email', $member->email)
            );

        // 3. Logging out Member does NOT log out Admin
        $memberLogoutRes = $this->withUnencryptedCookie($cookieName, $cookieVal)->post('/billing/logout')->assertRedirect('/');
        $cookieVal = $memberLogoutRes->getCookie($cookieName, false)?->getValue() ?? $cookieVal;
        $this->assertFalse(Auth::guard('web')->check());
        $this->assertTrue(Auth::guard('admin')->check());
        $this->withUnencryptedCookie($cookieName, $cookieVal)->get('/dns-admin')->assertOk();

        // 4. Re-login Member, then logout Admin -> Member stays logged in
        $reloginRes = $this->withUnencryptedCookie($cookieName, $cookieVal)->post('/client/login', [
            'email' => $member->email,
            'password' => 'secret1234',
        ])->assertRedirect(route('client.billing.portal'));
        $cookieVal = $reloginRes->getCookie($cookieName, false)?->getValue() ?? $cookieVal;

        $adminLogoutRes = $this->withUnencryptedCookie($cookieName, $cookieVal)->post('/dns-admin/logout')->assertRedirect('/dns-admin/login');
        $cookieVal = $adminLogoutRes->getCookie($cookieName, false)?->getValue() ?? $cookieVal;
        $this->assertFalse(Auth::guard('admin')->check());
        $this->assertTrue(Auth::guard('web')->check());
        $this->withUnencryptedCookie($cookieName, $cookieVal)->get('/billing/portal')->assertOk();
    }
}
