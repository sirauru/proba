import StatusBadge from "./StatusBadge";

export type InfoBadge = {
    status: "verified" | "mismatch";
    text: string;
};

export type InfoRow = {
    label: string;
    value: string;
    emphasis?: boolean;
    muted?: boolean;
    badge?: InfoBadge;
};

/*
 * DOCU: Displays label and value rows in a bordered, responsive table.
 * @param {InfoRow[]} rows - Label, value, optional badge, and text style flags
 */
export default function InfoTable({ rows }: { rows: InfoRow[] }) {
    const rowItems = rows.map((row) => {
        let valueStyle = "text-[var(--text)]";

        if (row.muted) {
            valueStyle = "text-[var(--text-tertiary)]";
        } else if (row.emphasis) {
            valueStyle = "font-medium text-[var(--text)]";
        }

        return (
            <div
                key={row.label}
                className="grid grid-cols-[min(32%,160px)_minmax(0,1fr)] border-t border-[var(--border)] first:border-t-0 max-[359px]:grid-cols-1"
            >
                <dt className="border-r border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-3 text-[var(--text-tertiary)] sm:px-4 max-[359px]:border-r-0 max-[359px]:bg-transparent max-[359px]:pb-0">
                    {row.label}
                </dt>
                <dd
                    className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 px-3 py-3 sm:px-4 ${valueStyle}`}
                >
                    <span className="min-w-0 break-words">{row.value}</span>
                    {row.badge && (
                        <StatusBadge
                            status={row.badge.status}
                            label={row.badge.text}
                        />
                    )}
                </dd>
            </div>
        );
    });

    return (
        <div className="mt-6 overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
            <dl className="text-[13px]">{rowItems}</dl>
        </div>
    );
}