<?php

namespace Modules\Administrator\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Inertia\Inertia;
use Inertia\Response;
use Modules\Administrator\Services\Dashboard\DashboardService;

class DashboardController extends Controller
{
    public function __construct(
        protected DashboardService $dashboardService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Admin/Dashboard', [
            'stats' => $this->dashboardService->getMetrics(),
            'recentTransactions' => $this->dashboardService->getRecentTransactions(),
        ]);
    }
}
