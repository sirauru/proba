const NAME_WORDS =
    /\b(staffing|manpower|workforce|recruitment|resourcing|placement)\b/i;
const POST_PHRASES =
    /\b(staffing|manpower|recruitment (agency|firm|company)|employment (services|agency)|executive search|headhunt\w*|placement (agency|services)|on behalf of (our|a) client)\b/i;

/*
 * DOCU: Checks if the employer looks like a staffing or recruitment agency
 * @param {string} company - Company name from the post
 * @param {string | null} sourceText - Job post text, null when the post is an image
 * @returns {boolean} - True when the name or the post holds agency words
 */
export function looksLikeAgency(
    company: string,
    sourceText: string | null
): boolean {
    if (NAME_WORDS.test(company)) {
        return true;
    }

    return sourceText !== null && POST_PHRASES.test(sourceText);
}