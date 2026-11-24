import { Ratelimit } from "@upstash/ratelimit";
import { getRedis } from "./redis";

const VISITOR_LIMIT = 5;
const VISITOR_WINDOW = "10 m";
const DAILY_LIMIT = 15;
const DAILY_WINDOW = "1 d";

export type LimitResult = {
    allowed: boolean;
    message: string;
    retryAfterSeconds: number;
};

const ALLOWED: LimitResult = { allowed: true, message: "", retryAfterSeconds: 0 };

let limiters: { visitor: Ratelimit; daily: Ratelimit } | null = null;

/*
 * DOCU: Tells if rate limits apply. They are always on in production and opt in during development.
 * @returns {boolean} - True when limits should be checked
 */
function limitsEnabled(): boolean {
    return (
        process.env.NODE_ENV === "production" ||
        process.env.RATE_LIMIT_IN_DEV === "true"
    );
}

/*
 * DOCU: Creates the visitor and daily limiters on first use
 * @returns {{ visitor: Ratelimit; daily: Ratelimit } | null} - The limiters, or null when Redis is not configured
 */
function getLimiters(): { visitor: Ratelimit; daily: Ratelimit } | null {
    const redis = getRedis();

    if (!redis) {
        return null;
    }

    if (!limiters) {
        limiters = {
            visitor: new Ratelimit({
                redis,
                limiter: Ratelimit.slidingWindow(VISITOR_LIMIT, VISITOR_WINDOW),
                prefix: "limit:visitor",
            }),
            daily: new Ratelimit({
                redis,
                limiter: Ratelimit.fixedWindow(DAILY_LIMIT, DAILY_WINDOW),
                prefix: "limit:daily",
            }),
        };
    }

    return limiters;
}

/*
 * DOCU: Gets an identifier for the visitor from the request headers
 * @param {Request} request - Incoming request
 * @returns {string} - First address in x-forwarded-for, then x-real-ip, then "unknown"
 */
export function getVisitorId(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0].trim();

    return forwarded || request.headers.get("x-real-ip") || "unknown";
}

/*
 * DOCU: Builds a refusal from the time the limit resets
 * @param {string} message - Text safe to show to the visitor, with {minutes} where the wait goes
 * @param {number} resetAt - Time the limit resets, in milliseconds since 1970
 * @returns {LimitResult} - Refusal with the message and the wait in seconds
 */
function deny(message: string, resetAt: number): LimitResult {
    const seconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    const minutes = Math.max(1, Math.ceil(seconds / 60));

    return {
        allowed: false,
        message: message.replace("{minutes}", String(minutes)),
        retryAfterSeconds: seconds,
    };
}

/*
 * DOCU: Checks the per visitor limit and then the daily limit for the whole site.
 * A failing Redis call lets the audit through.
 * @param {string} visitorId - Identifier from getVisitorId
 * @returns {Promise<LimitResult>} - Allowed, or a refusal with a message and the wait in seconds
 */
export async function checkLimits(visitorId: string): Promise<LimitResult> {
    if (!limitsEnabled()) {
        return ALLOWED;
    }

    const active = getLimiters();

    if (!active) {
        return ALLOWED;
    }

    try {
        const visitor = await active.visitor.limit(visitorId);

        if (!visitor.success) {
            return deny(
                "Too many audits from this connection. Try again in {minutes} minutes.",
                visitor.reset
            );
        }

        const daily = await active.daily.limit("all");

        if (!daily.success) {
            return deny(
                "VeripsAI reached its daily audit limit. Try again tomorrow.",
                daily.reset
            );
        }

        return ALLOWED;
    } catch {
        console.warn("Rate limit check failed");
        return ALLOWED;
    }
}