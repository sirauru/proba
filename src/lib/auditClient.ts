import type {
    AuditErrorCode,
    AuditEvent,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

const GENERIC_ERROR = "Audit failed. Try again.";
const TIMEOUT_ERROR = "The audit took too long. Try again.";
const NETWORK_ERROR = "Could not reach VeripsAI. Check the connection.";
const TIMEOUT_MS = 65000;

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
 * DOCU: Sends one audit request and reads its stream. The read stops when the signal aborts.
 * @param {AuditRequest} payload - Input mode and the input value
 * @param {(event: AuditEvent) => void} onEvent - Receives stage and detail events as they arrive
 * @param {AbortSignal} signal - Aborts the request and the stream read
 * @returns {Promise<AuditResponse>} - Final audit result
 * @throws {AuditRequestError} - When the input is rejected, the audit fails, or the stream ends without a result
 */
async function readAuditStream(
    payload: AuditRequest,
    onEvent: (event: AuditEvent) => void,
    signal: AbortSignal
): Promise<AuditResponse> {
    const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal,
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

/*
 * DOCU: Sends an audit request with a 65 second limit and reports progress events while the audit runs.
 * The limit sits above the server limit of 60 seconds, so the server answers first.
 * @param {AuditRequest} payload - Input mode and the input value
 * @param {(event: AuditEvent) => void} onEvent - Receives stage and detail events as they arrive
 * @param {AbortSignal} cancelSignal - Optional signal from a Cancel button, aborting it ends the audit with code CANCELLED
 * @returns {Promise<AuditResponse>} - Final audit result
 * @throws {AuditRequestError} - When the input is rejected, the audit fails, the limit passes, the connection fails, the visitor cancels, or the stream ends without a result
 */
export async function requestAudit(
    payload: AuditRequest,
    onEvent: (event: AuditEvent) => void,
    cancelSignal?: AbortSignal
): Promise<AuditResponse> {
    const controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, TIMEOUT_MS);

    function handleCancel() {
        controller.abort();
    }

    if (cancelSignal?.aborted) {
        controller.abort();
    }

    cancelSignal?.addEventListener("abort", handleCancel, { once: true });

    try {
        return await readAuditStream(payload, onEvent, controller.signal);
    } catch (caught) {
        if (caught instanceof AuditRequestError) {
            throw caught;
        }

        if (controller.signal.aborted) {
            throw timedOut
                ? new AuditRequestError(TIMEOUT_ERROR)
                : new AuditRequestError("Audit cancelled.", "CANCELLED");
        }

        if (caught instanceof TypeError) {
            throw new AuditRequestError(NETWORK_ERROR);
        }

        throw new AuditRequestError(GENERIC_ERROR);
    } finally {
        clearTimeout(timer);
        cancelSignal?.removeEventListener("abort", handleCancel);
    }
}