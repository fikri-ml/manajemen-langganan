<?php

namespace App\Http\Requests\Client;

use App\Services\Client\AffiliateService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class CheckoutStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('auto_renew')) {
            $parsed = filter_var($this->auto_renew, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            $this->merge(['auto_renew' => $parsed ?? false]);
        }
    }

    public function rules(): array
    {
        return [
            'client_name' => 'required|string|max:255',
            'billing_email' => 'required|email|max:255',
            'target_domain' => 'required|string|max:255',
            'payment_method_id' => 'required|exists:payment_methods,id',
            'auto_renew' => 'nullable|boolean',
            'referral_code' => 'nullable|string|max:32',
        ];
    }

    public function messages(): array
    {
        return [
            'client_name.required' => 'Nama klien / perusahaan wajib diisi.',
            'billing_email.required' => 'Email billing wajib diisi.',
            'billing_email.email' => 'Format email billing tidak valid.',
            'target_domain.required' => 'Domain website target wajib diisi.',
            'payment_method_id.required' => 'Metode pembayaran wajib dipilih.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $rawCode = trim((string) $this->input('referral_code', ''));
                if ($rawCode === '') {
                    return;
                }

                $affiliateService = app(AffiliateService::class);
                $affiliate = $affiliateService->findValidByCode($rawCode);

                if (! $affiliate) {
                    $validator->errors()->add(
                        'referral_code',
                        'Kode affiliate tidak valid atau akun affiliate tidak aktif.'
                    );

                    return;
                }

                if ($this->user() && $affiliateService->isSelfReferral($affiliate, $this->user())) {
                    $validator->errors()->add(
                        'referral_code',
                        AffiliateService::SELF_REFERRAL_MESSAGE
                    );
                }
            },
        ];
    }
}
