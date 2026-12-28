'use client';

import { useEffect, useRef } from 'react';

// One-line notice about the new opening hours at the very top of the header
// (Samuel, 28. 12. 2026: "a note about the opening hours on top of the website
// for a month", January 2027). It is in the server HTML, so January visitors
// see it without a layout jump, and it hides itself in the browser from
// 1. 2. 2027, so nobody has to remember a deploy. Remove the component then.
const HIDE_FROM = new Date('2027-02-01T00:00:00+01:00').getTime();

export default function HoursNotice({ collapsed }: { collapsed: boolean }) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (ref.current && Date.now() >= HIDE_FROM) ref.current.hidden = true;
    }, []);

    return (
        <div
            ref={ref}
            className={`bg-[#E31C25] text-white overflow-hidden transition-all duration-500 ${collapsed ? 'max-h-0 opacity-0' : 'max-h-20 opacity-100'}`}
            role="note"
        >
            <p
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 text-center text-xs sm:text-sm leading-snug"
                style={{ fontFamily: 'var(--font-inter)' }}
            >
                {/* Phones get a short line so the strip stays one row and does not push the logo over the hero. */}
                <span className="sm:hidden">
                    <strong className="font-bold">Od 1. 1. nové hodiny:</strong> Po až Št 8 až 17 h, Pi 7 až 16 h
                </span>
                <span className="hidden sm:inline">
                    <strong className="font-bold">Od 1. januára máme nové otváracie hodiny:</strong>{' '}
                    pondelok až štvrtok 8:00 až 17:00, piatok 7:00 až 16:00.
                </span>
            </p>
        </div>
    );
}
