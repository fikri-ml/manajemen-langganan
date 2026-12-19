<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Services\Client\CatalogService;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(
        protected CatalogService $catalogService
    ) {}

    /**
     * Display public catalog of active subscription products.
     */
    public function index(): Response
    {
        return Inertia::render('Client/Guest/Catalog', [
            'products' => $this->catalogService->getActiveProducts(),
        ]);
    }

    /**
     * Display active subscription product detail by slug.
     */
    public function show(string $slug): Response
    {
        return Inertia::render('Client/Guest/ProductDetail', [
            'product' => $this->catalogService->findActiveBySlug($slug),
        ]);
    }
}
