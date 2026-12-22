<?php

namespace Modules\Administrator\Services\User;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Hash;
use Modules\Administrator\Repositories\User\UserRepository;

class UserService
{
    public function __construct(
        protected UserRepository $userRepository
    ) {}

    /**
     * List users with pagination.
     *
     * @param  array<string, mixed>  $filters
     */
    public function list(array $filters = []): LengthAwarePaginator
    {
        $perPage = isset($filters['per_page']) && is_numeric($filters['per_page']) ? (int) $filters['per_page'] : 10;
        return $this->userRepository->getPaginated($filters, $perPage);
    }

    /**
     * Store a new administrator user.
     *
     * @param  array<string, mixed>  $data
     */
    public function store(array $data): User
    {
        $data['password'] = Hash::make($data['password']);

        return $this->userRepository->create($data);
    }

    /**
     * Update an existing user.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, array $data): bool
    {
        if (isset($data['password']) && is_string($data['password']) && $data['password'] !== '') {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        return $this->userRepository->update($user, $data);
    }

    /**
     * Delete user.
     */
    public function delete(User $user): ?bool
    {
        return $this->userRepository->delete($user);
    }
}
