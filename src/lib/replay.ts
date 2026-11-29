import type { AuditResponse } from "@/types/audit";

export const REPLAY_STEP_MS = [1100, 1100, 1300, 1000];

/*
 * DOCU: Writes the progress lines for a replayed audit from a saved result
 * @param {AuditResponse} result - Saved audit result
 * @returns {string[]} - Result text for the extraction, domain, and search steps
 */
export function describeReplay(result: AuditResponse): string[] {
    const { details, domainCheck, sources, careers } = result;
    const extraction = [
        details.company || "company not found",
        `Role: ${details.role || "not found"}`,
    ];

    if (details.website) {
        extraction.push(`Website: ${details.website}`);
    }

    const domain = domainCheck.domain
        ? `${domainCheck.domain} • ${domainCheck.registered || "registration date not available"}`
        : "no website or business email to check";
    let search =
        sources.length === 0
            ? "no sources found"
            : `${sources.length} ${sources.length === 1 ? "source" : "sources"} found`;

    if (careers.status === "found") {
        search += " • listing found on the company site";
    } else if (careers.status === "not_found") {
        search += " • listing not found on the company site";
    }

    return [extraction.join(" • "), domain, search];
}