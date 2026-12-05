import { AuditError } from "./auditError";
import { isBlockedUrl, parseHttpUrl } from "./blockedPlatforms";
import { readWithFirecrawl } from "./firecrawl";

const READER_URL = "https://r.jina.ai/";
const MAX_CHARS = 15000;
const MIN_CHARS = 200;
const WALL_PATTERN =
    /authwall|log in or sign up|sign in to (view|see|continue)|join linkedin|you must be (logged|signed) in|attention required|just a moment|why have i been blocked|requiring captcha|verify you are (a )?human|enable javascript and cookies/i;
const TARGET_ERROR_PATTERN = /target url returned error (401|403|407|429|451)/i;

const TRACKING_PARAM =
    /^(utm_|ref$|origin$|pos$|sol$|trk|tracking|fbclid$|gclid$)/i;

/*
 * DOCU: Turns a LinkedIn search or collection link into the job's own page, using the currentJobId in the link
 * @param {URL} url - Parsed job link
 * @returns {string} - Direct job link, empty when the link is not a LinkedIn link with a valid job number
 */
function directLinkedInJob(url: URL): string {
    const host = url.hostname.toLowerCase();
    const id = url.searchParams.get("currentJobId") ?? "";
    const isLinkedIn = host === "linkedin.com" || host.endsWith(".linkedin.com");

    if (!isLinkedIn || url.pathname.startsWith("/jobs/view/")) {
        return "";
    }

    return /^\d{6,15}$/.test(id) ? `https://www.linkedin.com/jobs/view/${id}/` : "";
}

/*
 * DOCU: Removes the hash and tracking parameters from a job link, so the reader gets a stable address
 * @param {URL} url - Parsed job link
 * @returns {string} - Link without hash and tracking parameters
 */
export function cleanJobUrl(url: URL): string {
    const direct = directLinkedInJob(url);

    if (direct) {
        return direct;
    }

    const cleaned = new URL(url.href);

    cleaned.hash = "";

    for (const key of [...cleaned.searchParams.keys()]) {
        if (TRACKING_PARAM.test(key)) {
            cleaned.searchParams.delete(key);
        }
    }

    return cleaned.href;
}

/*
 * DOCU: Checks if page text is an error or login wall instead of a job post
 * @param {string} text - Page text
 * @returns {boolean} - True when the text looks like a wall
 */
function looksLikeWall(text: string): boolean {
    return (
        TARGET_ERROR_PATTERN.test(text.slice(0, 500)) ||
        (text.length < 3000 && WALL_PATTERN.test(text))
    );
}

/*
 * DOCU: Tries Firecrawl on a link that Jina could not read
 * @param {URL} url - Parsed job link
 * @returns {Promise<string>} - Page text from Firecrawl
 * @throws {AuditError} - BLOCKED when Firecrawl is off, fails, or also hits a wall
 */
async function readBlockedPage(url: URL): Promise<string> {
    const text = await readWithFirecrawl(cleanJobUrl(url));

    if (text && !looksLikeWall(text)) {
        return text;
    }

    throw new AuditError(
        "BLOCKED",
        "This platform blocks automated readers",
        422
    );
}

/*
 * DOCU: Loads a job link through Jina Reader and returns the page as plain text. Blocked pages go to Firecrawl.
 * @param {string} value - Link pasted by the visitor
 * @returns {Promise<string>} - Page text, cut to 15000 characters
 * @throws {AuditError} - INVALID_URL, BLOCKED, or FETCH_FAILED
 */
export async function readJobUrl(value: string): Promise<string> {
    const url = parseHttpUrl(value);

    if (!url) {
        throw new AuditError(
            "INVALID_URL",
            "Enter a full job link, such as https://example.com/job",
            400
        );
    }

    if (isBlockedUrl(url.href)) {
        throw new AuditError(
            "BLOCKED",
            "This platform blocks automated readers",
            422
        );
    }

    let response: Response;

    try {
        response = await fetch(`${READER_URL}${cleanJobUrl(url)}`, {
            headers: { Accept: "text/plain" },
            signal: AbortSignal.timeout(20000),
        });
    } catch {
        throw new AuditError(
            "FETCH_FAILED",
            "The page took too long to load. Try again or paste the text.",
            504
        );
    }

    if ([401, 403, 451].includes(response.status)) {
        return readBlockedPage(url);
    }

    if (!response.ok) {
        throw new AuditError(
            "FETCH_FAILED",
            "The page could not be read. Try again or paste the text.",
            502
        );
    }

    const text = (await response.text()).trim();
    if (text.length < MIN_CHARS || looksLikeWall(text)) {
        return readBlockedPage(url);
    }

    return text.slice(0, MAX_CHARS);
}