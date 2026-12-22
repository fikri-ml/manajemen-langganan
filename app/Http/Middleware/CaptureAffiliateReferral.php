<?php

namespace App\Http\Middleware;

use App\Services\Client\AffiliateService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Symfony\Component\HttpFoundation\Response;

class CaptureAffiliateReferral
{
    public function handle(Request $request, Closure $next): Response
    {
        $rawRef = $request->query('ref');

        if (is_string($rawRef) && trim($rawRef) !== '') {
            try {
                $affiliateService = app(AffiliateService::class);
                $affiliate = $affiliateService->findValidByCode($rawRef);

                if ($affiliate) {
                    if ($request->user() && $affiliateService->isSelfReferral($affiliate, $request->user())) {
                        $request->session()->forget('affiliate_ref');
                        Cookie::queue(Cookie::forget('affiliate_ref'));
                        $request->session()->flash('error', AffiliateService::SELF_REFERRAL_MESSAGE);
                    } else {
                        $request->session()->put('affiliate_ref', $affiliate->referral_code);
                        Cookie::queue('affiliate_ref', $affiliate->referral_code, 60 * 24 * 30);

                        $clicked = (array) $request->session()->get('affiliate_ref_clicked', []);
                        if (! in_array($affiliate->referral_code, $clicked, true)) {
                            $affiliateService->recordClick($affiliate);
                            $clicked[] = $affiliate->referral_code;
                            $request->session()->put('affiliate_ref_clicked', $clicked);
                        }
                    }
                }
            } catch (\Throwable) {
                // Ignore if affiliate tables are not migrated yet
            }
        }

        return $next($request);
    }
}
