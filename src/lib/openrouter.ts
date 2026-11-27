import { AuditError } from "./auditError";

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS_URL = "https://openrouter.ai/api/v1/models";
const PREFERRED_TEXT_MODELS = [
    "google/gemma-4-26b-a4b-it:free",
    "nvidia/nemotron-3.5-lightning:free",
    "google/gemma-4-31b-it:free",
    "nvidia/nemotron-3-ultra-550b-a55b:free",
];
const PREFERRED_VISION_MODELS = [
    "nvidia/nemotron-3.5-super-vl:free",
    "google/gemma-4-31b-it:free",
];
const ROUTER_MODEL = "openrouter/free";
const NOT_FOR_CHAT =
    /safety|guard|embed|moderation|classif|1\.7b|reasoning|ernie/i;
const MAX_NAMED_MODELS = 5;
const MODELS_CACHE_MS = 30 * 60 * 1000;
const MODEL_TIMEOUT_MS = 20000;
const TOTAL_BUDGET_MS = 25000;
const MIN_ATTEMPT_MS = 3000;

export type ContentPart =
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
    role: "system" | "user";
    content: string | ContentPart[];
};

type ModelEntry = {
    id?: string;
    architecture?: {
        input_modalities?: string[];
        output_modalities?: string[];
    };
};

type FreeModel = {
    id: string;
    acceptsImages: boolean;
};

const COOLDOWN_RATE_LIMITED_MS = 2 * 60 * 1000;
const COOLDOWN_EMPTY_MS = 10 * 60 * 1000;
const COOLDOWN_MISSING_MS = 30 * 60 * 1000;

let modelCache: { models: FreeModel[]; loadedAt: number } | null = null;
const cooldowns = new Map<string, number>();

/*
 * DOCU: Keeps a model out of the list for a while after it failed
 * @param {string} model - OpenRouter model ID
 * @param {number} durationMs - Time to skip the model in milliseconds
 */
function coolDown(model: string, durationMs: number): void {
    cooldowns.set(model, Date.now() + durationMs);
}

/*
 * DOCU: Checks if a model is resting after a recent failure
 * @param {string} model - OpenRouter model ID
 * @returns {boolean} - True while the cooldown has not ended
 */
function isCoolingDown(model: string): boolean {
    return (cooldowns.get(model) ?? 0) > Date.now();
}

/*
 * DOCU: Lists the free text models OpenRouter currently offers and whether each accepts images.
 * The result is cached for 30 minutes.
 * @returns {Promise<FreeModel[]>} - Models ending in :free, empty when the list cannot be loaded
 */
