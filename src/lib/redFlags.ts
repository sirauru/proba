import type { RedFlag, RedFlagType } from "@/types/audit";

const MIN_QUOTE_CHARS = 8;
const MAX_QUOTE_CHARS = 160;
const NEGATION = /\b(no|not|never|without|zero|free|waived|don'?t|doesn'?t)\b/i;
const SENTENCE_END = /[!?\n]+|\.(?=\s|$)/;
const MONEY_WORD = /\b(fee|fees|deposit|payment|bond|charge|charges)\b/i;
const PAY_ACTION = /\b(send|pay|deposit|remit|transfer|shoulder|settle)\b|gcash|paymaya|\bmaya\b/i;

const FLAG_TYPES: RedFlagType[] = [
    "upfront_payment",
    "personal_info",
    "chat_app_only",
    "guaranteed_hire",
];

const QUOTE_RULES: Record<RedFlagType, { must: RegExp[]; allowDenial: boolean }> = {
    upfront_payment: {
        must: [/\b(fee|fees|deposit|payment|pay|bond|charge|charges)\b/i],
        allowDenial: false,
    },
    personal_info: {
        must: [
            /\b(send|submit|email|upload|provide|share|message)\b/i,
            /\b(id|ids|selfie|passport|bank|account|otp|password|card|sss|tin|philhealth|nbi)\b/i,
        ],
        allowDenial: false,
    },
    chat_app_only: {
        must: [/\b(telegram|whatsapp|viber|wechat|messenger)\b/i],
        allowDenial: false,
    },
    guaranteed_hire: {
        must: [
            /(guaranteed (job|hire|hiring|employment|placement)|no interview|without (an )?interview|immediate(ly)? hired|hired (on the spot|immediately|today|right away)|instant(ly)? hired?)/i,
        ],
        allowDenial: true,
    },
};

/*
 * DOCU: Lowercases text and reduces it to letters, digits, and single spaces, so quotes can be compared with the post
 * @param {string} value - Any text
 * @returns {string} - Normalized text
 */
export function normalize(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/*
 * DOCU: Checks if a value is one of the known sign types
 * @param {unknown} value - Type from the model reply, not checked yet
 * @returns {boolean} - True for a known type
 */
function isFlagType(value: unknown): value is RedFlagType {
    return FLAG_TYPES.includes(value as RedFlagType);
}

/*
 * DOCU: Checks that a quote has the words its sign type needs and is not a denial, such as "we never charge fees"
 * @param {string} quote - Quote from the model reply
 * @returns {boolean} - True when the quote has the needed words and no denial, where denials are not allowed
 */
function fitsType(type: RedFlagType, quote: string): boolean {
    const rule = QUOTE_RULES[type];

    if (!rule.allowDenial && NEGATION.test(quote)) {
        return false;
    }

    return rule.must.every((pattern) => pattern.test(quote));
}

/*
 * DOCU: Turns the scam signs of a model reply into checked signs, one per type.
 * When the post text is known, a sign is kept only if its quote appears in the text.
 * @param {unknown} value - The redFlags list from the model reply
 * @param {string | null} sourceText - Job post text, null when the post is an image and quotes cannot be checked
 * @returns {RedFlag[]} - Signs that passed every check, verified when the quote was found in the post text
 */
export function cleanRedFlags(
    value: unknown,
    sourceText: string | null
): RedFlag[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const normalizedSource = sourceText === null ? null : normalize(sourceText);
    const flags: RedFlag[] = [];

    for (const item of value) {
        const type = (item as { type?: unknown } | null)?.type;
        const rawQuote = (item as { quote?: unknown } | null)?.quote;

        if (!isFlagType(type) || typeof rawQuote !== "string") {
            continue;
        }

        const quote = rawQuote.trim().slice(0, MAX_QUOTE_CHARS);

        if (quote.length < MIN_QUOTE_CHARS || !fitsType(type, quote)) {
            continue;
        }

        if (
            normalizedSource !== null &&
            !normalizedSource.includes(normalize(quote))
        ) {
            continue;
        }

        if (flags.some((flag) => flag.type === type)) {
            continue;
        }

        flags.push({ type, quote, verified: normalizedSource !== null });
    }

    return flags;
}

/*
 * DOCU: Looks for a sentence that asks the applicant to pay. It needs a money word such as fee or deposit,
 * a pay or send action or an e-wallet name, and no denial word.
 * @param {string} text - Job post text
 * @returns {RedFlag | null} - A verified payment sign with the sentence as its quote, or null when no sentence matches
 */
export function findPaymentRequest(text: string): RedFlag | null {
    for (const sentence of text.split(SENTENCE_END)) {
        const quote = sentence.trim();

        if (
            quote.length >= MIN_QUOTE_CHARS &&
            MONEY_WORD.test(quote) &&
            PAY_ACTION.test(quote) &&
            !NEGATION.test(quote)
        ) {
            return {
                type: "upfront_payment",
                quote: quote.slice(0, MAX_QUOTE_CHARS),
                verified: true,
            };
        }
    }

    return null;
}