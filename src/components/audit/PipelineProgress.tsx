import type { AuditStatus } from "@/types/audit";
import ThoughtLine from "./ThoughtLine";
import TypedText from "./TypedText";

const stages: AuditStatus[] = [
    "extracting",
    "checking",
    "scanning",
    "synthesizing",
];

const THOUGHTS: string[][] = [
    [
        "Reading the company and job title...",
        "Looking for an email or website...",
        "Checking for requests for money...",
        "Checking for chat-app-only applications...",
        "Looking for ID or bank detail requests...",
        "Reading the pay, location, and setup...",
        "Checking for no-interview promises...",
        "Noting the posting date...",
        "Still reading, this can take a moment...",
    ],
    [
        "Looking up the website's age...",
        "Comparing the site with the company name...",
        "Checking the email provider...",
        "Asking the domain registry for dates...",
        "Checking for lookalike domain names...",
        "Checking that the email and website match...",
        "The registry is slow, still waiting...",
    ],
    [
        "Searching for scam reports...",
        "Looking for employee reviews...",
        "Checking the company's own site...",
        "Looking for the job on the careers page...",
        "Reading review sites...",
        "Setting aside job search pages...",
        "Looking for warnings about fake recruiters...",
        "Matching sources to the company name...",
        "Checking who the company really is...",
        "Search is slow right now, still going...",
    ],
    [
        "Weighing the evidence...",
        "Reading each source...",
        "Labeling scam reports and reviews...",
        "Separating verified from unverified...",
        "Checking the company and the listing...",
        "Writing the summary...",
        "Still working, trying other models...",
    ],
];

const progressWidths: Record<string, string> = {
    extracting: "w-[20%]",
    checking: "w-[45%]",
    scanning: "w-[75%]",
    synthesizing: "w-[90%]",
};

const steps = [
    {
        running: "Extracting company, role, and domain...",
        finished: "Extracted company:",
    },
    {
        running: "Checking domain registration...",
        finished: "Checked domain registration:",
    },
    {
        running: "Searching scam reports, reviews, and the company site...",
        finished: "Searched scam reports, reviews, and the company site:",
    },
    {
        running: "Building the verdict from the evidence...",
        finished: "Built the verdict",
    },
];

/*
 * DOCU: Displays audit steps, with completed checks and a spinner for the running step.
 * @param {AuditStatus} status - Running stage, idle and done render nothing
 * @param {string[]} details - Result text for each finished step, by step number
 */
export default function PipelineProgress({
    status,
    details,
}: {
    status: AuditStatus;
    details: string[];
}) {
    const currentIndex = stages.indexOf(status);

    if (currentIndex === -1) {
        return null;
    }

    const stepItems = steps.slice(0, currentIndex + 1).map((step, index) => {
        const isDone = index < currentIndex;

        return (
            <li
                key={step.running}
                className="flex flex-wrap items-center gap-x-3 text-[13px] animate-fade-in"
            >
                <div
                    className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center text-[10px] ${
                        isDone
                            ? "bg-green-600 text-white border-green-600 animate-check-pop motion-reduce:animate-none"
                            : "bg-[var(--surface-2)] border-[var(--border)]"
                    }`}
                >
                    {isDone ? (
                        <svg
                            className="w-3 h-3"
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path
                                className="animate-check-draw motion-reduce:animate-none"
                                d="M5 10.5l3.5 3.5L15 6.5"
                                pathLength="1"
                                strokeDasharray="1"
                            />
                        </svg>
                    ) : (
                        <svg
                            className="w-3 h-3 animate-spin text-[var(--text-secondary)]"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                        >
                            <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                            />
                            <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                            />
                        </svg>
                    )}
                </div>
                <div className="min-w-0 flex-1 text-[var(--text)]">
                    {isDone ? step.finished : step.running}{" "}
                    {isDone && details[index] && (
                        <span className="text-[var(--text-secondary)] break-words">
                            <TypedText
                                key={details[index]}
                                text={details[index]}
                            />
                        </span>
                    )}
                </div>
                {!isDone && <ThoughtLine lines={THOUGHTS[index]} />}
            </li>
        );
    });

    return (
        <div className="p-6">
            <h2 className="text-[14px] font-medium text-[var(--text)]">
                Running investigation pipeline
            </h2>
            <ul className="mt-5 space-y-3">{stepItems}</ul>
            <div className="mt-6 h-1 rounded-full bg-[var(--border)] overflow-hidden">
                <div
                    className={`h-full bg-[var(--black)] transition-all duration-700 animate-pulse ${progressWidths[status]}`}
                ></div>
            </div>
            <p
                role="status"
                className="mt-3 text-[12px] text-[var(--text-tertiary)]"
            >
                Please wait, this usually takes 10 to 30 seconds. Keep this page
                open.
            </p>
        </div>
    );
}