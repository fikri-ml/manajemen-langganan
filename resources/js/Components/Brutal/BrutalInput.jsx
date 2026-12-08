import React from 'react';

/**
 * Sharp neo-brutalist form input with optional prefix, helper text, and error state.
 */
export default function BrutalInput({
    label,
    id,
    name,
    type = 'text',
    value,
    onChange,
    placeholder = '',
    prefix = null,
    error = null,
    helperText = null,
    required = false,
    className = '',
    inputClassName = '',
    ...props
}) {
    const inputId = id || name;

    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label
                    htmlFor={inputId}
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]"
                >
                    {label}
                    {required && <span className="ml-1 text-[#F27D93]">*</span>}
                </label>
            )}

            <div className="flex w-full items-stretch">
                {prefix && (
                    <span className="rounded-none inline-flex items-center border-2 border-r-0 border-[#111111] bg-[#FDF8EE] px-3 font-mono text-xs font-bold text-[#111111]">
                        {prefix}
                    </span>
                )}
                <input
                    id={inputId}
                    name={name}
                    type={type}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    required={required}
                    className={`rounded-none w-full border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#111111] placeholder:text-[#111111]/45 focus:bg-[#FDF8EE] focus:shadow-[3px_3px_0px_#111111] focus:outline-none ${
                        error ? 'bg-[#F27D93]/15' : ''
                    } ${inputClassName}`}
                    {...props}
                />
            </div>

            {error && (
                <p className="mt-1.5 text-xs font-bold text-[#111111] bg-[#F27D93] border border-[#111111] px-2 py-1 inline-block">
                    {error}
                </p>
            )}
            {!error && helperText && (
                <p className="mt-1.5 text-xs font-medium text-[#111111]/70">{helperText}</p>
            )}
        </div>
    );
}
