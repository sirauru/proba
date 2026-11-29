import type { JobDetails } from "@/types/audit";

type ExtractedEntitiesProps = {
    details: JobDetails;
    domain: string;
    tabIndex: number;
};

const inputTypes = ["Job URL", "Pasted Text", "Screenshot"];
const NOT_FOUND = "Not found";
const boldValue = "text-[13px] font-medium text-[var(--text)] text-right";

/*
 * DOCU: Sidebar card listing the entities pulled from the input
 * @param {JobDetails} details - Company, role, email, and website found in the post
 * @param {string} domain - Domain used for the checks, empty when none was found
 * @param {number} tabIndex - Tab used for the audit, picks the Input Type label
 */
export default function ExtractedEntities({
    details,
    domain,
    tabIndex,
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
        </div>
    );
}