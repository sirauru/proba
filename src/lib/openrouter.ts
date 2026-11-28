import { AuditError } from "./auditError";

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS_URL = "https://openrouter.ai/api/v1/models";
const PREFERRED_TEXT_MODELS = [
    "google/gemma-4-26b-a4b-it:free",
    "google/gemma-4-31b-it:free",
];
const PREFERRED_VISION_MODELS = [
    "nvidia/nemotron-3.5-super-vl:free",
    "google/gemma-4-31b-it:free",
];
const ROUTER_MODEL = "openrouter/free";
const GOOGLE_URL =
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GOOGLE_MODELS_URL =
    "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000";
const GOOGLE_TEXT_MODEL = /^gemini-[3-9](\.\d+)?-flash(-lite)?$/;
const GOOGLE_EXTRA_MS = 4000;
const WAVE_SIZE = 3;
const NOT_FOR_CHAT =
    /safety|guard|embed|moderation|classif|1\.7b|reasoning|ernie|ultra|lightning/i;
const MAX_NAMED_MODELS = 5;
const MODELS_CACHE_MS = 30 * 60 * 1000;
const MODEL_TIMEOUT_MS = 8000;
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

type TryResult = {
    reply: string | null;
    retry: boolean;
};

type Target = {
    model: string;
    url: string;
    apiKey: string;
};

const COOLDOWN_RATE_LIMITED_MS = 2 * 60 * 1000;
const COOLDOWN_EMPTY_MS = 10 * 60 * 1000;
const COOLDOWN_MISSING_MS = 30 * 60 * 1000;

let modelCache: { models: FreeModel[]; loadedAt: number } | null = null;
const cooldowns = new Map<string, number>();
let googleCache: { ids: string[]; loadedAt: number } | null = null;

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
 * @returns {Promise<TryResult>} - Reply text, and whether a later retry may work
 * @throws {AuditError} - AI_FAILED when the key is rejected
 */
async function tryModel(
    model: string,
    messages: ChatMessage[],
    apiKey: string,
    timeoutMs: number,
    url: string = API_URL
): Promise<TryResult> {
    let response: Response;

    try {
        const isGoogle = url === GOOGLE_URL;

        response = await fetch(url, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                ...(isGoogle
                    ? {}
                    : {
                          "HTTP-Referer":
                              process.env.SITE_URL ?? "http://localhost:3000",
                          "X-Title": "VeripsAI",
                      }),
            },
            body: JSON.stringify({
                model,
                messages,
                temperature: 0,
                max_tokens: 2500,
                ...(isGoogle ? { reasoning_effort: "low" } : {}),
            }),
            signal: AbortSignal.timeout(timeoutMs),
        });
    } catch (error) {
        const timedOut = error instanceof Error && error.name === "TimeoutError";

        console.warn(`OpenRouter ${model}: request failed or timed out`);
        coolDown(model, COOLDOWN_RATE_LIMITED_MS);
        return { reply: null, retry: !timedOut };
    }

    if (response.status === 401 && url === API_URL) {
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
        return {
            reply: null,
            retry: response.status === 429 || response.status >= 500,
        };
    }

    const data = await response.json().catch(() => null);
    const choice = data?.choices?.[0];
    const content = choice?.message?.content;

    if (typeof content === "string" && content.trim()) {
        return { reply: content, retry: false };
    }

    console.warn(
        `OpenRouter ${model}: empty reply, finish reason ${choice?.finish_reason}`
    );
    coolDown(model, COOLDOWN_EMPTY_MS);
    return { reply: null, retry: false };
}

/*
 * DOCU: Gets the version number from a Gemini model ID, such as gemini-3.5-flash to 3.5
 * @param {string} id - Gemini model ID
 * @returns {number} - Version number
 */
function googleVersion(id: string): number {
    return parseFloat(id.replace("gemini-", ""));
}

/*
 * DOCU: Lists usable Gemini text models, prioritizing lite and newer models. Cached for 30 minutes.
 * @param {string} apiKey - Gemini API key
 * @returns {Promise<string[]>} - Model IDs, empty when the list cannot be loaded
 */
