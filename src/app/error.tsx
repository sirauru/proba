"use client";

import { useEffect } from "react";

type ErrorPageProps = {
    error: Error & { digest?: string };
    reset: () => void;
};

/*
 * DOCU: Error boundary for the page. Shows a short message and a Try again button.
 * @param {Error} error - Error thrown while rendering, its digest is logged
 * @param {Function} reset - Renders the page again
 */
export default function ErrorPage({ error, reset }: ErrorPageProps) {
    useEffect(() => {
        console.error("Page error", error.digest ?? "no digest");
    }, [error]);

    return (
        <main className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6">
            <section className="max-w-[420px] text-center">
                <p className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                    VeripsAI
                </p>
                <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text)]">
                    Something went wrong
                </h1>
                <p className="mt-3 text-[14px] leading-[1.6] text-[var(--text-secondary)]">
                    The page failed to load. Try again, or reload the page if
                    the problem stays.
                </p>
                <button
                    onClick={reset}
                    className="mt-6 h-[44px] px-5 rounded-[10px] bg-[var(--black)] text-white text-[14px] font-medium hover:bg-black transition-colors"
                >
                    Try again
                </button>
            </section>
        </main>
    );
}