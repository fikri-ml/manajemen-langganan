import React from 'react';

const BADGE_VARIANTS = {
    success: 'bg-[#7CE38B] text-[#111111] border-2 border-[#111111]',
    warning: 'bg-[#F79E38] text-[#111111] border-2 border-[#111111]',
    danger: 'bg-[#F27D93] text-[#111111] border-2 border-[#111111]',
    primary: 'bg-[#F5D547] text-[#111111] border-2 border-[#111111]',
    neutral: 'bg-[#FFFFFF] text-[#111111] border-[1.5px] border-[#111111]',
    dark: 'bg-[#111111] text-[#FFFFFF] border-2 border-[#111111]',
};

/**
 * Sharp-cornered status or metadata badge.
 */
export default function BrutalBadge({
    children,
    variant = 'neutral',
    className = '',
    tabular = false,
}) {
    const variantClass = BADGE_VARIANTS[variant] ?? BADGE_VARIANTS.neutral;
    const tabularClass = tabular ? 'tabular-nums' : '';

    return (
        <span
            className={`rounded-none inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold leading-none ${variantClass} ${tabularClass} ${className}`}
        >
            {children}
        </span>
    );
}
