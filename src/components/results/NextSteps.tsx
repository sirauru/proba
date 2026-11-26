import type { VerdictLabel } from "@/types/audit";

type NextStepsProps = {
    label: VerdictLabel;
};

const ADVICE: Record<VerdictLabel, string> = {
    LIKELY_SCAM:
        "Do not send money, ID numbers, or personal documents. Report the post on the platform where it appeared. Verify the job only through the company's official website or phone number.",
    SUSPICIOUS:
        "Verify the company and the job on its official website before sharing any documents. Check the poster's profile on the platform. Never pay a fee to apply.",
    UNVERIFIED:
        "The evidence found is not enough to confirm this job. Verify the company on its official website and check the poster's profile before sharing documents. Legitimate employers do not ask for fees to apply.",
    LIKELY_LEGITIMATE:
        "The company appears real, but the listing itself could not be confirmed from the post. Check the job on the company's official careers page, and never pay application, training, or reservation fees.",
};

/*
 * DOCU: Advice card under the sidebar, with text that matches the verdict label
 * @param {VerdictLabel} label - Verdict label
 */
export default function NextSteps({ label }: NextStepsProps) {
    return (
        <aside className="mt-4 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] p-4">
            <h2 className="text-[12px] font-medium text-[var(--text)]">
                What happens next?
            </h2>
            <p className="mt-2 text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                {ADVICE[label]}
            </p>
        </aside>
    );
}