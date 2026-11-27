import { findOfficialSite } from "./assessment";
import { AuditError } from "./auditError";
import { checkCareers } from "./careers";
import { checkDomains, checkOfficialSite } from "./domainCheck";
import { findEvidence } from "./evidence";
import { extractJobDetails } from "./extractJob";
import { readJobUrl } from "./jina";
import { buildVerdict } from "./verdict";
import { extractFromScreenshots } from "./vision";
import type {
    AuditEvent,
    AuditMode,
    AuditResponse,
    CareersCheck,
    DomainCheck,
    JobDetails,
} from "@/types/audit";

const MAX_TEXT_CHARS = 15000;
const ROUTE_BUDGET_MS = 55000;
const LABEL_BUDGET_MS = 20000;

type Emit = (event: AuditEvent) => void;

/*
 * DOCU: Gets the job details for the chosen input mode
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Link, pasted text, or a JSON list of screenshot data URLs
 * @returns {Promise<JobDetails>} - Company, role, recruiter email, and website
 * @throws {AuditError} - When a link or screenshot cannot be read, or no job is found
 */
async function getJobDetails(
    mode: AuditMode,
    input: string
): Promise<JobDetails> {
    if (mode === "url") {
        return extractJobDetails(await readJobUrl(input));
    }

    if (mode === "text") {
        return extractJobDetails(input.slice(0, MAX_TEXT_CHARS));
    }

    return extractFromScreenshots(input);
}

/*
 * DOCU: Writes the progress line for the extraction step
 * @param {JobDetails} details - Company, role, email, and website from the post
 * @returns {string} - Company, role, and website joined with bullets
 */
function describeExtraction(details: JobDetails): string {
    const parts = [
        details.company || "company not found",
        `Role: ${details.role || "not found"}`,
    ];

    if (details.website) {
        parts.push(`Website: ${details.website}`);
    }

    return parts.join(" • ");
}

/*
 * DOCU: Writes the progress line for the domain check step
 * @param {DomainCheck} check - Domain check result
 * @returns {string} - Checked domain with its registration age, or a note when nothing was checked
 */
function describeDomainCheck(check: DomainCheck): string {
    if (!check.domain) {
        return "no website or business email to check";
    }

    return `${check.domain} • ${check.registered || "registration date not available"}`;
}

/*
 * DOCU: Writes the progress line for the web search step, with the careers result when the company site was searched
 * @param {number} count - Number of sources found
 * @param {CareersCheck} careers - Result of the search on the company's own site
 * @param {string} officialDomain - Company site domain, empty when none was found
 * @returns {string} - Source count in words, then the careers result after a bullet
 */
function describeSources(
    count: number,
    careers: CareersCheck,
    officialDomain: string
): string {
    const sources =
        count === 0
            ? "no sources found"
            : `${count} ${count === 1 ? "source" : "sources"} found`;

    if (careers.status === "found") {
        return `${sources} • listing found on ${officialDomain}`;
    }

    if (careers.status === "not_found") {
        return `${sources} • listing not found on ${officialDomain}`;
    }

    return sources;
}

/*
 * DOCU: Runs the full audit and reports each stage as it happens.
 * The domain check and the web search run at the same time. The careers search runs after them, since the official site comes from the sources.
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Link, pasted text, or screenshot data URL
 * @param {Emit} emit - Receives stage and detail events while the audit runs
 * @returns {Promise<AuditResponse>} - Sources, job details, domain check, and verdict
 * @throws {AuditError} - When the input cannot be read or no job is found
 */
export async function runAudit(
    mode: AuditMode,
    input: string,
    emit: Emit
): Promise<AuditResponse> {
    const startedAt = Date.now();
    const details = await getJobDetails(mode, input);

    emit({ type: "detail", step: 0, text: describeExtraction(details) });
    emit({ type: "stage", stage: "checking" });

    let searchDone = false;
    const [domainCheck, sources] = await Promise.all([
        checkDomains(details).then((check) => {
            emit({ type: "detail", step: 1, text: describeDomainCheck(check) });

            if (!searchDone) {
                emit({ type: "stage", stage: "scanning" });
            }

            return check;
        }),
        findEvidence(details).then((found) => {
            searchDone = true;

            return found;
        }),
    ]);

    emit({ type: "stage", stage: "scanning" });

    const officialDomain = findOfficialSite(sources, details.company);
    const [careers, siteCheck] = await Promise.all([
        checkCareers(details, officialDomain),
        checkOfficialSite(domainCheck.domain ? "" : officialDomain),
    ]);

    emit({
        type: "detail",
        step: 2,
        text: describeSources(sources.length, careers, officialDomain),
    });
    emit({ type: "stage", stage: "synthesizing" });

    const labelBudget = Math.min(
        LABEL_BUDGET_MS,
        ROUTE_BUDGET_MS - (Date.now() - startedAt)
    );
    const verdict = await buildVerdict(
        details,
        domainCheck,
        sources,
        careers,
        siteCheck,
        labelBudget
    );

    return { sources, details, domainCheck, careers, siteCheck, verdict };
}