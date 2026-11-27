import { brandName, companyTokens } from "./domainCheck";
import { searchWeb, type SearchResult } from "./tavily";
import type { JobDetails, Source } from "@/types/audit";

const REVIEW_DOMAINS = [
    "reddit.com",
    "glassdoor.com",
    "indeed.com",
    "jobstreet.com",
];
const MAX_SOURCES = 8;
const SNIPPET_CHARS = 280;
const BLOCK_PAGE_TITLE =
    /just a moment|attention required|access denied|are you (a )?human|verify you are|403 forbidden|captcha/i;

/*
 * DOCU: Gets the host of a link without www
 * @param {string} url - Full link
 * @returns {string} - Host such as reddit.com, empty when the link is not valid
 */
function hostOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, "");
    } catch {
        return "";
    }
}

/*
 * DOCU: Checks if a search result talks about the company. Two name words must appear, or one when the name has only one.
 * @param {SearchResult} result - Search result with title and content
 * @param {string[]} tokens - Lowercase words of the company name
 * @returns {boolean} - True when the title or content holds enough of the name
 */
function mentionsCompany(result: SearchResult, tokens: string[]): boolean {
    const text = `${result.title} ${result.content}`.toLowerCase();
    const needed = Math.min(tokens.length, 2);
    const found = tokens.filter((token) => text.includes(token)).length;

    return found >= needed;
}

/*
 * DOCU: Shortens result text to one clean line
 * @param {string} content - Text from a search result
 * @returns {string} - Text on one line, cut to 280 characters
 */
function toSnippet(content: string): string {
    const clean = content.replace(/\s+/g, " ").trim();

    return clean.length > SNIPPET_CHARS
        ? `${clean.slice(0, SNIPPET_CHARS).trimEnd()}...`
        : clean;
}

/*
 * DOCU: Searches the web for scam warnings, employee reviews, and the official site of the company
 * @param {JobDetails} details - Company, role, email, and website from the post
 * @returns {Promise<Source[]>} - Up to 8 sources that mention the company, best match first, empty when none are found
 */
export async function findEvidence(details: JobDetails): Promise<Source[]> {
    const company = details.company.trim();
    const tokens = companyTokens(company);

    if (tokens.length === 0) {
        return [];
    }

    const name = brandName(company);
    const [scamResults, reviewResults, officialResults] = await Promise.all([
        searchWeb(`${name} scam fake job recruitment warning`),
        searchWeb(`${name} employee reviews work culture`, {
            includeDomains: REVIEW_DOMAINS,
        }),
        searchWeb(`${name} official website`, { maxResults: 3 }),
    ]);
    const ranked = [
        ...officialResults,
        ...[...scamResults, ...reviewResults].sort((a, b) => b.score - a.score),
    ];
    const seen = new Set<string>();
    const sources: Source[] = [];

    for (const result of ranked) {
        if (
            seen.has(result.url) ||
            BLOCK_PAGE_TITLE.test(result.title) ||
            !mentionsCompany(result, tokens)
        ) {
            continue;
        }

        seen.add(result.url);
        sources.push({
            title: result.title,
            url: result.url,
            source: hostOf(result.url),
            snippet: toSnippet(result.content),
        });

        if (sources.length === MAX_SOURCES) {
            break;
        }
    }

    return sources;
}