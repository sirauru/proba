const API_URL = "https://api.tavily.com/search";
const TIMEOUT_MS = 10000;

export type SearchResult = {
    title: string;
    url: string;
    content: string;
    score: number;
};

type SearchOptions = {
    maxResults?: number;
    includeDomains?: string[];
};

type RawResult = {
    title?: unknown;
    url?: unknown;
    content?: unknown;
    score?: unknown;
};

/*
 * DOCU: Runs a web search with Tavily at basic depth, which costs 1 credit
 * @param {string} query - Search text
 * @param {SearchOptions} options - maxResults for the result count, includeDomains to limit results to some sites
 * @returns {Promise<SearchResult[]>} - Results with title, url, content, and score, empty when the key is missing or the search fails
 */
export async function searchWeb(
    query: string,
    options: SearchOptions = {}
): Promise<SearchResult[]> {
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey) {
        console.warn("TAVILY_API_KEY is not set");
        return [];
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                query,
                search_depth: "basic",
                max_results: options.maxResults ?? 5,
                ...(options.includeDomains
                    ? { include_domains: options.includeDomains }
                    : {}),
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        if (!response.ok) {
            const detail = (await response.text().catch(() => "")).slice(0, 200);

            console.warn(`Tavily: status ${response.status} ${detail}`);
            return [];
        }

        const data = await response.json();
        const results: RawResult[] = Array.isArray(data?.results)
            ? data.results
            : [];

        return results
            .filter(
                (result) =>
                    typeof result.url === "string" &&
                    typeof result.title === "string"
            )
            .map((result) => ({
                title: result.title as string,
                url: result.url as string,
                content:
                    typeof result.content === "string" ? result.content : "",
                score: typeof result.score === "number" ? result.score : 0,
            }));
    } catch {
        console.warn("Tavily: request failed or timed out");
        return [];
    }
}