async function loadFreeModels(): Promise<FreeModel[]> {
    if (modelCache && Date.now() - modelCache.loadedAt < MODELS_CACHE_MS) {
        return modelCache.models;
    }

    try {
        const response = await fetch(MODELS_URL, {
            signal: AbortSignal.timeout(8000),
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        const entries: ModelEntry[] = Array.isArray(data?.data) ? data.data : [];
        const models = entries
            .filter((entry) => {
                const outputs = entry.architecture?.output_modalities;

                return (
                    typeof entry.id === "string" &&
                    entry.id.endsWith(":free") &&
                    !NOT_FOR_CHAT.test(entry.id) &&
                    (!outputs || outputs.includes("text"))
                );
            })
            .map((entry) => ({
                id: entry.id as string,
                acceptsImages:
                    entry.architecture?.input_modalities?.includes("image") ??
                    false,
            }));

        modelCache = { models, loadedAt: Date.now() };

        return models;
    } catch {
        return [];
    }
}

/*
 * DOCU: Builds the ordered list of models to try. Preferred models that are currently free come first,
 * then other free models, then the OpenRouter free router as the last option.
 * @param {boolean} needsImages - True to keep only models that accept images
 * @returns {Promise<string[]>} - Model IDs in the order they are tried
 */
async function pickModels(needsImages: boolean): Promise<string[]> {
    const available = await loadFreeModels();
    const pool = needsImages
        ? available.filter((model) => model.acceptsImages)
        : available;
    const ids = pool.map((model) => model.id);
    const preferredList = needsImages
        ? PREFERRED_VISION_MODELS
        : PREFERRED_TEXT_MODELS;
    const preferred = ids.length
        ? preferredList.filter((id) => ids.includes(id))
        : preferredList;
    const others = ids.filter((id) => !preferredList.includes(id));

    const ordered = [...preferred, ...others];
    const rested = ordered.filter((id) => !isCoolingDown(id));
    const resting = ordered.filter((id) => isCoolingDown(id));

    return [...rested, ...resting]
        .slice(0, MAX_NAMED_MODELS)
        .concat(ROUTER_MODEL);
}

/*
 * DOCU: Sends a chat to one model and returns its reply
 * @param {string} model - OpenRouter model ID
 * @param {ChatMessage[]} messages - System and user messages
 * @param {string} apiKey - OpenRouter API key
 * @param {number} timeoutMs - Longest wait for this model in milliseconds
 * @returns {Promise<string | null>} - Reply text, or null when the model failed or answered empty
 * @throws {AuditError} - AI_FAILED when the key is rejected
 */
async function tryModel(
    model: string,
    messages: ChatMessage[],
    apiKey: string,
    timeoutMs: number
): Promise<string | null> {
    let response: Response;

    try {
        response = await fetch(API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": process.env.SITE_URL ?? "http://localhost:3000",
                "X-Title": "VeripsAI",
            },
            body: JSON.stringify({
                model,
                messages,
                temperature: 0,
                max_tokens: 2500,
            }),
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch {
        console.warn(`OpenRouter ${model}: request failed or timed out`);
        coolDown(model, COOLDOWN_RATE_LIMITED_MS);
        return null;
    }

    if (response.status === 401) {
        console.error("OpenRouter rejected the API key");
        throw new AuditError(
            "AI_FAILED",
            "VeripsAI could not run the audit right now. Try again later.",
            500
        );
    }

    if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 200);

        console.warn(`OpenRouter ${model}: status ${response.status} ${detail}`);
        coolDown(
            model,
            response.status === 404
                ? COOLDOWN_MISSING_MS
                : COOLDOWN_RATE_LIMITED_MS
        );
        return null;
    }

    const data = await response.json().catch(() => null);
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;

    if (typeof content === "string" && content.trim()) {
        return content;
    }

    console.warn(
        `OpenRouter ${model}: empty reply, finish reason ${choice?.finish_reason}`
    );
    coolDown(model, COOLDOWN_EMPTY_MS);
    return null;
}

/*
 * DOCU: Sends a chat to OpenRouter and returns the first usable reply.
 * Models are tried in order until one answers and passes the usability check.
 * A chat that holds an image is only sent to models that accept images.
 * @param {ChatMessage[]} messages - System and user messages
 * @param {(reply: string) => boolean} isUsable - Returns false to reject a reply and try the next model
 * @param {number} budgetMs - Total time allowed across all models in milliseconds
 * @param {number} attemptMs - Longest wait for one model in milliseconds
 * @returns {Promise<string>} - Text of the model reply
 * @throws {AuditError} - AI_FAILED when the key is missing or rejected, or no model gave a usable reply
 */
export async function askModel(
    messages: ChatMessage[],
    isUsable: (reply: string) => boolean = () => true,
    budgetMs: number = TOTAL_BUDGET_MS,
    attemptMs: number = MODEL_TIMEOUT_MS
): Promise<string> {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        console.error("OPENROUTER_API_KEY is not set");
        throw new AuditError(
            "AI_FAILED",
            "VeripsAI could not run the audit right now. Try again later.",
            500
        );
    }

    const needsImages = messages.some(
        (message) =>
            Array.isArray(message.content) &&
            message.content.some((part) => part.type === "image_url")
    );
    const models = await pickModels(needsImages);
    const startedAt = Date.now();

    for (const model of models) {
        const remaining = budgetMs - (Date.now() - startedAt);

        if (remaining < MIN_ATTEMPT_MS) {
            break;
        }

        const reply = await tryModel(
            model,
            messages,
            apiKey,
            Math.min(attemptMs, remaining)
        );

        if (reply && isUsable(reply)) {
            return reply;
        }

        if (reply) {
            console.warn(`OpenRouter ${model}: reply was not usable`);
        }
    }

    throw new AuditError(
        "AI_FAILED",
        "VeripsAI is busy right now. Try again in a moment.",
        503
    );
}