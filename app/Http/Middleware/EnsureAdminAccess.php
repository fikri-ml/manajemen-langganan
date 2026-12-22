<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('admin');

        if (! $user) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }

            return redirect()->guest('/dns-admin/login');
        }

        if (! $user->canAccessAdminPanel()) {
            Auth::guard('admin')->logout();
            $request->session()->regenerateToken();

            if ($request->expectsJson()) {
                return response()->json(['message' => 'Akun Anda tidak memiliki hak akses ke Admin Console.'], 403);
            }

            return redirect('/dns-admin/login')
                ->with('error', 'Akun Anda tidak memiliki hak akses ke Admin Console.');
        }

        return $next($request);
    }
}
