import { AuditError } from "./auditError";
import { EXTRACTION_PROMPT, isJsonReply, toJobDetails } from "./extractJob";
import { askModel } from "./openrouter";
import type { JobDetails } from "@/types/audit";

const MAX_DATA_URL_CHARS = 3_000_000;
const DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

const IMAGE_PROMPT = `${EXTRACTION_PROMPT}
The posting is the attached screenshot. Read the text in the image.`;

/*
 * DOCU: Reads company, role, recruiter email, and website from a job post screenshot with a free vision model
 * @param {string} dataUrl - Image as a data URL, PNG, JPEG, or WebP in base64
 * @returns {Promise<JobDetails>} - Cleaned job details, empty strings for missing values
 * @throws {AuditError} - INVALID_INPUT for a bad image, NO_JOB_FOUND when no job is readable, AI_FAILED when no model gives usable JSON
 */
export async function extractFromScreenshot(
    dataUrl: string
): Promise<JobDetails> {
    if (dataUrl.length > MAX_DATA_URL_CHARS || !DATA_URL_PATTERN.test(dataUrl)) {
        throw new AuditError(
            "INVALID_INPUT",
            "The screenshot must be a PNG, JPG, or WebP image under 2 MB.",
            400
        );
    }

    const raw = await askModel(
        [
            { role: "system", content: IMAGE_PROMPT },
            {
                role: "user",
                content: [
                    {
                        type: "text",
                        text: "Extract the job details from this screenshot.",
                    },
                    { type: "image_url", image_url: { url: dataUrl } },
                ],
            },
        ],
        isJsonReply
    );

    return toJobDetails(raw, "screenshot");
}