import type { LimitStatus } from "@/types/audit";

/*
 * DOCU: Loads the audits left today
 * @returns {Promise<LimitStatus | null>} - Counts, null when limits are off or the request fails
 */
export async function fetchLimits(): Promise<LimitStatus | null> {
    try {
        const response = await fetch("/api/limits", { cache: "no-store" });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();

        return data?.status ?? null;
    } catch {
        return null;
    }
}