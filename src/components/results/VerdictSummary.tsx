import type {
    CompanyStatus,
    Finding,
    FindingKind,
    ListingStatus,
    VerdictLabel,
} from "@/types/audit";

type VerdictSummaryProps = {
    label: VerdictLabel;
    findings: Finding[];
    summary: string;
    sourceCount: number;
    company: CompanyStatus;
    listing: ListingStatus;
    analyzed: boolean;
    listedOn: string;
};

/*
 * DOCU: Turns phrases between ** marks in the summary into highlighted text
 * @param {string} summary - Summary text with ** around the key phrases
 * @returns {Array} - Plain text pieces and highlighted marks
 */
function highlightSummary(summary: string) {
    const parts = summary.split("**");

    return parts.map((part, index) => {
        const isMarked = index % 2 === 1 && index < parts.length - 1;

        if (!isMarked) {
            return part;
        }

        return (
            <mark
                key={index}
                className="rounded bg-yellow-100 px-1 font-medium text-[var(--text)]"
            >
                {part}
            </mark>
        );
    });
}

const SHIELD_PATH = "M10 2.5l6 2.2v4.6c0 3.9-2.5 6.9-6 8.2-3.5-1.3-6-4.3-6-8.2V4.7l6-2.2z";

const LABEL_TEXT: Record<VerdictLabel, string> = {
    LIKELY_LEGITIMATE: "Likely legitimate",
    SUSPICIOUS: "Suspicious",
    LIKELY_SCAM: "Likely scam",
    UNVERIFIED: "Unverified",
};

const LABEL_COLOR: Record<VerdictLabel, string> = {
    LIKELY_LEGITIMATE: "text-green-700",
    SUSPICIOUS: "text-amber-700",
    LIKELY_SCAM: "text-red-600",
    UNVERIFIED: "text-[var(--text-secondary)]",
};

const FINDING_COLOR: Record<FindingKind, string> = {
    verified: "text-green-600",
    warning: "text-amber-600",
    unverified: "text-[var(--text-tertiary)]",
    reputation: "text-yellow-500",
};

/*
 * DOCU: Icon shown before a finding
 * @param {FindingKind} kind - Picks the icon shape and color
 */
