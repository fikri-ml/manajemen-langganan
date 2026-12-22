<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Http\Requests\Client\AffiliatePayoutStoreRequest;
use App\Services\Client\AffiliateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

class AffiliateController extends Controller
{
    public function __construct(
        protected AffiliateService $affiliateService
    ) {}

    /**
     * Public referral short link (/r/{code}) that captures valid affiliate code and redirects to catalog.
     */
    public function redirect(Request $request, string $code): RedirectResponse
    {
        $affiliate = $this->affiliateService->findValidByCode($code);

        if ($affiliate) {
            if ($request->user() && $this->affiliateService->isSelfReferral($affiliate, $request->user())) {
                $request->session()->forget('affiliate_ref');
                Cookie::queue(Cookie::forget('affiliate_ref'));

                return redirect('/')->with('error', AffiliateService::SELF_REFERRAL_MESSAGE);
            }

            $request->session()->put('affiliate_ref', $affiliate->referral_code);
            Cookie::queue('affiliate_ref', $affiliate->referral_code, 60 * 24 * 30);

            $clicked = (array) $request->session()->get('affiliate_ref_clicked', []);
            if (! in_array($affiliate->referral_code, $clicked, true)) {
                $this->affiliateService->recordClick($affiliate);
                $clicked[] = $affiliate->referral_code;
                $request->session()->put('affiliate_ref_clicked', $clicked);
            }
        }

        return redirect('/');
    }

    /**
     * Return affiliate summary for authenticated registered member.
     */
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan login terlebih dahulu.');

        return response()->json([
            'affiliate' => $this->affiliateService->getDashboardSummary($user),
        ]);
    }

    /**
     * Ensure/generate affiliate referral link for authenticated registered member.
     */
    public function generate(Request $request): JsonResponse|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user, 401, 'Silakan login terlebih dahulu.');

        $summary = $this->affiliateService->getDashboardSummary($user);

        if ($request->expectsJson()) {
            return response()->json(['affiliate' => $summary]);
        }

        return redirect()->back()->with('success', 'Link affiliate siap digunakan.');
    }

    /**
     * Return affiliate balance breakdown & payout history for authenticated member.
     */
    public function payouts(Request $request): JsonResponse
    {
        $user = $request->user('web');
        abort_unless($user, 401, 'Silakan login terlebih dahulu.');

        $summary = $this->affiliateService->getDashboardSummary($user);

        return response()->json([
            'balance' => [
                'pending_balance' => $summary['pending_balance'],
                'available_balance' => $summary['available_balance'],
                'held_balance' => $summary['held_balance'],
                'total_paid_out' => $summary['total_paid_out'],
                'minimum_payout' => $summary['minimum_payout'],
            ],
            'payouts' => $summary['payouts'],
        ]);
    }

    /**
     * Submit a member affiliate payout request with atomic balance hold.
     */
    public function storePayout(AffiliatePayoutStoreRequest $request): JsonResponse|RedirectResponse
    {
        $user = $request->user('web');
        abort_unless($user, 401, 'Silakan login terlebih dahulu.');

        $payout = $this->affiliateService->requestPayout($user, $request->validated());
        $summary = $this->affiliateService->getDashboardSummary($user);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Permintaan pencairan komisi berhasil diajukan.',
                'payout' => $payout,
                'affiliate' => $summary,
            ], 201);
        }

        return redirect()->back()->with('success', "Pengajuan pencairan {$payout->payout_number} berhasil dikirim.");
    }
}
