"use client";

import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import type { Source, SourceKind } from "@/types/audit";

const KIND_LABEL: Record<SourceKind, string> = {
    official: "Company site",
    profile: "Review profile",
    other: "",
};

/*
 * DOCU: Icon before a source type label
 * @param {SourceKind} kind - Check for the company site, star for a review profile
 */
function KindIcon({ kind }: { kind: SourceKind }) {
    return (
        <svg
            className={`w-3.5 h-3.5 shrink-0 ${
                kind === "official"
                    ? "text-green-600"
                    : "text-[var(--text-tertiary)]"
            }`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {kind === "official" ? (
                <>
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M6.8 10.2l2.2 2.2 4.2-4.4" />
                </>
            ) : (
                <path d="M10 3l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7L10 3z" />
            )}
        </svg>
    );
}

/*
 * DOCU: Displays expandable sources. Each row reveals its snippet and link.
 * @param {Source[]} sources - Items shaped as { title, url, source, snippet, kind }
 * @param {string} listedOn - Job board from the submitted URL, empty for text and screenshots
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
                    <DisclosureButton className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[var(--surface-2)]/50 sm:gap-4 sm:px-5">
                        <div className="min-w-0 flex-1">
                            <div
                                title={item.title}
                                className="truncate text-[13px] font-medium leading-[1.4] text-[var(--text)]"
                            >
                                {item.title}
                            </div>
                            <div className="mt-1.5 flex flex-nowrap items-center gap-x-2">
                                <span className="min-w-0 truncate rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                                    {item.source}
                                </span>
                                {item.kind && item.kind !== "other" && (
                                    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[var(--text-secondary)]">
                                        <KindIcon kind={item.kind} />
                                        {KIND_LABEL[item.kind]}
                                    </span>
                                )}
                                <span className="hidden min-w-0 flex-1 truncate text-[11px] text-[var(--text-tertiary)] sm:block">
                                    {item.url}
                                </span>
                            </div>
                        </div>
                        <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] transition-transform ${
                                open ? "rotate-180" : ""
                            }`}
                        >
                            <svg
                                className="h-3.5 w-3.5 text-[var(--text-secondary)]"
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
                    <DisclosurePanel className="px-4 pb-4 sm:px-5">
                        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
                            <div className="break-words text-[12px] leading-[1.6] text-[var(--text-secondary)]">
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
            {listedOn && (
                <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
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
                    <ul className="mt-6 divide-y divide-[var(--border)] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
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