import { getLimitStatus, getVisitorId } from "@/lib/rateLimit";

/*
 * DOCU: Returns the audits left today for this visitor and for the whole site
 * @param {Request} request - Incoming request, the visitor is read from its headers
 * @returns {Promise<Response>} - JSON shaped as { status }, status is null when limits are off
 */
export async function GET(request: Request) {
    const status = await getLimitStatus(getVisitorId(request));

    return Response.json({ status }, { headers: { "Cache-Control": "no-store" } });
}