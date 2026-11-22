import type { JobDetails } from "@/types/audit";

type ExtractedEntitiesProps = {
    details: JobDetails;
    domain: string;
    tabIndex: number;
    onReset: () => void;
};

const inputTypes = ["Job URL", "Pasted Text", "Screenshot"];
const NOT_FOUND = "Not found";
const boldValue = "text-[13px] font-medium text-[var(--text)] text-right";

/*
 * DOCU: Sidebar card listing the entities pulled from the input, with a reset button
 * @param {JobDetails} details - Company, role, email, and website found in the post
 * @param {string} domain - Domain used for the checks, empty when none was found
 * @param {number} tabIndex - Tab used for the audit, picks the Input Type label
 * @param {Function} onReset - Clears the form and returns to the top of the page
 */
export default function ExtractedEntities({
    details,
    domain,
    tabIndex,
    onReset,
}: ExtractedEntitiesProps) {
    const rows = [
        { label: "Company", value: details.company || NOT_FOUND, style: boldValue },
        { label: "Job Title", value: details.role || NOT_FOUND, style: boldValue },
        {
            label: "Recruiter Contact",
            value: details.email || NOT_FOUND,
            style: `${boldValue} break-all max-w-[150px]`,
        },
        { label: "Website Domain", value: domain || NOT_FOUND, style: boldValue },
        {
            label: "Input Type",
            value: inputTypes[tabIndex],
            style: "text-[13px] text-[var(--text)] text-right",
        },
    ];

    const rowItems = rows.map((row) => (
        <div key={row.label} className="px-5 py-3.5 flex justify-between gap-4">
            <dt className="text-[12px] text-[var(--text-tertiary)]">{row.label}</dt>
            <dd className={row.style}>{row.value}</dd>
        </div>
    ));

    return (
        <div className="border border-[var(--border)] rounded-[12px] bg-[var(--surface)]">
            <div className="px-5 py-4 border-b border-[var(--border)]">
                <h2 className="text-[13px] font-medium text-[var(--text)]">
                    Extracted entities
                </h2>
                <p className="text-[11px] text-[var(--text-tertiary)] mt-1">
                    Auto-detected from your input
                </p>
            </div>
            <dl className="divide-y divide-[var(--border)]">{rowItems}</dl>
            <div className="p-4 bg-[var(--surface-2)]/50 rounded-b-[12px]">
                <button
                    onClick={onReset}
                    className="w-full h-9 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                >
                    Audit another job
                </button>
            </div>
        </div>
    );
}