import type { AuditRecord } from "@/types/audit";
import RecentAudits from "./RecentAudits";

const steps = [
    {
        title: "Paste the listing",
        text: "Any job link, pasted job text, or a screenshot of the post.",
    },
    {
        title: "Multiple checks. One investigation.",
        text: "Domain age, email match, scam reports, employee reviews, and the company's own site.",
    },
    {
        title: "Get a clear verdict",
        text: "Likely legitimate, suspicious, likely scam, or unverified, with source links to check.",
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
            <h1 className="font-display text-[clamp(30px,4vw,46px)] font-extrabold tracking-[-0.04em] leading-[1.02] text-[var(--text)]">
                Make Every
                <br />
                Application a
                <br />
                <span className="bg-gradient-to-r from-green-700 to-emerald-500 bg-clip-text text-transparent">
                    Safer Choice
                </span>
            </h1>
            <p className="mt-4 text-[16px] leading-[1.5] text-[var(--text-secondary)] max-w-[420px]">
                Paste a job link, description, or screenshot. VeripsAI
                cross-checks scam reports, employee reviews, and domain
                records, then shows what is verified and what is not.
            </p>
            <div className="mt-6 hidden lg:block">
                <ol className="border-t border-[var(--border)] pt-6 space-y-5 max-w-[420px]">
                    {stepItems}
                </ol>
                <RecentAudits audits={audits} />
            </div>
        </div>
    );
}