<?php

namespace App\Http\Requests\Client;

use App\Services\Client\AffiliateService;
use Illuminate\Foundation\Http\FormRequest;

class AffiliatePayoutStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user('web') !== null;
    }

    public function rules(): array
    {
        $minPayout = AffiliateService::MINIMUM_PAYOUT_AMOUNT;

        return [
            'amount' => ['required', 'numeric', "min:{$minPayout}"],
            'bank_name' => ['required', 'string', 'max:100'],
            'account_number' => ['required', 'string', 'min:5', 'max:60'],
            'account_holder' => ['required', 'string', 'max:150'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        $formattedMin = 'Rp ' . number_format(AffiliateService::MINIMUM_PAYOUT_AMOUNT, 0, ',', '.');

        return [
            'amount.required' => 'Nominal pencairan wajib diisi.',
            'amount.numeric' => 'Nominal pencairan harus berupa angka.',
            'amount.min' => "Nominal pencairan minimal {$formattedMin}.",
            'bank_name.required' => 'Nama bank / e-wallet tujuan wajib diisi.',
            'account_number.required' => 'Nomor rekening / akun tujuan wajib diisi.',
            'account_number.min' => 'Nomor rekening minimal 5 karakter.',
            'account_holder.required' => 'Nama pemilik rekening wajib diisi.',
        ];
    }
}
