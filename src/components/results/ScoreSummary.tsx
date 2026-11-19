type ScoreSummaryProps = {
    score: number;
    risk: string;
};

const findings = [
    "Email domain does not match claimed company domain",
    "Website registered 12 days ago with privacy protection",
    "3 Reddit threads flag same Gmail recruitment pattern",
    "No matching listing on official bdo.com.ph/careers",
];

/*
 * DOCU: Picks color classes from the score range
 * @param {number} score - Trust score from 0 to 100
 * @returns {object} - { text, badge } class strings
 */
function getTone(score: number): { text: string; dot: string } {
    if (score < 40) {
        return {
            text: "text-red-600",
            dot: "bg-red-600",
        };
    }

    if (score < 70) {
        return {
            text: "text-amber-700",
            dot: "bg-amber-600",
        };
    }

    return {
        text: "text-green-700",
        dot: "bg-green-600",
    };
}

/*
 * DOCU: Big score number, risk badge, and the findings list. Findings are sample data for now.
 * @param {number} score - Trust score from 0 to 100
 * @param {string} risk - Risk label, such as High Risk
 */
export default function ScoreSummary({ score, risk }: ScoreSummaryProps) {
    const tone = getTone(score);

    const findingItems = findings.map((finding) => (
        <li key={finding} className="flex gap-2">
            <span className="text-[var(--text-tertiary)]">—</span>
            {finding}
        </li>
    ));

    return (
        <div className="flex flex-wrap gap-8 items-start">
            <div>
                <div className="flex items-baseline gap-2">
                    <div
                        className={`text-[56px] font-semibold tracking-[-0.04em] leading-none ${tone.text}`}
                    >
                        {score}
                        <span className="text-[28px] font-medium text-[var(--text-tertiary)]">
                            /100
                        </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-[13px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${tone.dot}`}
                        ></span>
                        {risk}
                    </div>
                </div>
                <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                    Trust & Safety Score • Synthesized from 6 verifiable
                    sources
                </p>
            </div>
            <div className="flex-1 min-w-[240px]">
                <h2 className="text-[13px] font-medium text-[var(--text)] mb-3">
                    Findings
                </h2>
                <ul className="space-y-2.5 text-[13px] leading-[1.5] text-[var(--text-secondary)]">
                    {findingItems}
                </ul>
            </div>
        </div>
    );
}