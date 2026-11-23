import { AuditError } from "@/lib/auditError";
import { buildCacheKey, getCachedAudit, saveCachedAudit } from "@/lib/cache";
import { runAudit } from "@/lib/pipeline";
import { checkLimits, getVisitorId } from "@/lib/rateLimit";
import type {
    AuditEvent,
    AuditMode,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

export const maxDuration = 60;

const validModes: string[] = ["url", "text", "screenshot"];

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
 * DOCU: Runs a task and streams its events as one JSON line each, ending with a result or an error event
 * @param {(send: Send) => Promise<AuditResponse>} task - Work that reports progress through send and returns the audit result
 * @returns {Response} - Newline delimited JSON stream
 */
function streamAudit(task: (send: Send) => Promise<AuditResponse>): Response {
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
                    send({
                        type: "error",
                        error: caught.message,
                        code: caught.code,
                    });
                } else {
                    console.error("Audit failed", caught);
                    send({
                        type: "error",
                        error: "Something went wrong. Try again.",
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
 * DOCU: Validates the request, answers from the cache when possible, applies the rate limits, and otherwise runs the audit
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<Response>} - 400 for bad input, 429 when a limit is reached, otherwise a stream of stage, detail, and then result or error events
 */
export async function POST(request: Request) {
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

    const cacheKey = buildCacheKey(mode, input);
    const cached = await getCachedAudit(cacheKey);

    if (cached) {
        return streamAudit(async () => cached);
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

    return streamAudit(async (send) => {
        const response = await runAudit(mode, input, send);

        await saveCachedAudit(cacheKey, response);

        return response;
    });
}