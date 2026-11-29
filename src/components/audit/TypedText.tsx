"use client";

import { useEffect, useState } from "react";

type TypedTextProps = {
    text: string;
    speedMs?: number;
};

/*
 * DOCU: Animates text one letter at a time while keeping the full text accessible to screen readers.
 * @param {string} text - Line to type
 * @param {number} speedMs - Time per letter in milliseconds
 */
export default function TypedText({ text, speedMs = 14 }: TypedTextProps) {
    const [shown, setShown] = useState(0);
    const [reduced] = useState(
        () =>
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    const isTyping = !reduced && shown < text.length;

    useEffect(() => {
        if (!isTyping) {
            return;
        }

        const typing = setTimeout(
            () => setShown((count) => count + 1),
            speedMs
        );

        return () => clearTimeout(typing);
    }, [isTyping, shown, speedMs]);

    return (
        <>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
                {reduced ? text : text.slice(0, shown)}
                {isTyping && (
                    <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[var(--text-tertiary)]" />
                )}
            </span>
        </>
    );
}