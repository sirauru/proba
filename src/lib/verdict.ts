import { labelSources } from "./evidenceLabels";
import { getRisk, scoreAudit } from "./score";
import type { DomainCheck, JobDetails, Source, Verdict } from "@/types/audit";

const HEADLINES: Record<string, string> = {
    "Low Risk": "No major warning signs were found.",
    "Medium Risk": "Some signals point to risk or could not be confirmed.",
    "High Risk": "Several warning signs match a recruitment scam pattern.",
};

/*
 * DOCU: Builds the final verdict. The score comes from fixed rules, and the AI only labels the web sources and summarizes them.
 * @param {JobDetails} details - Company, role, email, and website from the post
 * @param {DomainCheck} check - Domain and email check result
 * @param {Source[]} sources - Web sources found for the company
 * @param {number} budgetMs - Time left for the AI call in milliseconds
 * @returns {Promise<Verdict>} - Score, risk label, findings, and a short summary
 */
export async function buildVerdict(
    details: JobDetails,
    check: DomainCheck,
    sources: Source[],
    budgetMs: number
): Promise<Verdict> {
    const evidence = await labelSources(details.company, sources, budgetMs);
    const result = scoreAudit({
        details,
        check,
        sourceCount: sources.length,
        labels: evidence?.labels ?? [],
        labelsAvailable: evidence !== null,
    });
    const risk = getRisk(result.score);

    return {
        score: result.score,
        risk,
        findings: result.findings,
        summary: [HEADLINES[risk], evidence?.summary].filter(Boolean).join(" "),
        analyzed: evidence !== null,
    };
}