import { NextResponse } from "next/server";
import { AuditError } from "@/lib/auditError";
import { checkDomains } from "@/lib/domainCheck";
import { extractJobDetails } from "@/lib/extractJob";
import { readJobUrl } from "@/lib/jina";
import { getMockAudit, mockSources } from "@/data/mockAudit";
import type {
    Audit,
    AuditMode,
    AuditRequest,
    AuditResponse,
} from "@/types/audit";

export const maxDuration = 60;

const MAX_TEXT_CHARS = 15000;
const validModes: string[] = ["url", "text", "screenshot"];

/*
 * DOCU: Gets the job text for the chosen input mode
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Link or pasted text
 * @returns {Promise<string>} - Plain job text
 * @throws {AuditError} - When a link cannot be read, or the mode is screenshot
 */
async function getJobText(mode: AuditMode, input: string): Promise<string> {
    if (mode === "url") {
        return readJobUrl(input);
    }

    if (mode === "text") {
        return input.slice(0, MAX_TEXT_CHARS);
    }

    throw new AuditError(
        "INVALID_INPUT",
        "Screenshot audits are not available yet.",
        501
    );
}

/*
 * DOCU: Reads the job text, extracts the job details, and returns the audit with its sources
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<NextResponse>} - 200 with { audit, sources, details }, or an error with { error, code }
 */
export async function POST(request: Request) {
    let body: Partial<AuditRequest>;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body must be valid JSON", code: "INVALID_INPUT" },
            { status: 400 }
        );
    }

    if (!body.mode || !validModes.includes(body.mode)) {
        return NextResponse.json(
            { error: "Invalid mode", code: "INVALID_INPUT" },
            { status: 400 }
        );
    }

    const input = typeof body.input === "string" ? body.input.trim() : "";

    if (!input) {
        return NextResponse.json(
            { error: "Input is required", code: "INVALID_INPUT" },
            { status: 400 }
        );
    }

    try {
        const jobText = await getJobText(body.mode, input);
        const details = await extractJobDetails(jobText);
        const domainCheck = await checkDomains(details);
        const audit: Audit = {
            ...getMockAudit(jobText),
            company: details.company,
            role: details.role,
            email: details.email,
            actualDomain: domainCheck.domain,
        };
        const response: AuditResponse = {
            audit,
            sources: mockSources,
            details,
            domainCheck,
        };

        return NextResponse.json(response);
    } catch (caught) {
        if (caught instanceof AuditError) {
            return NextResponse.json(
                { error: caught.message, code: caught.code },
                { status: caught.status }
            );
        }

        return NextResponse.json(
            { error: "Something went wrong. Try again." },
            { status: 500 }
        );
    }
}