const PENDING_CHECKOUT_KEY = 'subsengine_pending_checkout';

/**
 * Persist pending checkout intent across guest login redirect.
 */
export function savePendingCheckout(intent) {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.setItem(
            PENDING_CHECKOUT_KEY,
            JSON.stringify({
                productSlug: intent.productSlug || '',
                productName: intent.productName || '',
                duration: Number(intent.duration) || 1,
                href: intent.href || '/billing/checkout',
                savedAt: Date.now(),
            })
        );
    } catch {
        // Ignore storage quota or private-mode errors
    }
}

/**
 * Read pending checkout intent if present.
 */
export function getPendingCheckout() {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    try {
        const raw = window.localStorage.getItem(PENDING_CHECKOUT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.href !== 'string') return null;
        return parsed;
    } catch {
        return null;
    }
}

/**
 * Clear stored pending checkout intent.
 */
export function clearPendingCheckout() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.removeItem(PENDING_CHECKOUT_KEY);
    } catch {
        // Ignore storage errors
    }
}
