import type { AuditRecord } from "@/types/audit";

/*
 * DOCU: List of the latest audits, hidden when the list is empty
 * @param {Array} audits - Records shaped as { id, value: { company, role, score, created_at } }
 */
export default function RecentAudits({
    audits = [],
}: {
    audits?: AuditRecord[];
}) {
    if (audits.length === 0) {
        return null;
    }

    const rows = audits.slice(0, 4).map((audit) => {
        const { company, role, score, created_at } = audit.value;
        let scoreColor = "text-green-700";

        if (score < 40) {
            scoreColor = "text-red-600";
        } else if (score < 70) {
            scoreColor = "text-amber-700";
        }

        return (
            <li
                key={audit.id}
                className="px-4 py-3 flex items-center justify-between"
            >
                <div>
                    <div className="text-[13px] font-medium text-[var(--text)]">
                        {company} — {role}
                    </div>
                    <div className="text-[11px] text-[var(--text-tertiary)]">
                        {new Date(created_at).toLocaleDateString()}
                    </div>
                </div>
                <div className={`text-[12px] font-medium ${scoreColor}`}>
                    {score}/100
                </div>
            </li>
        );
    });

    return (
        <section className="mt-12 max-w-[420px]">
            <h2 className="text-[13px] font-medium text-[var(--text-secondary)] mb-3">
                Recent audits
            </h2>
            <ul className="border border-[var(--border)] rounded-[12px] bg-[var(--surface)] divide-y divide-[var(--border)]">
                {rows}
            </ul>
        </section>
    );
}