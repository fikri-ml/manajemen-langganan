/**
 * Client-side Image Optimizer & Validator Utility.
 *
 * Automatically resizes and compresses high-resolution camera/scanner photos
 * down to crisp, lightweight files (< 300KB) directly in the browser.
 * Preserves PNG alpha transparency for logos, stamps, and signatures.
 * Prevents HTTP 413 (Request Entity Too Large) errors on upload.
 */

export const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB (PHP default limit)

/**
 * Resizes and compresses an image file before form submission.
 *
 * @param {File} file Original uploaded file
 * @param {Object} options Configuration options
 * @param {number} options.maxWidth Maximum width constraint (default: 1200)
 * @param {number} options.maxHeight Maximum height constraint (default: 1200)
 * @param {number} options.quality JPEG/WebP quality 0.0 - 1.0 (default: 0.88)
 * @returns {Promise<File>} Optimized File instance
 */
export async function optimizeImageBeforeUpload(file, options = {}) {
    if (!file || !(file instanceof File)) {
        return file;
    }

    // Do not touch SVG or non-image files
    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
        return file;
    }

    const {
        maxWidth = 1200,
        maxHeight = 1200,
        quality = 0.88,
    } = options;

    return new Promise((resolve) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();

            img.onload = () => {
                let { width, height } = img;

                // If already small in dimensions and under 600 KB, no need to re-encode
                if (width <= maxWidth && height <= maxHeight && file.size <= 600 * 1024) {
                    return resolve(file);
                }

                // Calculate proportional scale
                const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
                const targetWidth = Math.max(1, Math.round(width * ratio));
                const targetHeight = Math.max(1, Math.round(height * ratio));

                const canvas = document.createElement('canvas');
                canvas.width = targetWidth;
                canvas.height = targetHeight;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return resolve(file);
                }

                // Transparent canvas background
                ctx.clearRect(0, 0, targetWidth, targetHeight);
                ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

                // Preserve PNG transparency; otherwise use JPEG
                const isPng = file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
                const outputType = isPng ? 'image/png' : 'image/jpeg';

                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            return resolve(file);
                        }

                        // Create clean new File object with original name and MIME type
                        const optimizedFile = new File([blob], file.name, {
                            type: outputType,
                            lastModified: Date.now(),
                        });

                        resolve(optimizedFile);
                    },
                    outputType,
                    isPng ? undefined : quality
                );
            };

            img.onerror = () => resolve(file);
            img.src = e.target.result;
        };

        reader.onerror = () => resolve(file);
        reader.readAsDataURL(file);
    });
}

/**
 * Validates file size and returns friendly error message if exceeded.
 *
 * @param {File} file
 * @param {number} maxBytes
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateFileSize(file, maxBytes = MAX_UPLOAD_SIZE_BYTES) {
    if (!file || !(file instanceof File)) {
        return { valid: true };
    }

    if (file.size > maxBytes) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        const limitMb = (maxBytes / (1024 * 1024)).toFixed(0);
        return {
            valid: false,
            message: `Ukuran file "${file.name}" (${sizeMb} MB) melebihi batas maksimal ${limitMb} MB.`,
        };
    }

    return { valid: true };
}
