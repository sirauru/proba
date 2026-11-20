import { AuditError } from "./auditError";
import { isBlockedUrl, parseHttpUrl } from "./blockedPlatforms";

const READER_URL = "https://r.jina.ai/";
const MAX_CHARS = 15000;
const MIN_CHARS = 200;
const WALL_PATTERN =
    /authwall|log in or sign up|sign in to (view|see|continue)|join linkedin|you must be (logged|signed) in/i;

/*
 * DOCU: Loads a job link through Jina Reader and returns the page as plain text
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
        response = await fetch(`${READER_URL}${url.href}`, {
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
        throw new AuditError(
            "BLOCKED",
            "This platform blocks automated readers",
            422
        );
    }

    if (!response.ok) {
        throw new AuditError(
            "FETCH_FAILED",
            "The page could not be read. Try again or paste the text.",
            502
        );
    }

    const text = (await response.text()).trim();
    const looksLikeWall = text.length < 3000 && WALL_PATTERN.test(text);

    if (text.length < MIN_CHARS || looksLikeWall) {
        throw new AuditError(
            "BLOCKED",
            "This platform blocks automated readers",
            422
        );
    }

    return text.slice(0, MAX_CHARS);
}