async function loadGoogleModels(apiKey: string): Promise<string[]> {
    if (googleCache && Date.now() - googleCache.loadedAt < MODELS_CACHE_MS) {
        return googleCache.ids;
    }

    try {
        const response = await fetch(
            `${GOOGLE_MODELS_URL}&key=${encodeURIComponent(apiKey)}`,
            { signal: AbortSignal.timeout(6000) }
        );

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        const entries: { name?: unknown }[] = Array.isArray(data?.models)
            ? data.models
            : [];
        const ids = entries
            .map((entry) =>
                typeof entry.name === "string"
                    ? entry.name.replace(/^models\//, "")
                    : ""
            )
            .filter((id) => GOOGLE_TEXT_MODEL.test(id))
            .sort(
                (a, b) =>
                    Number(b.endsWith("-lite")) - Number(a.endsWith("-lite")) ||
                    googleVersion(b) - googleVersion(a)
            );

        googleCache = { ids, loadedAt: Date.now() };

        return ids;
    } catch {
        return [];
    }
}

/*
 * DOCU: Builds chat targets, prioritizing Gemini over OpenRouter and configured Gemini models over discovered ones.
 * @param {string[]} ids - OpenRouter model IDs in the order they are tried
 * @param {string} apiKey - OpenRouter API key
 * @returns {Promise<Target[]>} - Model, address, and key for each attempt
 */
async function buildTargets(ids: string[], apiKey: string): Promise<Target[]> {
    const googleKey = process.env.GEMINI_API_KEY;
    const named = (process.env.GEMINI_MODELS ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter(Boolean);
    const found = googleKey ? await loadGoogleModels(googleKey) : [];
    const ordered = [...new Set([...named, ...found])];
    const rested = ordered.filter((model) => !isCoolingDown(model));
    const resting = ordered.filter((model) => isCoolingDown(model));
    const google: Target[] = googleKey
        ? [...rested, ...resting].map((model) => ({
              model,
              url: GOOGLE_URL,
              apiKey: googleKey,
          }))
        : [];
    const router = ids.map((model) => ({ model, url: API_URL, apiKey }));

    return [...google, ...router];
}

/*
 * DOCU: Asks a small group of models at the same time and returns the first usable reply
 * @param {Target[]} wave - Models to ask together
 * @param {ChatMessage[]} messages - System and user messages
 * @param {(reply: string) => boolean} isUsable - Returns false to reject a reply
 * @param {number} remainingMs - Time left in the whole budget
 * @param {number} attemptMs - Longest wait for one model
 * @returns {Promise<string | null>} - First usable reply, null when every model in the group failed
 * @throws {AuditError} - AI_FAILED when OpenRouter rejects the key
 */
function raceTargets(
    wave: Target[],
    messages: ChatMessage[],
    isUsable: (reply: string) => boolean,
    remainingMs: number,
    attemptMs: number
): Promise<string | null> {
    return new Promise((resolve, reject) => {
        let left = wave.length;

        for (const target of wave) {
            const limit = Math.min(
                attemptMs + (target.url === GOOGLE_URL ? GOOGLE_EXTRA_MS : 0),
                remainingMs
            );

            tryModel(target.model, messages, target.apiKey, limit, target.url)
                .then((result) => {
                    if (result.reply && isUsable(result.reply)) {
                        console.log(`AI reply from ${target.model}`);
                        resolve(result.reply);
                    } else if (result.reply) {
                        console.warn(
                            `OpenRouter ${target.model}: reply was not usable`
                        );
                    }
                })
                .catch(reject)
                .finally(() => {
                    left -= 1;

                    if (left === 0) {
                        resolve(null);
                    }
                });
        }
    });
}

/*
 * DOCU: Sends chats in groups of three, using Gemini then OpenRouter free models, and returns the first usable reply.
 * @param {ChatMessage[]} messages - System and user messages
 * @param {(reply: string) => boolean} isUsable - Returns false to reject a reply and move on
 * @param {number} budgetMs - Total time allowed across all groups in milliseconds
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
    const targets = await buildTargets(await pickModels(needsImages), apiKey);
    const startedAt = Date.now();

    for (let start = 0; start < targets.length; start += WAVE_SIZE) {
        const remaining = budgetMs - (Date.now() - startedAt);

        if (remaining < MIN_ATTEMPT_MS) {
            break;
        }

        const reply = await raceTargets(
            targets.slice(start, start + WAVE_SIZE),
            messages,
            isUsable,
            remaining,
            attemptMs
        );

        if (reply) {
            return reply;
        }
    }

    throw new AuditError(
        "AI_FAILED",
        "VeripsAI is busy right now. Try again in a moment.",
        503
    );
}