<?php

namespace Modules\Administrator\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;

class OfficialMemberSaveRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'id' => ['nullable', 'string', 'max:50'],
            'name' => ['required', 'string', 'max:150'],
            'position' => ['required', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:100'],
            'order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'is_signatory' => ['nullable', 'boolean'],
            'remove_photo' => ['nullable', 'boolean'],
            'photo' => ['nullable', 'string', 'max:500'],
            'photo_file' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
        ];
    }

    public function attributes(): array
    {
        return [
            'name' => 'Nama Pengurus',
            'position' => 'Jabatan',
            'category' => 'Kategori Pengurus',
            'order' => 'Urutan Tampilan',
            'photo_file' => 'Foto Profil Pengurus',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama pengurus wajib diisi.',
            'position.required' => 'Jabatan pengurus wajib diisi.',
            'photo_file.image' => 'File foto pengurus harus berupa gambar.',
            'photo_file.mimes' => 'Format foto pengurus harus berupa JPEG, PNG, JPG, atau WEBP.',
            'photo_file.max' => 'Ukuran foto pengurus tidak boleh melebihi 2 MB.',
        ];
    }
}
