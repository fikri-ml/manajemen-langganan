/**
 * Utility functions for OpenDonasi Application
 */

/**
 * Format number to Indonesian Rupiah currency string.
 * Example: 10000 -> "Rp 10.000"
 *
 * @param {number|string} val
 * @param {boolean} withPrefix
 * @returns {string}
 */
export const formatRupiah = (val, withPrefix = true) => {
    const num = parseFloat(val) || 0;
    if (!withPrefix) {
        return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(num);
    }
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
};

export const formatCurrency = formatRupiah;

/**
 * Format string/number to Indonesian currency input value with thousand separators.
 * Example: "10000" -> "10.000"
 *
 * @param {string|number} val
 * @returns {string}
 */
export const formatCurrencyInput = (val) => {
    if (val === null || val === undefined || val === '') return '';
    const clean = String(val).replace(/\D/g, '');
    if (!clean) return '';
    return new Intl.NumberFormat('id-ID').format(clean);
};

/**
 * Parse currency formatted input value back to raw numeric value.
 * Example: "10.000" -> 10000
 *
 * @param {string|number} val
 * @returns {number|string}
 */
export const parseCurrencyInput = (val) => {
    if (val === null || val === undefined || val === '') return '';
    const clean = String(val).replace(/\D/g, '');
    return clean ? Number(clean) : '';
};

/**
 * Compress and convert image file client-side to WebP format using HTML5 Canvas.
 *
 * @param {File} file
 * @param {number} maxWidth
 * @param {number} quality
 * @returns {Promise<File>}
 */
export const compressImageClientSide = (file, maxWidth = 1200, quality = 0.85) => {
    return new Promise((resolve) => {
        if (!file || !file.type || !file.type.startsWith('image/')) {
            return resolve(file);
        }
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        if (blob) {
                            const compressedFile = new File(
                                [blob],
                                file.name.replace(/\.[^/.]+$/, '') + '.webp',
                                {
                                    type: 'image/webp',
                                    lastModified: Date.now(),
                                }
                            );
                            resolve(compressedFile);
                        } else {
                            resolve(file);
                        }
                    },
                    'image/webp',
                    quality
                );
            };
            img.onerror = () => resolve(file);
        };
        reader.onerror = () => resolve(file);
    });
};

/**
 * Copy text to clipboard with multi-tier fallbacks and Toastr notification.
 * Works seamlessly in both HTTP/HTTPS contexts and inside Bootstrap modals.
 *
 * @param {string} text
 * @param {string} label
 * @param {HTMLElement|EventTarget|null} targetElement
 * @returns {Promise<boolean>}
 */
export const copyToClipboard = async (text, label = '', targetElement = null) => {
    if (!text) return false;

    let success = false;

    // Strategy 1: If targetElement is in an input group with a matching input, copy directly from that input
    const el = targetElement instanceof HTMLElement ? targetElement : null;
    const siblingInput = el?.parentElement?.querySelector('input');
    if (siblingInput && siblingInput.value === text) {
        try {
            siblingInput.focus();
            siblingInput.select();
            siblingInput.setSelectionRange(0, siblingInput.value.length);
            success = document.execCommand('copy');
        } catch (e) {
            success = false;
        }
    }

    // Strategy 2: If Clipboard API is available in a secure context (HTTPS / localhost)
    if (!success && typeof window !== 'undefined' && window.isSecureContext && navigator?.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            success = true;
        } catch (err) {
            success = false;
        }
    }

    // Strategy 3: execCommand with modal focus-trap compatibility and Safari iOS/macOS support
    if (!success && typeof document !== 'undefined') {
        try {
            const activeModal = document.querySelector('.modal.show .modal-content')
                || document.querySelector('.modal.show')
                || el?.closest?.('.modal-content')
                || el?.closest?.('.modal');
            const container = activeModal || document.body;

            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.setAttribute('readonly', '');
            textArea.style.position = 'fixed';
            textArea.style.top = '0';
            textArea.style.left = '0';
            textArea.style.width = '2em';
            textArea.style.height = '2em';
            textArea.style.padding = '0';
            textArea.style.border = 'none';
            textArea.style.outline = 'none';
            textArea.style.boxShadow = 'none';
            textArea.style.background = 'transparent';
            textArea.style.opacity = '0.01';
            textArea.style.zIndex = '99999';

            container.appendChild(textArea);

            textArea.focus({ preventScroll: true });
            textArea.select();
            textArea.setSelectionRange(0, text.length);

            success = document.execCommand('copy');
            container.removeChild(textArea);
        } catch (err) {
            success = false;
        }
    }

    if (success) {
        if (typeof window !== 'undefined' && window.toastr) {
            const message = label ? `${label} berhasil disalin!` : 'Teks berhasil disalin!';
            window.toastr.success(message);
        }
        return true;
    }

    // Strategy 4: Prompt user as last resort so they can Cmd+C / Ctrl+C
    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
        window.prompt('Salin tautan secara manual (tekan Ctrl+C / Cmd+C lalu Enter):', text);
        return true;
    }

    if (typeof window !== 'undefined' && window.toastr) {
        window.toastr.error('Gagal menyalin tautan ke clipboard.');
    }
    return false;
};
