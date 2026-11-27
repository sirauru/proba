import { normalize } from "./redFlags";
import type { JobFacts } from "@/types/audit";

const MAX_FACT_CHARS = 80;

/*
 * DOCU: Cleans one job fact and keeps it only when it appears in the post text
 * @param {unknown} value - Fact from the model reply
 * @param {string | null} haystack - Normalized post text, null for screenshots where facts cannot be checked
 * @returns {string} - Trimmed fact, empty when it is missing or not found in the text
 */
function cleanFact(value: unknown, haystack: string | null): string {
    if (typeof value !== "string") {
        return "";
    }

    const fact = value.trim().slice(0, MAX_FACT_CHARS);
    const key = normalize(fact);

    if (fact.length < 2 || key === "") {
        return "";
    }

    if (haystack === null) {
        return fact;
    }

    return haystack.includes(key) ? fact : "";
}

/*
 * DOCU: Turns the job facts of a model reply into checked facts
 * @param {Record<string, unknown>} data - Parsed model reply
 * @param {string | null} sourceText - Job post text, null when the post is an image
 * @returns {JobFacts} - Location, setup, employment type, salary, and posting time, empty strings for missing values
 */
export function cleanJobFacts(
    data: Record<string, unknown>,
    sourceText: string | null
): JobFacts {
    const haystack = sourceText === null ? null : normalize(sourceText);

    return {
        location: cleanFact(data.location, haystack),
        setup: cleanFact(data.setup, haystack),
        employment: cleanFact(data.employment, haystack),
        salary: cleanFact(data.salary, haystack),
        posted: cleanFact(data.posted, haystack),
        verified: sourceText !== null,
    };
}