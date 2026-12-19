<?php

namespace App\Http\Requests\Client;

use Illuminate\Foundation\Http\FormRequest;

class CheckoutStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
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
            'subscription_product_id' => 'required|exists:subscription_products,id',
            'duration_months' => 'required|integer|in:1,3,6,12',
            'client_name' => 'required|string|max:255',
            'billing_email' => 'required|email|max:255',
            'target_domain' => 'required|string|max:255',
            'payment_method_id' => 'required|exists:payment_methods,id',
            'auto_renew' => 'nullable|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'subscription_product_id.required' => 'Produk langganan wajib dipilih.',
            'duration_months.required' => 'Durasi langganan wajib dipilih.',
            'duration_months.in' => 'Durasi langganan harus 1, 3, 6, atau 12 bulan.',
            'client_name.required' => 'Nama klien / perusahaan wajib diisi.',
            'billing_email.required' => 'Email billing wajib diisi.',
            'billing_email.email' => 'Format email billing tidak valid.',
            'target_domain.required' => 'Domain website target wajib diisi.',
            'payment_method_id.required' => 'Metode pembayaran wajib dipilih.',
        ];
    }
}
