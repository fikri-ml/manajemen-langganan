import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Sharp neo-brutalist modal dialog without blur or rounded corners.
 */
export default function BrutalModal({
    open,
    onClose,
    title,
    children,
    maxWidth = 'max-w-lg',
    headerBg = 'bg-[#FFFFFF]',
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/65 p-4"
            role="dialog"
            aria-modal="true"
            onClick={onClose}
        >
            <div
                className={`rounded-none w-full ${maxWidth} border-2 border-[#111111] bg-[#FFFFFF] shadow-[6px_6px_0px_#111111]`}
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    className={`flex items-center justify-between border-b-2 border-[#111111] px-5 py-3.5 ${headerBg}`}
                >
                    <h3 className="text-base font-bold uppercase tracking-wide text-[#111111]">
                        {title}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup modal"
                        className="rounded-none flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] text-[#111111] hover:bg-[#F5D547]"
                    >
                        <X className="h-4 w-4 stroke-[2.5]" />
                    </button>
                </div>
                <div className="p-5 sm:p-6">{children}</div>
            </div>
        </div>
    );
}
