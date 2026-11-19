import type { AuditRequest, AuditResponse } from "@/types/audit";

/*
 * DOCU: Sends an audit request to the API route
 * @param {AuditRequest} payload - Input mode and the input value
 * @returns {Promise<AuditResponse>} - Audit result with its sources
 * @throws {Error} - When the response is not ok, the message comes from the API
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
        throw new Error(data?.error ?? "Audit failed. Try again.");
    }

    return data;
}