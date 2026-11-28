import { randomUUID } from "node:crypto";
import { AuditError } from "@/lib/auditError";
import { buildCacheKey, getCachedAudit, saveCachedAudit } from "@/lib/cache";
import { runAudit } from "@/lib/pipeline";
import { cleanLinkList } from "@/lib/postLinks";
import { checkLimits, getVisitorId } from "@/lib/rateLimit";
import type {
    AuditEvent,
    AuditMode,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

export const maxDuration = 60;

const validModes: string[] = ["url", "text", "screenshot"];
const MAX_URL_CHARS = 2000;
const MIN_TEXT_CHARS = 20;
const MAX_TEXT_CHARS = 15000;
const MAX_SCREENSHOTS = 3;

type Send = (event: AuditEvent) => void;

/*
 * DOCU: Builds a JSON error response for input that is rejected before the audit starts
 * @param {string} error - Message safe to show to the visitor
 * @returns {Response} - 400 response shaped as { error, code }
 */
function rejectInput(error: string): Response {
    return Response.json({ error, code: "INVALID_INPUT" }, { status: 400 });
}

/*
 * DOCU: Checks the size of the input for its mode. Screenshots are counted, their content is checked later.
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Trimmed link, pasted text, or JSON list of screenshot data URLs
 * @returns {string} - Message safe to show to the visitor, empty when the size is fine
 */
function checkInputSize(mode: AuditMode, input: string): string {
    if (mode === "url") {
        return input.length > MAX_URL_CHARS
            ? `The link is too long. Use a link under ${MAX_URL_CHARS} characters.`
            : "";
    }

    if (mode === "text") {
        if (input.length < MIN_TEXT_CHARS) {
            return `Paste at least ${MIN_TEXT_CHARS} characters of the job post.`;
        }

        return input.length > MAX_TEXT_CHARS
            ? `The text is too long. Paste up to ${MAX_TEXT_CHARS} characters.`
            : "";
    }

    let list: unknown;

    try {
        list = JSON.parse(input);
    } catch {
        return `Upload 1 to ${MAX_SCREENSHOTS} screenshots.`;
    }

    const isValid =
        Array.isArray(list) &&
        list.length >= 1 &&
        list.length <= MAX_SCREENSHOTS;

    return isValid ? "" : `Upload 1 to ${MAX_SCREENSHOTS} screenshots.`;
}

/*
 * DOCU: Runs a task and streams its events as one JSON line each, ending with a result or an error event.
 * Failures are logged with the request id. The input is never logged.
 * @param {string} requestId - Short id that ties the log lines of one request together
 * @param {(send: Send) => Promise<AuditResponse>} task - Work that reports progress through send and returns the audit result
 * @returns {Response} - Newline delimited JSON stream
 */
function streamAudit(
    requestId: string,
    task: (send: Send) => Promise<AuditResponse>
): Response {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        async start(controller) {
            function send(event: AuditEvent) {
                try {
                    controller.enqueue(
                        encoder.encode(`${JSON.stringify(event)}\n`)
                    );
                } catch {
                    return;
                }
            }

            try {
                send({ type: "result", data: await task(send) });
            } catch (caught) {
                if (caught instanceof AuditError) {
                    console.warn(`[${requestId}] Audit error ${caught.code}`);
                    send({
                        type: "error",
                        error: caught.message,
                        code: caught.code,
                    });
                } else {
                    const reason =
                        caught instanceof Error ? caught.name : "unknown";

                    console.error(`[${requestId}] Audit failed: ${reason}`);
                    send({
                        type: "error",
                        error: `Something went wrong. Try again. (ref ${requestId})`,
                    });
                }
            } finally {
                try {
                    controller.close();
                } catch {
                    return;
                }
            }
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
        },
    });
}

/*
 * DOCU: Validates the request and the input size, answers from the cache when possible, applies the rate limits, and otherwise runs the audit
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<Response>} - 400 for bad input, 429 when a limit is reached, otherwise a stream of stage, detail, and then result or error events
 */
export async function POST(request: Request) {
    const requestId = randomUUID().slice(0, 8);
    let body: Partial<AuditRequest>;

    try {
        body = await request.json();
    } catch {
        return rejectInput("Request body must be valid JSON");
    }

    if (!body.mode || !validModes.includes(body.mode)) {
        return rejectInput("Invalid mode");
    }

    const mode: AuditMode = body.mode;
    const input = typeof body.input === "string" ? body.input.trim() : "";

    if (!input) {
        return rejectInput("Input is required");
    }

    const sizeError = checkInputSize(mode, input);

    if (sizeError) {
        return rejectInput(sizeError);
    }

    const links = mode === "text" ? cleanLinkList(body.links) : [];
    const cacheKey = buildCacheKey(mode, input, links);
    const cached = await getCachedAudit(cacheKey);

    if (cached) {
        console.log(`[${requestId}] cache hit`);
        return streamAudit(requestId, async () => cached);
    }

    const limit = await checkLimits(getVisitorId(request));

    if (!limit.allowed) {
        return Response.json(
            { error: limit.message, code: "RATE_LIMITED" },
            {
                status: 429,
                headers: { "Retry-After": String(limit.retryAfterSeconds) },
            }
        );
    }

    return streamAudit(requestId, async (send) => {
        const response = await runAudit(mode, input, send, links);

        await saveCachedAudit(cacheKey, response);

        return response;
    });
}