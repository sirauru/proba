import { assessAudit } from "./assessment";
import { labelSources } from "./evidenceLabels";
import type {
    CareersCheck,
    CompanyStatus,
    DomainCheck,
    JobDetails,
    ListingStatus,
    OfficialSiteCheck,
    Source,
    Verdict,
    VerdictLabel,
} from "@/types/audit";

const INCOMPLETE_HEADLINE = "Analysis incomplete, so this result may change.";
const COMPANY_ONLY_HEADLINE =
    "The company looks legitimate, but this listing is not confirmed.";

/*
 * DOCU: Picks the opening sentence of the summary from the label and the listing status
 * @param {VerdictLabel} label - Verdict label
 * @param {ListingStatus} listing - How well this listing is confirmed
 * @param {string} listedOn - Job board name, empty when the post did not come from a known board
 * @returns {string} - Opening sentence
 */
function describeHeadline(
    label: VerdictLabel,
    listing: ListingStatus,
    listedOn: string
): string {
    if (label === "LIKELY_LEGITIMATE" && listing === "listed") {
        return `The company appears legitimate, and the job listing is published on ${listedOn}. However, the employer's direct authorization of this specific vacancy has not been independently confirmed.`;
    }

    if (label === "LIKELY_LEGITIMATE" && listing !== "found") {
        return COMPANY_ONLY_HEADLINE;
    }

    return HEADLINES[label];
}

const HEADLINES: Record<VerdictLabel, string> = {
    LIKELY_LEGITIMATE: "Evidence supports legitimacy.",
    SUSPICIOUS: "Some warning signs were found.",
    LIKELY_SCAM: "Strong evidence of fraudulent activity.",
    UNVERIFIED: "Not enough evidence to establish legitimacy.",
};

const COMPANY_SENTENCES: Record<CompanyStatus, string> = {
    verified: "The company has a **visible online presence**.",
    partial:
        "There are **some signs the company exists**, but not enough to confirm it.",
    unverified: "The company could **not be confirmed** online.",
    flagged: "There are **warning signs about the company**.",
};

const LISTING_SENTENCES: Record<ListingStatus, string> = {
    found: "The role is **mentioned on the company's own site**.",
    listed: "The job is **listed on a job site**, but the employer's authorization is not confirmed.",
    not_confirmed: "**This listing is not confirmed** from the post.",
    warning: "The post shows **warning signs**.",
};

/*
 * DOCU: Writes the summary paragraph from the checks, without AI. Key phrases sit between ** marks.
 * @param {JobDetails} details - Job details from the post
 * @param {CompanyStatus} company - How well the company is confirmed
 * @param {ListingStatus} listing - How well this listing is confirmed
 * @returns {string} - Two to four short sentences
 */
function describeWithoutAi(
    details: JobDetails,
    company: CompanyStatus,
    listing: ListingStatus
): string {
    const listingSentence =
        listing === "listed" && details.listedOn
            ? `The job is **listed on ${details.listedOn}**, but the employer's authorization is not confirmed.`
            : LISTING_SENTENCES[listing];
    const parts = [COMPANY_SENTENCES[company], listingSentence];

    if (details.isAgency) {
        parts.push("It looks like a **staffing agency**, so ask who the client is.");
    }

    if (details.boardProfile) {
        parts.push(
            `The job site rates the employer **${details.boardProfile.rating.toFixed(1)} out of 5**.`
        );
    }

    return parts.join(" ");
}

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
    const headline =
        evidence === null && result.label === "UNVERIFIED"
            ? INCOMPLETE_HEADLINE
            : describeHeadline(result.label, result.listing, details.listedOn);
    const body =
        evidence?.summary ||
        describeWithoutAi(details, result.company, result.listing);

    return {
        label: result.label,
        company: result.company,
        listing: result.listing,
        findings: result.findings,
        summary: `${headline} ${body}`,
        analyzed: evidence !== null,
    };
}