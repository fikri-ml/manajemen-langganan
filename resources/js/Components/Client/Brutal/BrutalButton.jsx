import React from 'react';
import { Link } from '@inertiajs/react';

const VARIANT_CLASSES = {
    primary: 'bg-[#F5D547] text-[#111111] shadow-[4px_4px_0px_#111111] hover:bg-[#f2cc26]',
    secondary: 'bg-[#FFFFFF] text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#FDF8EE]',
    success: 'bg-[#7CE38B] text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#6ad97a]',
    warning: 'bg-[#F79E38] text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#f5901d]',
    danger: 'bg-[#F27D93] text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#ef657f]',
    dark: 'bg-[#111111] text-[#FFFFFF] shadow-[3px_3px_0px_#111111] hover:bg-[#222222]',
};

const SIZE_CLASSES = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-5 py-3.5 text-base',
};

/**
 * Neo-brutalist button supporting Inertia <Link> when `href` is provided.
 */
export default function BrutalButton({
    children,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    href = null,
    method = 'get',
    type = 'button',
    disabled = false,
    className = '',
    onClick,
    ...props
}) {
    const variantClass = VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary;
    const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;
    const widthClass = fullWidth ? 'w-full' : '';

    const baseClasses = [
        'rounded-none border-2 border-[#111111] font-bold tracking-tight',
        'inline-flex items-center justify-center gap-2 cursor-pointer select-none',
        'transition-transform duration-100',
        'active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-x-0 disabled:active:translate-y-0',
        variantClass,
        sizeClass,
        widthClass,
        className,
    ].join(' ');

    if (href) {
        return (
            <Link href={href} method={method} className={baseClasses} {...props}>
                {children}
            </Link>
        );
    }

    return (
        <button
            type={type}
            disabled={disabled}
            onClick={onClick}
            className={baseClasses}
            {...props}
        >
            {children}
        </button>
    );
}
