import React from 'react';

const SHADOW_MAP = {
    lg: 'shadow-[4px_4px_0px_#111111]',
    sm: 'shadow-[3px_3px_0px_#111111]',
    none: '',
};

/**
 * Neo-brutalist card container with absolute sharp corners and solid offset shadow.
 */
export default function BrutalCard({
    children,
    className = '',
    shadow = 'lg',
    padding = 'p-5 sm:p-6',
    bg = 'bg-[#FFFFFF]',
    header = null,
}) {
    const shadowClass = SHADOW_MAP[shadow] ?? SHADOW_MAP.lg;

    return (
        <div
            className={`rounded-none border-2 border-[#111111] ${bg} ${shadowClass} ${className}`}
        >
            {header && (
                <div className="border-b-2 border-[#111111] px-5 py-3.5 sm:px-6">
                    {header}
                </div>
            )}
            <div className={padding}>{children}</div>
        </div>
    );
}
