export const MAX_LINKS = 25;
const MAX_LINK_CHARS = 300;

/*
 * DOCU: Cleans one copied link, keeping web addresses and mail addresses.
 * @param {string} href - Raw link value
 * @returns {string} - Clean link, empty when the link is relative, uses another scheme, or is not valid
 */
function cleanLink(href: string): string {
    const value = href.trim();

    if (/^mailto:/i.test(value)) {
        const address = value.slice(7).split("?")[0].toLowerCase();

        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
            ? `mailto:${address}`
            : "";
    }

    try {
        const url = new URL(value);
        const isWeb = url.protocol === "http:" || url.protocol === "https:";

        return isWeb ? `${url.origin}${url.pathname}`.slice(0, MAX_LINK_CHARS) : "";
    } catch {
        return "";
    }
}

/*
 * DOCU: Reads the links out of rich text copied from a web page. The HTML is parsed in an inert document and never shown.
 * @param {string} html - text/html data from the paste event
 * @returns {string[]} - Distinct clean links, at most 25, empty when the copy holds no links
 */
export function extractLinks(html: string): string[] {
    if (!html) {
        return [];
    }

    const doc = new DOMParser().parseFromString(html, "text/html");
    const links = new Set<string>();

    for (const anchor of Array.from(doc.querySelectorAll("a[href]"))) {
        const clean = cleanLink(anchor.getAttribute("href") ?? "");

        if (clean) {
            links.add(clean);
        }

        if (links.size >= MAX_LINKS) {
            break;
        }
    }

    return [...links];
}