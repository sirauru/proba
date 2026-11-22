import { AuditError } from "@/lib/auditError";
import { runAudit } from "@/lib/pipeline";
import type { AuditEvent, AuditMode, AuditRequest } from "@/types/audit";

export const maxDuration = 60;

const validModes: string[] = ["url", "text", "screenshot"];

/*
 * DOCU: Builds a JSON error response for input that is rejected before the audit starts
 * @param {string} error - Message safe to show to the visitor
 * @returns {Response} - 400 response shaped as { error, code }
 */
function rejectInput(error: string): Response {
    return Response.json({ error, code: "INVALID_INPUT" }, { status: 400 });
}

/*
 * DOCU: Validates the request, then runs the audit and streams its progress as one JSON line per event
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<Response>} - 400 JSON error for bad input, otherwise a stream of stage, detail, and then result or error events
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
                send({ type: "result", data: await runAudit(mode, input, send) });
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