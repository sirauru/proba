import { AuditError } from "./auditError";
import { EXTRACTION_PROMPT, isJsonReply, toJobDetails } from "./extractJob";
import { askModel } from "./openrouter";
import type { JobDetails } from "@/types/audit";

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 1_400_000;
const MAX_TOTAL_CHARS = 4_100_000;
const VISION_BUDGET_MS = 30000;
const VISION_ATTEMPT_MS = 15000;
const DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

const IMAGE_PROMPT = `${EXTRACTION_PROMPT}
The posting is in the attached screenshots. They are parts of one post, in reading order. Read the text in all of them.`;

/*
 * DOCU: Reads the list of screenshots sent by the form and checks each one
 * @param {string} raw - JSON list of image data URLs
 * @returns {string[] | null} - The images, or null when the list is empty, too long, too large, or holds anything other than PNG, JPEG, or WebP data URLs
 */
function parseImages(raw: string): string[] | null {
    let parsed: unknown;

    try {
        parsed = JSON.parse(raw);
    } catch {
        return null;
    }

    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.length > MAX_IMAGES) {
        return null;
    }

    const images = parsed.filter(
        (item): item is string => typeof item === "string"
    );
    const total = images.reduce((sum, image) => sum + image.length, 0);
    const valid =
        images.length === parsed.length &&
        images.every(
            (image) =>
                image.length <= MAX_IMAGE_CHARS && DATA_URL_PATTERN.test(image)
        );

    return valid && total <= MAX_TOTAL_CHARS ? images : null;
}

/*
 * DOCU: Reads company, role, recruiter email, and website from up to 3 screenshots of one job post with a free vision model
 * @param {string} raw - JSON list of image data URLs, PNG, JPEG, or WebP in base64
 * @returns {Promise<JobDetails>} - Cleaned job details, empty strings for missing values
 * @throws {AuditError} - INVALID_INPUT for a bad image list, NO_JOB_FOUND when no job is readable, AI_FAILED when no model gives usable JSON
 */
export async function extractFromScreenshots(
    raw: string
): Promise<JobDetails> {
    const images = parseImages(raw);

    if (!images) {
        throw new AuditError(
            "INVALID_INPUT",
            "Upload up to 3 PNG, JPG, or WebP screenshots.",
            400
        );
    }

    const reply = await askModel(
        [
            { role: "system", content: IMAGE_PROMPT },
            {
                role: "user",
                content: [
                    {
                        type: "text",
                        text: "Extract the job details from these screenshots.",
                    },
                    ...images.map((url) => ({
                        type: "image_url" as const,
                        image_url: { url },
                    })),
                ],
            },
        ],
        isJsonReply,
        VISION_BUDGET_MS,
        VISION_ATTEMPT_MS
    );

    return toJobDetails(reply, "screenshot");
}