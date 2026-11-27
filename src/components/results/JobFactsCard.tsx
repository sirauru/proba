import { Fragment } from "react";
import type { JobFacts } from "@/types/audit";

type JobFactsCardProps = {
    facts: JobFacts;
};

const NOT_STATED = "Not stated in post";
const labelCell =
    "px-4 py-3 bg-[var(--surface-2)]/60 text-[var(--text-tertiary)] border-r border-[var(--border)]";

/*
 * DOCU: Table of the job details found in the post, hidden when none were found
 * @param {JobFacts} facts - Location, setup, employment type, salary, and posting time
 */
export default function JobFactsCard({ facts }: JobFactsCardProps) {
    const rows = [
        { label: "Location", value: facts.location },
        { label: "Work Setup", value: facts.setup },
        { label: "Employment", value: facts.employment },
        { label: "Salary", value: facts.salary },
        { label: "Posted", value: facts.posted },
    ];

    if (rows.every((row) => row.value === "")) {
        return null;
    }

    const rowCells = rows.map((row) => {
        const valueStyle = row.value
            ? "font-medium text-[var(--text)]"
            : "text-[var(--text-tertiary)]";

        return (
            <Fragment key={row.label}>
                <dt className={labelCell}>{row.label}</dt>
                <dd className={`px-4 py-3 min-w-0 break-words ${valueStyle}`}>
                    {row.value || NOT_STATED}
                </dd>
            </Fragment>
        );
    });

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                Job Details
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[560px]">
                Taken from the post. Compare it with the original listing.
            </p>
            <div className="mt-6 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] overflow-hidden">
                <dl className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] text-[13px] divide-y divide-[var(--border)]">
                    {rowCells}
                </dl>
            </div>
            {!facts.verified && (
                <p className="mt-3 text-[12px] text-[var(--text-tertiary)]">
                    Read from a screenshot, so these values could not be
                    checked against text.
                </p>
            )}
        </section>
    );
}