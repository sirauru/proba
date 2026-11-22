import type {
    AuditErrorCode,
    AuditEvent,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

const GENERIC_ERROR = "Audit failed. Try again.";

export class AuditRequestError extends Error {
    code?: AuditErrorCode;

    /*
     * DOCU: Error thrown when the audit fails
     * @param {string} message - Text safe to show to the visitor
     * @param {AuditErrorCode} code - Short code the UI reacts to, such as BLOCKED
     */
    constructor(message: string, code?: AuditErrorCode) {
        super(message);
        this.code = code;
    }
}

/*
 * DOCU: Reads one line of the audit stream as an event
 * @param {string} line - One JSON line
 * @returns {AuditEvent | null} - The event, or null when the line is not valid JSON
 */
function parseEvent(line: string): AuditEvent | null {
    try {
        return JSON.parse(line) as AuditEvent;
    } catch {
        return null;
    }
}

/*
 * DOCU: Sends an audit request and reports progress events while the audit runs
 * @param {AuditRequest} payload - Input mode and the input value
 * @param {(event: AuditEvent) => void} onEvent - Receives stage and detail events as they arrive
 * @returns {Promise<AuditResponse>} - Final audit result
 * @throws {AuditRequestError} - When the input is rejected, the audit fails, or the stream ends without a result
 */
export async function requestAudit(
    payload: AuditRequest,
    onEvent: (event: AuditEvent) => void
): Promise<AuditResponse> {
    const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    if (!response.ok || !response.body) {
        const data = await response.json().catch(() => null);

        throw new AuditRequestError(data?.error ?? GENERIC_ERROR, data?.code);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let result: AuditResponse | null = null;

    for (;;) {
        const { done, value } = await reader.read();

        if (done) {
            break;
        }

        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");

        buffer = lines.pop() ?? "";

        for (const line of lines) {
            const event = parseEvent(line);

            if (!event) {
                continue;
            }

            if (event.type === "error") {
                throw new AuditRequestError(event.error, event.code);
            }

            if (event.type === "result") {
                result = event.data;
            } else {
                onEvent(event);
            }
        }
    }

    if (!result) {
        throw new AuditRequestError(GENERIC_ERROR);
    }

    return result;
}