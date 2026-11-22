import { NextResponse } from "next/server";
import { AuditError } from "@/lib/auditError";
import { checkDomains } from "@/lib/domainCheck";
import { findEvidence } from "@/lib/evidence";
import { buildVerdict } from "@/lib/verdict";
import { extractJobDetails } from "@/lib/extractJob";
import { readJobUrl } from "@/lib/jina";
import { extractFromScreenshot } from "@/lib/vision";
import { getMockAudit } from "@/data/mockAudit";
import type {
    Audit,
    AuditMode,
    AuditRequest,
    AuditResponse,
    JobDetails,
} from "@/types/audit";

export const maxDuration = 60;

const MAX_TEXT_CHARS = 15000;
const ROUTE_BUDGET_MS = 55000;
const LABEL_BUDGET_MS = 20000;
const validModes: string[] = ["url", "text", "screenshot"];

/*
 * DOCU: Gets the job details for the chosen input mode
 * @param {AuditMode} mode - url, text, or screenshot
 * @param {string} input - Link, pasted text, or screenshot data URL
 * @returns {Promise<JobDetails>} - Company, role, recruiter email, and website
 * @throws {AuditError} - When a link or screenshot cannot be read, or no job is found
 */
async function getJobDetails(
    mode: AuditMode,
    input: string
): Promise<JobDetails> {
    if (mode === "url") {
        return extractJobDetails(await readJobUrl(input));
    }

    if (mode === "text") {
        return extractJobDetails(input.slice(0, MAX_TEXT_CHARS));
    }

    return extractFromScreenshot(input);
}

/*
 * DOCU: Extracts the job details, runs the domain checks, and returns the audit with its sources
 * @param {Request} request - JSON body shaped as { mode, input }
 * @returns {Promise<NextResponse>} - 200 with { audit, sources, details, domainCheck }, or an error with { error, code }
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

    const startedAt = Date.now();

    try {
        const details = await getJobDetails(body.mode, input);
        const [domainCheck, sources] = await Promise.all([
            checkDomains(details),
            findEvidence(details),
        ]);
        const labelBudget = Math.min(
            LABEL_BUDGET_MS,
            ROUTE_BUDGET_MS - (Date.now() - startedAt)
        );
        const verdict = await buildVerdict(
            details,
            domainCheck,
            sources,
            labelBudget
        );
        const audit: Audit = {
            ...getMockAudit(`${details.company} ${details.role}`),
            company: details.company,
            role: details.role,
            email: details.email,
            actualDomain: domainCheck.domain,
        };
        const response: AuditResponse = {
            audit,
            sources,
            details,
            domainCheck,
            verdict,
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