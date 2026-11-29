import type { AuditResponse } from "@/types/audit";

const STORAGE_KEY = "veripsai:last-audit";
const STORAGE_VERSION = 2;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type SavedAudit = {
    result: AuditResponse;
    tabIndex: number;
    inputLabel: string;
};

type StoredValue = SavedAudit & {
    version: number;
    savedAt: number;
};

/*
 * DOCU: Checks that a saved value is current and has every field the result page reads
 * @param {unknown} value - Parsed value from the browser storage
 * @returns {boolean} - True when the value is the right version, under 24 hours old, and complete
 */
function isUsable(value: unknown): value is StoredValue {
    const item = value as Partial<StoredValue> | null;
    const result = item?.result;

    return (
        item?.version === STORAGE_VERSION &&
        typeof item.savedAt === "number" &&
        Date.now() - item.savedAt < MAX_AGE_MS &&
        typeof item.tabIndex === "number" &&
        typeof item.inputLabel === "string" &&
        Array.isArray(result?.sources) &&
        Array.isArray(result?.verdict?.findings) &&
        typeof result?.verdict?.label === "string" &&
        typeof result?.verdict?.company === "string" &&
        typeof result?.verdict?.listing === "string" &&
        typeof result?.details?.company === "string" &&
        typeof result?.details?.facts === "object" &&
        typeof result?.domainCheck === "object" &&
        typeof result?.careers === "object" &&
        typeof result?.siteCheck === "object"
    );
}

/*
 * DOCU: Saves the last finished audit in this browser
 * @param {SavedAudit} audit - Result, tab used, and the line describing the input
 */
export function saveAudit(audit: SavedAudit): void {
    try {
        const value: StoredValue = {
            ...audit,
            version: STORAGE_VERSION,
            savedAt: Date.now(),
        };

        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
        return;
    }
}

/*
 * DOCU: Reads the saved audit. An old, broken, or outdated save is removed.
 * @returns {SavedAudit | null} - The saved audit, null when there is none or it cannot be used
 */
export function loadSavedAudit(): SavedAudit | null {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return null;
        }

        const value: unknown = JSON.parse(raw);

        if (isUsable(value)) {
            return value;
        }

        window.localStorage.removeItem(STORAGE_KEY);

        return null;
    } catch {
        return null;
    }
}

export function clearSavedAudit(): void {
    try {
        window.localStorage.removeItem(STORAGE_KEY);
    } catch {
        return;
    }
}