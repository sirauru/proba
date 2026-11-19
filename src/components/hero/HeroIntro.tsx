import type { AuditRecord } from "@/types/audit";
import RecentAudits from "./RecentAudits";

const steps = [
    {
        title: "Paste the listing",
        text: "Any JobStreet, LinkedIn, Indeed URL, raw text, or private Facebook screenshot.",
    },
    {
        title: "Multiple checks. One investigation.",
        text: "Domain age, email mismatch, Reddit, Glassdoor, WHOIS, SEC filings.",
    },
    {
        title: "Get a verifiable score",
        text: "Trust & Safety Score 0-100 with clickable source links you can check.",
    },
];

/*
 * DOCU: Left column of the hero with headline, intro text, steps, and recent audits
 * @param {Array} audits - Recent audit records passed to RecentAudits
 */
export default function HeroIntro({ audits = [] }: { audits?: AuditRecord[] }) {
    const stepItems = steps.map((step, index) => (
        <li key={step.title} className="flex gap-4">
            <div className="shrink-0 w-7 h-7 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[12px] font-medium">
                {index + 1}
            </div>
            <div>
                <div className="text-[14px] font-medium text-[var(--text)]">
                    {step.title}
                </div>
                <div className="text-[13px] leading-[1.5] text-[var(--text-tertiary)] mt-1">
                    {step.text}
                </div>
            </div>
        </li>
    ));

    return (
        <div className="pt-2">
            <h1 className="text-[clamp(32px,5vw,56px)] font-semibold tracking-[-0.03em] leading-[0.95] text-[var(--text)]">
                Is this job
                <br />
                real?
            </h1>
            <p className="mt-6 text-[17px] leading-[1.6] text-[var(--text-secondary)] max-w-[420px]">
                Paste a job link, description, or screenshot. VeripsAI
                cross-checks live web discussions, employee reviews, and domain
                records to flag scams, ghost jobs, and toxic workplaces.
            </p>
            <div className="mt-10 hidden lg:block">
                <ol className="border-t border-[var(--border)] pt-8 space-y-7 max-w-[420px]">
                    {stepItems}
                </ol>
                <RecentAudits audits={audits} />
            </div>
        </div>
    );
}