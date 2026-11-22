import type { AuditStatus } from "@/types/audit";

const stages: AuditStatus[] = [
    "extracting",
    "checking",
    "scanning",
    "synthesizing",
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
        running: "Scanning Reddit, Glassdoor, Indeed discussions...",
        finished: "Scanned Reddit, Glassdoor, Indeed discussions:",
    },
    {
        running: "Synthesizing Trust & Safety Score with source citations...",
        finished: "Synthesized Trust & Safety Score",
    },
];

/*
 * DOCU: Step list shown inside the audit card while the audit runs.
 * Steps appear one by one. Finished steps get a check and their result text, the running step gets a spinner.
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
                className="flex items-center gap-3 text-[13px] animate-fade-in"
            >
                <div
                    className={`w-5 h-5 shrink-0 rounded-full border flex items-center justify-center text-[10px] ${
                        isDone
                            ? "bg-[var(--black)] text-white border-[var(--black)]"
                            : "bg-[var(--surface-2)] border-[var(--border)]"
                    }`}
                >
                    {isDone ? (
                        "✓"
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
                <div className="min-w-0 text-[var(--text)]">
                    {isDone ? step.finished : step.running}{" "}
                    {isDone && details[index] && (
                        <span className="text-[var(--text-secondary)] break-words">
                            {details[index]}
                        </span>
                    )}
                </div>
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