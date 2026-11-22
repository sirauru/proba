type ScoreSummaryProps = {
    score: number;
    risk: string;
    findings: string[];
    summary: string;
    sourceCount: number;
};

/*
 * DOCU: Picks color classes from the score range
 * @param {number} score - Trust score from 0 to 100
 * @returns {object} - { text, dot } class strings
 */
function getTone(score: number): { text: string; dot: string } {
    if (score < 40) {
        return { text: "text-red-600", dot: "bg-red-600" };
    }

    if (score < 70) {
        return { text: "text-amber-700", dot: "bg-amber-600" };
    }

    return { text: "text-green-700", dot: "bg-green-600" };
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
    const tone = getTone(score);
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