import React from 'react';

/**
 * Sharp neo-brutalist select dropdown with label, error, and helper text.
 */
export default function BrutalSelect({
    label,
    id,
    name,
    value,
    onChange,
    options = [],
    error = null,
    helperText = null,
    required = false,
    className = '',
    selectClassName = '',
    ...props
}) {
    const selectId = id || name;

    return (
        <div className={`w-full ${className}`}>
            {label && (
                <label
                    htmlFor={selectId}
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#111111]"
                >
                    {label}
                    {required && <span className="ml-1 text-[#F27D93]">*</span>}
                </label>
            )}

            <select
                id={selectId}
                name={name}
                value={value}
                onChange={onChange}
                required={required}
                className={`rounded-none w-full cursor-pointer border-2 border-[#111111] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-bold text-[#111111] focus:bg-[#FDF8EE] focus:shadow-[3px_3px_0px_#111111] focus:outline-none ${
                    error ? 'bg-[#F27D93]/15' : ''
                } ${selectClassName}`}
                {...props}
            >
                {options.map((opt) => {
                    const optValue = typeof opt === 'string' ? opt : opt.value;
                    const optLabel = typeof opt === 'string' ? opt : opt.label;
                    return (
                        <option key={optValue} value={optValue}>
                            {optLabel}
                        </option>
                    );
                })}
            </select>

            {error && (
                <p className="mt-1.5 inline-block border border-[#111111] bg-[#F27D93] px-2 py-1 text-xs font-bold text-[#111111]">
                    {error}
                </p>
            )}
            {!error && helperText && (
                <p className="mt-1.5 text-xs font-medium text-[#111111]/70">{helperText}</p>
            )}
        </div>
    );
}
