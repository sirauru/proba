import { createHash } from "node:crypto";
import { parseHttpUrl } from "./blockedPlatforms";
import { cleanJobUrl } from "./jina";
import { getRedis } from "./redis";
import type { AuditMode, AuditResponse } from "@/types/audit";

const KEY_PREFIX = "audit:v23";
const FULL_TTL_SECONDS = 24 * 60 * 60;
const SHORT_TTL_SECONDS = 60 * 60;

/*
 * DOCU: Builds the cache key for an audit input. Text ignores case and spacing, links ignore tracking parameters.
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Link, pasted text, or screenshot data URL
 * @param {string[]} links - Checked links captured from pasted page data, only used in text mode
 * @returns {string} - Key made of the mode and a SHA-256 hash of the cleaned input and links
 */
export function buildCacheKey(
    mode: AuditMode,
    input: string,
    links: string[] = []
): string {
    let normalized = input.trim();

    if (mode === "url") {
        const url = parseHttpUrl(normalized);

        normalized = url ? cleanJobUrl(url) : normalized;
    } else if (mode === "text") {
        normalized = normalized.toLowerCase().replace(/\s+/g, " ");

        if (links.length > 0) {
            normalized += `\n${[...links].sort().join("\n")}`;
        }
    }

    const hash = createHash("sha256").update(normalized).digest("hex");

    return `${KEY_PREFIX}:${mode}:${hash}`;
}

/*
 * DOCU: Reads a saved audit result
 * @param {string} key - Cache key from buildCacheKey
 * @returns {Promise<AuditResponse | null>} - The saved result, or null when there is none or Redis is not available
 */
export async function getCachedAudit(
    key: string
): Promise<AuditResponse | null> {
    const redis = getRedis();

    if (!redis) {
        return null;
    }

    try {
        return (await redis.get<AuditResponse>(key)) ?? null;
    } catch {
        console.warn("Cache read failed");
        return null;
    }
}

/*
 * DOCU: Saves an audit result. Results whose web sources could not be analyzed are not saved.
 * Results with no web sources are kept for 1 hour, others for 24 hours.
 * @param {string} key - Cache key from buildCacheKey
 * @param {AuditResponse} response - Audit result to save
 */
export async function saveCachedAudit(
    key: string,
    response: AuditResponse
): Promise<void> {
    const redis = getRedis();

    if (!redis || !response.verdict.analyzed) {
        return;
    }

    const ttl =
        response.sources.length > 0 ? FULL_TTL_SECONDS : SHORT_TTL_SECONDS;

    try {
        await redis.set(key, response, { ex: ttl });
    } catch {
        console.warn("Cache write failed");
    }
}