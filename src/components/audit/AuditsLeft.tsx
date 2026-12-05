import Tooltip from "@/components/ui/Tooltip";
import type { LimitStatus } from "@/types/audit";

/*
 * DOCU: Dots and a line that show the free audits left today, hidden when limits are off
 * @param {LimitStatus | null} status - Counts from the limits endpoint
 */
export default function AuditsLeft({ status }: { status: LimitStatus | null }) {
    if (!status) {
        return null;
    }

    const left = Math.min(status.visitorLeft, status.siteLeft);
    const isShared = status.siteLeft < status.visitorLeft;
    const dots = Array.from(
        { length: status.visitorLimit },
        (_, index) => index < left
    );
    const resetTime = new Date(status.resetAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
    });
    const text =
        left === 0
            ? `No free audits left today. Resets at ${resetTime}.`
            : `${left} free ${left === 1 ? "audit" : "audits"} left today`;
    const hint = `Each visitor gets ${status.visitorLimit} free audits a day, and all visitors share ${status.siteLimit} a day. Auditing the same link or text again does not use one.`;

    return (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-[var(--text-secondary)]">
            <span className="flex items-center">
                <Tooltip text={hint}>
                    <span className="flex items-center gap-1" aria-hidden="true">
                        {dots.map((filled, index) => (
                            <span
                                key={index}
                                className={`h-2 w-2 rounded-full ${
                                    filled
                                        ? "bg-green-600"
                                        : "border border-[var(--border-strong)]"
                                }`}
                            />
                        ))}
                    </span>
                </Tooltip>
            </span>
            <span>{text}</span>
            {isShared && left > 0 && (
                <span className="text-[var(--text-tertiary)]">
                    (shared by all visitors)
                </span>
            )}
        </div>
    );
}