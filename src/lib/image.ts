import type { Screenshot } from "@/types/audit";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_DATA_URL_CHARS = 1_300_000;
const ATTEMPTS = [
    { maxSide: 1600, quality: 0.85 },
    { maxSide: 1400, quality: 0.75 },
    { maxSide: 1200, quality: 0.65 },
];

export const IMAGE_ACCEPT = ACCEPTED_TYPES.join(",");
export const MAX_SCREENSHOTS = 3;

/*
 * DOCU: Packs prepared screenshots into the single text value sent to the audit route
 * @param {Screenshot[]} screenshots - Prepared screenshots, in reading order
 * @returns {string} - JSON list of the image data URLs
 */
export function packScreenshots(screenshots: Screenshot[]): string {
    return JSON.stringify(screenshots.map((shot) => shot.dataUrl));
}

/*
 * DOCU: Draws an image on a white canvas at a limited size and exports it as a JPEG data URL
 * @param {ImageBitmap} bitmap - Decoded image
 * @param {number} maxSide - Longest side allowed in pixels
 * @param {number} quality - JPEG quality from 0 to 1
 * @returns {string} - JPEG data URL
 * @throws {Error} - When the canvas cannot be created
 */
function renderJpeg(
    bitmap: ImageBitmap,
    maxSide: number,
    quality: number
): string {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("The image could not be processed.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL("image/jpeg", quality);
}

/*
 * DOCU: Checks an image file and shrinks it until the encoded size fits the upload limit
 * @param {File} file - PNG, JPEG, or WebP file chosen by the visitor
 * @returns {Promise<Screenshot>} - JPEG data URL with the original file name and the encoded size in KB
 * @throws {Error} - When the type is not accepted, the file is over 10 MB, cannot be read, or stays too large after shrinking
 */
export async function prepareScreenshot(file: File): Promise<Screenshot> {
    if (!ACCEPTED_TYPES.includes(file.type)) {
        throw new Error("Use a PNG, JPG, or WebP image.");
    }

    if (file.size > MAX_FILE_BYTES) {
        throw new Error("The image is larger than 10 MB.");
    }

    let bitmap: ImageBitmap;

    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error("The image could not be read.");
    }

    try {
        for (const attempt of ATTEMPTS) {
            const dataUrl = renderJpeg(bitmap, attempt.maxSide, attempt.quality);

            if (dataUrl.length <= MAX_DATA_URL_CHARS) {
                return {
                    dataUrl,
                    name: file.name,
                    sizeKb: Math.round((dataUrl.length * 0.75) / 1024),
                };
            }
        }
    } finally {
        bitmap.close();
    }

    throw new Error(
        "The image is too large even after shrinking. Crop it and try again."
    );
}