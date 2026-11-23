type ScoreSummaryProps = {
    score: number;
    risk: string;
    findings: string[];
    summary: string;
    sourceCount: number;
};

const SHIELD_PATH = "M10 2.5l6 2.2v4.6c0 3.9-2.5 6.9-6 8.2-3.5-1.3-6-4.3-6-8.2V4.7l6-2.2z";

/*
 * DOCU: Picks the text color for the score number from the score range
 * @param {number} score - Trust score from 0 to 100
 * @returns {string} - Tailwind text color class
 */
function getScoreColor(score: number): string {
    if (score < 40) {
        return "text-red-600";
    }

    if (score < 70) {
        return "text-amber-700";
    }

    return "text-green-700";
}

/*
 * DOCU: Icon for the risk level. Shield with a check for Low Risk, warning triangle for Medium Risk, shield with a cross for High Risk.
 * @param {string} risk - Risk label, Low Risk, Medium Risk, or High Risk
 */
function RiskIcon({ risk }: { risk: string }) {
    const isLow = risk === "Low Risk";
    const isMedium = risk === "Medium Risk";
    let color = "text-red-600";

    if (isLow) {
        color = "text-green-600";
    } else if (isMedium) {
        color = "text-amber-600";
    }

    return (
        <svg
            className={`w-4 h-4 ${color}`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {isLow && (
                <>
                    <path d={SHIELD_PATH} />
                    <path d="M7.2 10.2l2 2 3.6-3.8" />
                </>
            )}
            {isMedium && (
                <>
                    <path d="M10 3.2l7 12.3H3L10 3.2z" />
                    <path d="M10 8.4v3.2" />
                    <path d="M10 13.6h.01" />
                </>
            )}
            {!isLow && !isMedium && (
                <>
                    <path d={SHIELD_PATH} />
                    <path d="M7.8 7.8l4.4 4.4M12.2 7.8l-4.4 4.4" />
                </>
            )}
        </svg>
    );
}

/*
 * DOCU: Big score number, risk pill, findings list, and the summary of the web sources
 * @param {number} score - Trust score from 0 to 100
 * @param {string} risk - Risk label, such as High Risk
 * @param {string[]} findings - Signals behind the score, empty shows a no warning signs line
 * @param {string} summary - Short text about the verdict and what the web sources show
 * @param {number} sourceCount - Number of web sources found for the company
 */
export default function ScoreSummary({
    score,
    risk,
    findings,
    summary,
    sourceCount,
}: ScoreSummaryProps) {
    const shownFindings =
        findings.length > 0 ? findings : ["No warning signs found"];
    const findingItems = shownFindings.map((finding) => (
        <li key={finding} className="flex gap-2">
            <span className="text-[var(--text-tertiary)]">—</span>
            {finding}
        </li>
    ));

    return (
        <div>
            <div className="flex flex-wrap gap-8 items-start">
                <div>
                    <div className="flex items-baseline gap-2">
                        <div
                            className={`text-[56px] font-semibold tracking-[-0.04em] leading-none ${getScoreColor(score)}`}
                        >
                            {score}
                            <span className="text-[28px] font-medium text-[var(--text-tertiary)]">
                                /100
                            </span>
                        </div>
                        <div className="inline-flex items-center gap-1.5 text-[13px] font-medium px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
                            <RiskIcon risk={risk} />
                            {risk}
                        </div>
                    </div>
                    <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                        Trust & Safety Score • Based on {sourceCount}{" "}
                        {sourceCount === 1 ? "source" : "sources"}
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
            {summary && (
                <p className="mt-8 max-w-[560px] text-[14px] leading-[1.6] text-[var(--text-secondary)]">
                    {summary}
                </p>
            )}
        </div>
    );
}