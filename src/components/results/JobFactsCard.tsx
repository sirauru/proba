import type { JobFacts } from "@/types/audit";
import InfoTable, { type InfoRow } from "./InfoTable";

type JobFactsCardProps = {
    facts: JobFacts;
};

const NOT_STATED = "Not stated in post";

/*
 * DOCU: Table of the job details found in the post, hidden when none were found
 * @param {JobFacts} facts - Location, setup, employment type, salary, and posting time
 */
export default function JobFactsCard({ facts }: JobFactsCardProps) {
    const entries = [
        { label: "Location", value: facts.location },
        { label: "Work Setup", value: facts.setup },
        { label: "Employment", value: facts.employment },
        { label: "Salary", value: facts.salary },
        { label: "Posted", value: facts.posted },
    ];

    if (entries.every((entry) => entry.value === "")) {
        return null;
    }

    const rows: InfoRow[] = entries.map((entry) => ({
        label: entry.label,
        value: entry.value || NOT_STATED,
        emphasis: entry.value !== "",
        muted: entry.value === "",
    }));

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                Job Details
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[560px]">
                Taken from the post. Compare it with the original listing.
            </p>
            <InfoTable rows={rows} />
            {!facts.verified && (
                <p className="mt-3 text-[12px] text-[var(--text-tertiary)]">
                    Read from a screenshot, so these values could not be
                    checked against text.
                </p>
            )}
        </section>
    );
}