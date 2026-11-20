import type {
    AuditErrorCode,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

export class AuditRequestError extends Error {
    code?: AuditErrorCode;

    /*
     * DOCU: Error thrown when the API answers with a failure
     * @param {string} message - Text safe to show to the visitor
     * @param {AuditErrorCode} code - Short code the UI reacts to, such as BLOCKED
     */
    constructor(message: string, code?: AuditErrorCode) {
        super(message);
        this.code = code;
    }
}

/*
 * DOCU: Sends an audit request to the API route
 * @param {AuditRequest} payload - Input mode and the input value
 * @returns {Promise<AuditResponse>} - Audit result with its sources
 * @throws {AuditRequestError} - When the response is not ok, message and code come from the API
 */
export async function requestAudit(
    payload: AuditRequest
): Promise<AuditResponse> {
    const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
        throw new AuditRequestError(
            data?.error ?? "Audit failed. Try again.",
            data?.code
        );
    }

    return data;
}