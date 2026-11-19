type StatusBadgeProps = {
    status: "verified" | "mismatch";
    label: string;
};

/*
 * DOCU: Small neutral pill with a colored status icon
 * @param {"verified" | "mismatch"} status - Picks the check or cross icon and its color
 * @param {string} label - Text shown inside the pill
 */
export default function StatusBadge({ status, label }: StatusBadgeProps) {
    const isVerified = status === "verified";

    return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] align-middle">
            <svg
                className={`w-3 h-3 ${isVerified ? "text-green-600" : "text-red-600"}`}
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                {isVerified ? (
                    <path d="M5 10.5l3.5 3.5L15 6.5" />
                ) : (
                    <path d="M6 6l8 8M14 6l-8 8" />
                )}
            </svg>
            {label}
        </span>
    );
}