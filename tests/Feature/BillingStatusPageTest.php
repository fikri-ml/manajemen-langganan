<?php

namespace Tests\Feature;

use App\Models\Transaction;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BillingStatusPageTest extends TestCase
{
    use DatabaseTransactions;

    public function test_member_can_view_clean_billing_status_page_without_simulation_or_webhook_debug_props(): void
    {
        $member = User::query()->create([
            'name' => 'Test Member',
            'email' => 'member-' . Str::random(8) . '@example.test',
            'password' => Hash::make('password123'),
            'role' => 'member',
        ]);

        $invoiceNumber = 'INV-TEST-' . strtoupper(Str::random(6));

        $transaction = Transaction::query()->create([
            'transaction_number' => $invoiceNumber,
            'donor_id' => $member->id,
            'donor_name' => $member->name,
            'donor_email' => $member->email,
            'payment_provider_id' => null,
            'amount' => 150000,
            'total_amount' => 150000,
            'payment_status' => 'PENDING',
            'provider_reference' => 'REF-TEST-001',
            'payment_instructions' => [
                'title' => 'Transfer Bank',
                'account_number' => '1234567890',
                'account_holder' => 'PT Subsengine',
                'note' => 'Silakan selesaikan pembayaran sesuai instruksi di atas.',
            ],
        ]);

        $this->actingAs($member, 'web')
            ->get(route('client.billing.status', ['invoice' => $transaction->transaction_number]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Client/Billing/Status')
                ->where('invoice', $invoiceNumber)
                ->missing('canSimulatePayment')
                ->where('order.invoice', $invoiceNumber)
                ->where('order.payment_status', 'PENDING')
                ->where('order.provider_reference', 'REF-TEST-001')
                ->missing('order.webhook_endpoint')
            );
    }

    public function test_simulate_paid_endpoint_is_removed(): void
    {
        $member = User::query()->create([
            'name' => 'Test Member',
            'email' => 'member-' . Str::random(8) . '@example.test',
            'password' => Hash::make('password123'),
            'role' => 'member',
        ]);

        $invoiceNumber = 'INV-TEST-' . strtoupper(Str::random(6));

        Transaction::query()->create([
            'transaction_number' => $invoiceNumber,
            'donor_id' => $member->id,
            'donor_name' => $member->name,
            'donor_email' => $member->email,
            'payment_provider_id' => null,
            'amount' => 100000,
            'total_amount' => 100000,
            'payment_status' => 'PENDING',
        ]);

        $response = $this->actingAs($member, 'web')
            ->post("/billing/status/{$invoiceNumber}/simulate-paid");

        $this->assertTrue(in_array($response->getStatusCode(), [404, 405], true));
    }

    public function test_other_member_cannot_view_someone_elses_invoice_status(): void
    {
        $owner = User::query()->create([
            'name' => 'Owner Member',
            'email' => 'owner-' . Str::random(8) . '@example.test',
            'password' => Hash::make('password123'),
            'role' => 'member',
        ]);

        $other = User::query()->create([
            'name' => 'Other Member',
            'email' => 'other-' . Str::random(8) . '@example.test',
            'password' => Hash::make('password123'),
            'role' => 'member',
        ]);

        $invoiceNumber = 'INV-TEST-' . strtoupper(Str::random(6));

        Transaction::query()->create([
            'transaction_number' => $invoiceNumber,
            'donor_id' => $owner->id,
            'donor_name' => $owner->name,
            'donor_email' => $owner->email,
            'payment_provider_id' => null,
            'amount' => 100000,
            'total_amount' => 100000,
            'payment_status' => 'PENDING',
        ]);

        $this->actingAs($other, 'web')
            ->get(route('client.billing.status', ['invoice' => $invoiceNumber]))
            ->assertForbidden();
    }
}
