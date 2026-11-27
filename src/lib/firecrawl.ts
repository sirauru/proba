const API_URL = "https://api.firecrawl.dev/v2/scrape";
const TIMEOUT_MS = 20000;
const MAX_CHARS = 15000;
const MIN_CHARS = 200;

/*
 * DOCU: Reads a job link with Firecrawl as markdown, costs 1 credit
 * @param {string} url - Cleaned job link
 * @returns {Promise<string | null>} - Page text cut to 15000 characters, null when the key is missing, the request fails, or the page is empty or blocked
 */
export async function readWithFirecrawl(url: string): Promise<string | null> {
    const apiKey = process.env.FIRECRAWL_API_KEY;

    if (!apiKey) {
        console.warn("FIRECRAWL_API_KEY is not set");
        return null;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                url,
                formats: ["markdown"],
                onlyMainContent: true,
                timeout: TIMEOUT_MS,
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS + 2000),
        });

        if (!response.ok) {
            console.warn(`Firecrawl: status ${response.status}`);
            return null;
        }

        const data = await response.json();
        const targetStatus = data?.data?.metadata?.statusCode;
        const markdown = data?.data?.markdown;

        if (typeof targetStatus === "number" && targetStatus >= 400) {
            console.warn(`Firecrawl: target returned ${targetStatus}`);
            return null;
        }

        if (typeof markdown !== "string" || markdown.trim().length < MIN_CHARS) {
            console.warn("Firecrawl: empty or short page");
            return null;
        }

        return markdown.trim().slice(0, MAX_CHARS);
    } catch {
        console.warn("Firecrawl: request failed or timed out");
        return null;
    }
}