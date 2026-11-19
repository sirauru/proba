import { NextResponse } from "next/server";
import { getMockAudit, mockSources } from "@/data/mockAudit";
import type { AuditRequest, AuditResponse } from "@/types/audit";

const validModes: string[] = ["url", "text", "screenshot"];

/*
 * DOCU: Runs an audit. Returns mock data until the real pipeline is built.
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<NextResponse>} - 200 with { audit, sources }, 400 with { error }
 */
export async function POST(request: Request) {
    let body: Partial<AuditRequest>;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body must be valid JSON" },
            { status: 400 }
        );
    }

    if (!body.mode || !validModes.includes(body.mode)) {
        return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
    }

    const input = typeof body.input === "string" ? body.input.trim() : "";

    if (!input) {
        return NextResponse.json({ error: "Input is required" }, { status: 400 });
    }

    const response: AuditResponse = {
        audit: getMockAudit(input),
        sources: mockSources,
    };

    return NextResponse.json(response);
}