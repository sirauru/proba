const blockedHosts = ["facebook.com", "fb.com", "instagram.com"];

/*
 * DOCU: Reads a pasted link as an http or https URL. Adds https:// when the scheme is missing.
 * @param {string} value - Raw text from the input
 * @returns {URL | null} - Parsed URL, or null when the text is not a usable link
 */
export function parseHttpUrl(value: string): URL | null {
    const trimmed = value.trim();

    for (const candidate of [trimmed, `https://${trimmed}`]) {
        try {
            const url = new URL(candidate);
            const isHttp = url.protocol === "http:" || url.protocol === "https:";

            if (isHttp && url.hostname.includes(".")) {
                return url;
            }
        } catch {
            continue;
        }
    }

    return null;
}

/*
 * DOCU: Checks if a link belongs to a platform known to block automated readers
 * @param {string} value - Raw text from the input
 * @returns {boolean} - True for a blocked platform, false for anything else
 */
export function isBlockedUrl(value: string): boolean {
    const url = parseHttpUrl(value);

    if (!url) {
        return false;
    }

    const host = url.hostname.replace(/^www\./, "");

    return blockedHosts.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
}