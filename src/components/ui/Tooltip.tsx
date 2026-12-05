"use client";

import { useId } from "react";

type TooltipProps = {
    text: string;
    children: React.ReactNode;
};

/*
 * DOCU: Wraps an icon and shows a short explanation on hover, keyboard focus, or tap
 * @param {string} text - Explanation shown above the icon
 * @param {React.ReactNode} children - The icon
 */
export default function Tooltip({ text, children }: TooltipProps) {
    const id = useId();

    return (
        <span className="group relative inline-flex shrink-0 self-start">
            <button
                type="button"
                aria-label="More information"
                aria-describedby={id}
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        event.currentTarget.blur();
                    }
                }}
                className="inline-flex cursor-help rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[var(--text)]"
            >
                {children}
            </button>
            <span
                id={id}
                role="tooltip"
                className="pointer-events-none select-none absolute bottom-full left-0 z-20 mb-2 w-max max-w-[240px] rounded-[8px] bg-[var(--black)] px-3 py-2 text-left text-[12px] font-normal leading-[1.4] text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
            >
                {text}
            </span>
        </span>
    );
}