function FindingIcon({ kind }: { kind: FindingKind }) {
    return (
        <svg
            className={`w-4 h-4 shrink-0 mt-[2px] ${FINDING_COLOR[kind]}`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {kind === "verified" && (
                <>
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M6.8 10.2l2.2 2.2 4.2-4.4" />
                </>
            )}
            {kind === "warning" && (
                <>
                    <path d="M10 3.2l7 12.3H3L10 3.2z" />
                    <path d="M10 8.4v3.2" />
                    <path d="M10 13.6h.01" />
                </>
            )}
            {kind === "unverified" && (
                <>
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M8.2 8a1.9 1.9 0 113 1.5c-.7.5-1.2.9-1.2 1.7" />
                    <path d="M10 13.7h.01" />
                </>
            )}
            {kind === "reputation" && (
                <path d="M10 3l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7L10 3z" />
            )}
        </svg>
    );
}

const COMPANY_TEXT: Record<CompanyStatus, string> = {
    verified: "Appears to be a real company",
    partial: "Some signs the company exists",
    unverified: "Could not confirm the company",
    flagged: "Warning signs about the company",
};

const COMPANY_KIND: Record<CompanyStatus, FindingKind> = {
    verified: "verified",
    partial: "unverified",
    unverified: "unverified",
    flagged: "warning",
};

const LISTING_TEXT: Record<ListingStatus, string> = {
    found: "Role mentioned on the company's own site",
    listed: "Listed on a job site",
    not_confirmed: "This listing is not confirmed",
    warning: "Warning signs in this post",
};

const LISTING_KIND: Record<ListingStatus, FindingKind> = {
    found: "verified",
    listed: "verified",
    not_confirmed: "unverified",
    warning: "warning",
};

/*
 * DOCU: One status line with an icon, such as Company: Appears to be a real company
 * @param {string} title - Name of the line
 * @param {FindingKind} kind - Picks the icon and color
 * @param {string} text - Status text
 */
function StatusLine({
    title,
    kind,
    text,
}: {
    title: string;
    kind: FindingKind;
    text: string;
}) {
    return (
        <li className="flex gap-2 items-start">
            <FindingIcon kind={kind} />
            <span className="min-w-0 break-words">
                <span className="text-[var(--text-tertiary)]">{title}: </span>
                <span className="font-medium text-[var(--text)]">{text}</span>
            </span>
        </li>
    );
}

const GROUPS: { kind: FindingKind; title: string }[] = [
    { kind: "verified", title: "Verified" },
    { kind: "warning", title: "Warning signs" },
    { kind: "unverified", title: "Could not verify" },
    { kind: "reputation", title: "Workplace reputation" },
];

/*
 * DOCU: Icon for the verdict label. Shield with a check for likely legitimate, warning triangle for suspicious,
 * shield with a cross for likely scam, question circle for unverified. The icon takes the color of its parent.
 * @param {VerdictLabel} label - Verdict label
 */
function LabelIcon({ label }: { label: VerdictLabel }) {
    return (
        <svg
            className="w-9 h-9 shrink-0"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {label === "LIKELY_LEGITIMATE" && (
                <>
                    <path d={SHIELD_PATH} />
                    <path d="M7.2 10.2l2 2 3.6-3.8" />
                </>
            )}
            {label === "SUSPICIOUS" && (
                <>
                    <path d="M10 3.2l7 12.3H3L10 3.2z" />
                    <path d="M10 8.4v3.2" />
                    <path d="M10 13.6h.01" />
                </>
            )}
            {label === "LIKELY_SCAM" && (
                <>
                    <path d={SHIELD_PATH} />
                    <path d="M7.8 7.8l4.4 4.4M12.2 7.8l-4.4 4.4" />
                </>
            )}
            {label === "UNVERIFIED" && (
                <>
                    <circle cx="10" cy="10" r="7.5" />
                    <path d="M8.2 8a1.9 1.9 0 113 1.5c-.7.5-1.2.9-1.2 1.7" />
                    <path d="M10 13.7h.01" />
                </>
            )}
        </svg>
    );
}

/*
 * DOCU: Verdict headline with its icon, findings grouped by kind, and the summary of the web sources
 * @param {VerdictLabel} label - Verdict label
 * @param {Finding[]} findings - Findings with their kind, shown in groups
 * @param {string} summary - Short text about the verdict and what the web sources show
 * @param {number} sourceCount - Number of web sources found for the company
 * @param {CompanyStatus} company - How well the company is confirmed
 * @param {ListingStatus} listing - How well this listing is confirmed
 * @param {boolean} analyzed - False when the AI could not read the web sources
 */
export default function VerdictSummary({
    label,
    findings,
    summary,
    sourceCount,
    company,
    listing,
    analyzed,
    listedOn,
}: VerdictSummaryProps) {
    const groupBlocks = GROUPS.map((group) => {
        const items = findings.filter((finding) => finding.kind === group.kind);

        if (items.length === 0) {
            return null;
        }

        return (
            <div key={group.kind}>
                <h3 className="text-[12px] font-medium text-[var(--text)] mb-2">
                    {group.title}
                </h3>
                <ul className="space-y-2 text-[13px] leading-[1.5] text-[var(--text-secondary)]">
                    {items.map((item) => (
                        <li key={item.text} className="flex gap-2">
                            <FindingIcon kind={item.kind} />
                            <span className="min-w-0 break-words">
                                {item.text}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        );
    });

    return (
        <div>
            <div className="flex flex-wrap gap-8 items-start">
                <div>
                    <div className={`flex items-center gap-3 ${LABEL_COLOR[label]}`}>
                        <LabelIcon label={label} />
                        <div className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-none">
                            {LABEL_TEXT[label]}
                        </div>
                    </div>
                    <p className="mt-3 text-[13px] text-[var(--text-secondary)]">
                        Based on {sourceCount}{" "}
                        {sourceCount === 1 ? "source" : "sources"}
                    </p>
                    <ul className="mt-4 space-y-2 text-[13px] leading-[1.5]">
                        <StatusLine
                            title="Company"
                            kind={COMPANY_KIND[company]}
                            text={COMPANY_TEXT[company]}
                        />
                        <StatusLine
                            title="This listing"
                            kind={
                                listing === "listed" && company !== "verified"
                                    ? "unverified"
                                    : LISTING_KIND[listing]
                            }
                            text={
                                listing === "listed" && listedOn
                                    ? `Listed on ${listedOn}`
                                    : LISTING_TEXT[listing]
                            }
                        />
                    </ul>
                    {!analyzed && (
                        <p
                            role="status"
                            className="mt-4 max-w-[360px] rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-3 text-[12px] leading-[1.5] text-[var(--text-secondary)]"
                        >
                            Analysis incomplete. The step that reads the web
                            sources was unavailable, so the scam reports and
                            reviews that were found were not read. Run the
                            audit again in a few minutes.
                        </p>
                    )}
                </div>
                <div className="flex-1 min-w-[240px]">
                    <h2 className="text-[13px] font-medium text-[var(--text)] mb-3">
                        Findings
                    </h2>
                    <div className="space-y-5">{groupBlocks}</div>
                </div>
            </div>
            {summary && (
                <p className="mt-8 max-w-[560px] text-[14px] leading-[1.6] text-[var(--text-secondary)]">
                    {highlightSummary(summary)}
                </p>
            )}
        </div>
    );
}