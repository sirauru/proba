"use client";

import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import type { Source, SourceKind } from "@/types/audit";

const KIND_LABEL: Record<SourceKind, string> = {
    official: "Company site",
    profile: "Review profile",
    other: "",
};

/*
 * DOCU: Expandable list of the sources behind the score. Each row opens to show the snippet and link.
 * @param {Array} sources - Items shaped as { title, url, source, snippet }
 */
export default function SourceCitations({
    sources,
    listedOn,
}: {
    sources: Source[];
    listedOn: string;
}) {
    const sourceItems = sources.map((item) => (
        <Disclosure as="li" key={item.url}>
            {({ open }) => (
                <>
                    <DisclosureButton className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-[var(--surface-2)]/50 transition-colors">
                        <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[var(--text)] leading-[1.4]">
                                {item.title}
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                                <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-secondary)]">
                                    {item.source}
                                </span>
                                {item.kind && item.kind !== "other" && (
                                    <span className="text-[11px] px-1.5 py-0.5 rounded bg-green-50 border border-green-200 text-green-800">
                                        {KIND_LABEL[item.kind]}
                                    </span>
                                )}
                                <span className="text-[11px] text-[var(--text-tertiary)] truncate max-w-[280px] sm:max-w-none">
                                    {item.url}
                                </span>
                            </div>
                        </div>
                        <div
                            className={`shrink-0 w-6 h-6 rounded-full border border-[var(--border)] flex items-center justify-center transition-transform ${
                                open ? "rotate-180" : ""
                            }`}
                        >
                            <svg
                                className="w-3.5 h-3.5 text-[var(--text-secondary)]"
                                viewBox="0 0 20 20"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M5 8l5 5 5-5" />
                            </svg>
                        </div>
                    </DisclosureButton>
                    <DisclosurePanel className="px-5 pb-4">
                        <div className="rounded-[10px] bg-[var(--surface-2)] border border-[var(--border)] p-3.5">
                            <div className="text-[12px] leading-[1.6] text-[var(--text-secondary)]">
                                “{item.snippet}”
                            </div>
                            <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 block max-w-full truncate text-[12px] text-blue-700 hover:underline"
                            >
                                {item.url.replace(/^https?:\/\/(www\.)?/, "")}
                            </a>
                        </div>
                    </DisclosurePanel>
                </>
            )}
        </Disclosure>
    ));

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                Source Citations
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                Every claim links to live evidence. Verify it yourself. Exact
                URLs returned by search, never just summarized claims.
            </p>
            {listedOn && (
                <p className="mt-4 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                    Original listing:{" "}
                    <span className="font-medium text-[var(--text)]">
                        {listedOn}
                    </span>
                    , the link that was submitted. The sources below are
                    supporting research.
                </p>
            )}
            {sources.length > 0 ? (
                <>
                    <ul className="mt-6 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] divide-y divide-[var(--border)]">
                        {sourceItems}
                    </ul>
                    <p className="mt-3 text-[12px] text-[var(--text-tertiary)]">
                        Sources are matched by company name. A common name can
                        bring up a different business.
                    </p>
                </>
            ) : (
                <p className="mt-6 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-[13px] text-[var(--text-secondary)]">
                    No public sources were found for this company.
                </p>
            )}
        </section>
    );
}