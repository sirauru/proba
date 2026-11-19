export default function NextSteps() {
    return (
        <aside className="mt-4 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] p-4">
            <h2 className="text-[12px] font-medium text-[var(--text)]">
                What happens next?
            </h2>
            <p className="mt-2 text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                If this is a scam, report the posting, do not pay fees, and
                verify directly at{" "}
                <span className="font-medium text-[var(--text)]">
                    bdo.com.ph/careers
                </span>
                . Official recruiters will never ask for processing fees via
                GCash.
            </p>
        </aside>
    );
}