import { searchRole } from "./careers";
import { brandName, companyTokens, jobBoardName } from "./domainCheck";
import { searchWeb, type SearchResult } from "./tavily";
import type { JobDetails, Source } from "@/types/audit";

const REVIEW_DOMAINS = [
    "reddit.com",
    "glassdoor.com",
    "indeed.com",
    "jobstreet.com",
];
const MAX_SOURCES = 8;
const MAX_PER_HOST = 2;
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
 * @returns {boolean} - True when the title or content holds enough of the name
 */
function mentionsCompany(result: SearchResult, tokens: string[]): boolean {
    const text = `${result.title} ${result.content}`.toLowerCase();
    const needed = Math.min(tokens.length, 2);
    const found = tokens.filter((token) => text.includes(token)).length;

    return found >= needed;
}

const JOB_LIST_PAGE =
    /(\/q-[^/]*jobs|\/jobs?\/|\/jobs?$|-jobs(\.html|\/|$)|\/viewjob|\/job\/)/i;

/*
 * DOCU: Detects job-listing pages on known job boards
 * @returns {boolean} - True for a listing page on a known job board
 */
function isJobListing(url: string): boolean {
    try {
        const parsed = new URL(url);

        return (
            jobBoardName(parsed.hostname) !== "" &&
            JOB_LIST_PAGE.test(parsed.pathname)
        );
    } catch {
        return false;
    }
}

const NOISE_HOSTS = ["tavily.com"];

/*
 * DOCU: Excludes personal LinkedIn profiles and search-service pages
 * @returns {boolean} - True when the source should be dropped
 */
function isNoiseSource(url: string): boolean {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.replace(/^www\./, "");

        if (NOISE_HOSTS.some((noise) => host === noise || host.endsWith(`.${noise}`))) {
            return true;
        }

        return host.endsWith("linkedin.com") && /^\/(in|pub)\//i.test(parsed.pathname);
    } catch {
        return false;
    }
}

/*
 * DOCU: Shortens result text to one clean line
 * @param {string} content - Text from a search result
 * @returns {string} - Text on one line, cut to 280 characters
 */
function toSnippet(content: string): string {
    const clean = content
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/(^|\s)#{1,6}\s+/g, " · ")
        .replace(/[*`>]+/g, "")
        .replace(/\s+/g, " ")
        .replace(/\b1\.\s*5\s+2\.\s*4\s+3\.\s*3\s+4\.\s*2\s+5\.\s*1\b/g, "")
        .replace(/\b\d\.\s+(?=\d(?:\.\d)?\s+out of)/g, "· ")
        .replace(/(\d(?:\.\d)?) out of 5 stars for /g, "$1/5 for ")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^(·\s*)+/, "");

    return clean.length > SNIPPET_CHARS
        ? `${clean.slice(0, SNIPPET_CHARS).trimEnd()}...`
        : clean;
}

/*
 * DOCU: Finds scam warnings, employee reviews, and company careers pages
 * @returns {Promise<Source[]>} - Up to 8 sources that mention the company, best match first, empty when none are found
 */
export async function findEvidence(details: JobDetails): Promise<Source[]> {
    const company = details.company.trim();
    const tokens = companyTokens(company);

    if (tokens.length === 0) {
        return [];
    }

    const name = brandName(company);
    const role = searchRole(details.role);
    const [scamResults, reviewResults, careerResults] = await Promise.all([
        searchWeb(`${name} scam fake job recruitment warning`),
        searchWeb(`${name} employee reviews work culture`, {
            includeDomains: REVIEW_DOMAINS,
        }),
        searchWeb(`${name} ${role} careers`.replace(/\s+/g, " ").trim(), {
            maxResults: 3,
        }),
    ]);
    const ranked = [
        ...careerResults,
        ...[...scamResults, ...reviewResults].sort((a, b) => b.score - a.score),
    ];
    const seen = new Set<string>();
    const perHost = new Map<string, number>();
    const sources: Source[] = [];

    for (const result of ranked) {
        if (
            seen.has(result.url) ||
            BLOCK_PAGE_TITLE.test(result.title) ||
            isJobListing(result.url) ||
            isNoiseSource(result.url) ||
            (perHost.get(hostOf(result.url)) ?? 0) >= MAX_PER_HOST ||
            !mentionsCompany(result, tokens)
        ) {
            continue;
        }

        seen.add(result.url);
        perHost.set(hostOf(result.url), (perHost.get(hostOf(result.url)) ?? 0) + 1);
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