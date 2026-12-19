import React from 'react';
import '../../css/client-brutal.css';

export default function ClientLayout({ children, className = '' }) {
    return (
        <div
            className={`client-brutalist-root min-h-screen flex flex-col bg-[#FDF8EE] text-[#111111] ${className}`}
        >
            {children}
        </div>
    );
}
