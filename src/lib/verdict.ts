import { assessAudit } from "./assessment";
import { labelSources } from "./evidenceLabels";
import type {
    CareersCheck,
    DomainCheck,
    JobDetails,
    OfficialSiteCheck,
    Source,
    Verdict,
    VerdictLabel,
} from "@/types/audit";

const HEADLINES: Record<VerdictLabel, string> = {
    LIKELY_LEGITIMATE: "Evidence supports legitimacy.",
    SUSPICIOUS: "Some warning signs were found.",
    LIKELY_SCAM: "Strong evidence of fraudulent activity.",
    UNVERIFIED: "Not enough evidence to establish legitimacy.",
};

/*
 * DOCU: Builds the final verdict. The label comes from fixed rules, and the AI only labels the web sources and summarizes them.
 * @param {JobDetails} details - Company, role, email, website, and scam signs from the post
 * @param {DomainCheck} check - Domain and email check result
 * @param {Source[]} sources - Web sources found for the company
 * @param {CareersCheck} careers - Result of the search on the company's own site
 * @param {OfficialSiteCheck} siteCheck - Age of the company site found in the sources
 * @param {number} budgetMs - Time left for the AI call in milliseconds
 * @returns {Promise<Verdict>} - Label, company and listing status, findings, and a short summary
 */
export async function buildVerdict(
    details: JobDetails,
    check: DomainCheck,
    sources: Source[],
    careers: CareersCheck,
    siteCheck: OfficialSiteCheck,
    budgetMs: number
): Promise<Verdict> {
    const evidence = await labelSources(details.company, sources, budgetMs);
    const result = assessAudit({
        details,
        check,
        sources,
        labels: evidence?.labels ?? [],
        careers,
        siteCheck,
        labelsAvailable: evidence !== null,
    });

    return {
        label: result.label,
        company: result.company,
        listing: result.listing,
        findings: result.findings,
        summary: [HEADLINES[result.label], evidence?.summary]
            .filter(Boolean)
            .join(" "),
        analyzed: evidence !== null,
    };
}