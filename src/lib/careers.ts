import { rootDomain } from "./domainCheck";
import { searchWeb } from "./tavily";
import type { CareersCheck, JobDetails, Source } from "@/types/audit";

const MAX_RESULTS = 5;
const ROLE_FILLER = new Set(["and", "the", "for", "with"]);
const HYPE_PART =
    /^(urgent(ly)?( hiring)?|(now )?hiring( now)?|immediate( hiring)?|walk[- ]?in( interview)?)$/i;

/*
 * DOCU: Picks the job title out of a post title, such as URGENT HIRING | L1 Service Desk | Greenhills to L1 Service Desk
 * @param {string} role - Job title as written in the post
 * @returns {string} - First part that is not a hype phrase, the whole title when nothing else is left
 */
export function searchRole(role: string): string {
    const parts = role
        .split(/\s*[|(]\s*/)
        .map((part) => part.trim())
        .filter(Boolean);
    const clean = parts.filter((part) => !HYPE_PART.test(part));

    return clean[0] ?? parts[0] ?? role.trim();
}

/*
 * DOCU: Splits a job title into lowercase words, dropping filler and words under three characters
 * @param {string} role - Job title as written in the post
 * @returns {string[]} - Meaningful words of the title
 */
function roleTokens(role: string): string[] {
    return role
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 3 && !ROLE_FILLER.has(token));
}

/*
 * DOCU: Checks if a search result talks about the role. Two title words must appear, or all of them when the title has fewer.
 * @param {SearchResult} result - Search result with title and content
 * @param {string[]} tokens - Meaningful words of the job title
 * @returns {boolean} - True when the title or content holds enough of the role words
 */
function mentionsRole(
    result: { title: string; content: string },
    tokens: string[]
): boolean {
    const text = `${result.title} ${result.content}`.toLowerCase();
    const needed = Math.min(tokens.length, 2);
    const found = tokens.filter((token) => text.includes(token)).length;

    return found >= needed;
}

/*
 * DOCU: Checks if a result link belongs to the official domain, so a stray result from another site never counts
 * @param {SearchResult} result - Search result with its link
 * @param {string} domain - Registrable domain of the company site
 * @returns {boolean} - True when the link host reduces to the same registrable domain
 */
function isOnOfficialSite(result: { url: string }, domain: string): boolean {
    try {
        const host = new URL(result.url).hostname.replace(/^www\./, "");

        return rootDomain(host) === domain;
    } catch {
        return false;
    }
}

/*
 * DOCU: Checks known sources and the official domain for the role. Uses 1 credit; skipped without a role or domain.
 * @param {JobDetails} details - Company and role from the post
 * @param {string} officialDomain - Registrable domain taken from the web sources, empty when none matched the company
 * @param {Source[]} sources - Web sources already found
 * @returns {Promise<CareersCheck>} - found with the page link, not_found, or skipped
 */
export async function checkCareers(
    details: JobDetails,
    officialDomain: string,
    sources: Source[] = []
): Promise<CareersCheck> {
    const role = searchRole(details.role);
    const tokens = roleTokens(role);

    if (!officialDomain || tokens.length === 0) {
        return { status: "skipped", url: "" };
    }

    const known = sources.find(
        (source) =>
            isOnOfficialSite(source, officialDomain) &&
            mentionsRole({ title: source.title, content: source.snippet }, tokens)
    );

    if (known) {
        return { status: "found", url: known.url };
    }

    const results = await searchWeb(`${role} ${details.company} careers`, {
        maxResults: MAX_RESULTS,
        includeDomains: [officialDomain],
    });
    const match = results.find(
        (result) =>
            isOnOfficialSite(result, officialDomain) &&
            mentionsRole(result, tokens)
    );

    return match
        ? { status: "found", url: match.url }
        : { status: "not_found", url: "" };
}