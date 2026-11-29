import type { ListingStatus, VerdictLabel } from "@/types/audit";

type NextStepsProps = {
    label: VerdictLabel;
    listing: ListingStatus;
    listedOn: string;
    isAgency: boolean;
    analyzed: boolean;
    className?: string;
};

const MAX_STEPS = 4;
const FEE_STEP = "Never pay application, training, or reservation fees.";

const ICON_COLOR: Record<VerdictLabel, string> = {
    LIKELY_SCAM: "text-red-600",
    SUSPICIOUS: "text-amber-600",
    UNVERIFIED: "text-[var(--text-tertiary)]",
    LIKELY_LEGITIMATE: "text-green-600",
};

/*
 * DOCU: Builds suggested next steps from the verdict and listing status.
 * @param {NextStepsProps} input - Verdict and listing data the steps depend on
 * @returns {string[]} - Up to 4 steps, the fee warning last
 */
function getSteps(input: NextStepsProps): string[] {
    const { label, listing, listedOn, isAgency, analyzed } = input;

    if (label === "LIKELY_SCAM") {
        return [
            "Do not send money, ID numbers, or personal documents.",
            "Report the post on the platform where it appeared.",
            "Verify any job only through the company's official website or phone number.",
        ];
    }

    const steps: string[] = [];

    if (label === "SUSPICIOUS") {
        steps.push(
            "Do not share documents or pay anything until the warning signs are explained.",
            "Check the company and the job on its official website."
        );
    } else if (label === "UNVERIFIED") {
        if (!analyzed) {
            steps.push(
                "Run the audit again in a few minutes. Part of the analysis was unavailable."
            );
        }

        steps.push(
            "Confirm the company on its official website before sharing documents.",
            "Look for this job on the company's careers page."
        );
    } else if (listing === "found") {
        steps.push(
            "The company's own site mentions this role. Apply through that site when possible."
        );
    } else if (listing === "listed") {
        steps.push(
            `The job is listed on ${listedOn}. Confirm it on the company's careers page before sharing documents.`,
            "Check that the recruiter's email ends in the company's website domain."
        );
    } else {
        steps.push(
            "The company looks real, but this post could not be matched to it. Check the company's careers page before sharing documents.",
            "Check that the recruiter's email ends in the company's website domain."
        );
    }

    if (isAgency) {
        steps.push(
            "Ask which client company you would work for and how long the contract lasts."
        );
    }

    return [...steps.slice(0, MAX_STEPS - 1), FEE_STEP];
}

export default function NextSteps(props: NextStepsProps) {
    const steps = getSteps(props);

    return (
        <aside
            className={`${props.className ?? "mt-4"} border border-[var(--border)] rounded-[12px] bg-[var(--surface)] p-4`}
        >
            <h2 className="text-[12px] font-medium text-[var(--text)]">
                What to do next
            </h2>
            <ul className="mt-3 space-y-2.5">
                {steps.map((step) => (
                    <li
                        key={step}
                        className="flex gap-2 text-[12px] leading-[1.5] text-[var(--text-secondary)]"
                    >
                        <svg
                            className={`w-4 h-4 shrink-0 mt-px ${ICON_COLOR[props.label]}`}
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M7 4l6 6-6 6" />
                        </svg>
                        <span className="min-w-0 break-words">{step}</span>
                    </li>
                ))}
            </ul>
        </aside>
    );
}