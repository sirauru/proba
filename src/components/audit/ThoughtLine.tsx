"use client";

import { useEffect, useState } from "react";

const TYPE_MS = 24;
const HOLD_MS = 1500;

type ThoughtLineProps = {
    lines: string[];
};

/*
 * DOCU: Animates short notes by typing one letter at a time before advancing.
 * @param {string[]} lines - Notes shown in turn, only the first one shows when motion is reduced
 */
export default function ThoughtLine({ lines }: ThoughtLineProps) {
    const [lineIndex, setLineIndex] = useState(0);
    const [shown, setShown] = useState(0);
    const [reduced] = useState(
        () =>
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    const text = lines[lineIndex] ?? "";
    const isLast = lineIndex >= lines.length - 1;

    useEffect(() => {
        if (reduced || lines.length === 0) {
            return;
        }

        if (shown < text.length) {
            const typing = setTimeout(
                () => setShown((count) => count + 1),
                TYPE_MS
            );

            return () => clearTimeout(typing);
        }

        if (isLast) {
            return;
        }

        const holding = setTimeout(() => {
            setLineIndex((index) => index + 1);
            setShown(0);
        }, HOLD_MS);

        return () => clearTimeout(holding);
    }, [reduced, lines, text, shown, isLast]);

    if (reduced) {
        return (
            <p
                aria-hidden="true"
                className="basis-full pl-8 pt-1 text-[12px] leading-[1.5] text-[var(--text-tertiary)]"
            >
                {lines[0]}
            </p>
        );
    }

    return (
        <p
            aria-hidden="true"
            className="basis-full min-h-[1.5em] pl-8 pt-1 text-[12px] leading-[1.5] text-[var(--text-tertiary)]"
        >
            {text.slice(0, shown)}
            <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-[var(--text-tertiary)]" />
        </p>
    );
}