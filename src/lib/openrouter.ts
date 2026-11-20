import { AuditError } from "./auditError";

const API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODELS_URL = "https://openrouter.ai/api/v1/models";
const PREFERRED_MODELS = [
    "google/gemma-4-31b-it:free",
    "qwen/qwen3-next-80b-a3b-instruct:free",
    "openai/gpt-oss-120b:free",
    "nvidia/nemotron-3.5-lightning:free",
    "nvidia/nemotron-3-super-120b-a12b:free",
];
const ROUTER_MODEL = "openrouter/free";
const NOT_FOR_CHAT = /safety|guard|embed|moderation|classif/i;
const MAX_NAMED_MODELS = 3;
const MODELS_CACHE_MS = 30 * 60 * 1000;
const MODEL_TIMEOUT_MS = 20000;
const TOTAL_BUDGET_MS = 40000;

export type ChatMessage = {
    role: "system" | "user";
    content: string;
};

type ModelEntry = {
    id?: string;
    architecture?: { output_modalities?: string[] };
};

let modelCache: { ids: string[]; loadedAt: number } | null = null;

/*
 * DOCU: Lists the free text models OpenRouter currently offers. The result is cached for 30 minutes.
 * @returns {Promise<string[]>} - Model IDs ending in :free, empty when the list cannot be loaded
 */
async function loadFreeModelIds(): Promise<string[]> {
    if (modelCache && Date.now() - modelCache.loadedAt < MODELS_CACHE_MS) {
        return modelCache.ids;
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
        const ids = entries
            .filter((entry) => {
                const outputs = entry.architecture?.output_modalities;

                return (
                    typeof entry.id === "string" &&
                    entry.id.endsWith(":free") &&
                    !NOT_FOR_CHAT.test(entry.id) &&
                    (!outputs || outputs.includes("text"))
                );
            })
            .map((entry) => entry.id as string);

        modelCache = { ids, loadedAt: Date.now() };

        return ids;
    } catch {
        return [];
    }
}

/*
 * DOCU: Builds the ordered list of models to try. Preferred models that are currently free come first,
 * then other free models, then the OpenRouter free router as the last option.
 * @returns {Promise<string[]>} - Model IDs in the order they are tried
 */
async function pickModels(): Promise<string[]> {
    const available = await loadFreeModelIds();
    const preferred = available.length
        ? PREFERRED_MODELS.filter((id) => available.includes(id))
        : PREFERRED_MODELS;
    const others = available.filter((id) => !PREFERRED_MODELS.includes(id));

    return [...preferred, ...others]
        .slice(0, MAX_NAMED_MODELS)
        .concat(ROUTER_MODEL);
}

/*
 * DOCU: Sends a chat to one model and returns its reply
 * @param {string} model - OpenRouter model ID
 * @param {ChatMessage[]} messages - System and user messages
 * @param {string} apiKey - OpenRouter API key
 * @returns {Promise<string | null>} - Reply text, or null when the model failed or answered empty
 * @throws {AuditError} - AI_FAILED when the key is rejected
 */
async function tryModel(
    model: string,
    messages: ChatMessage[],
    apiKey: string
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
            signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
        });
    } catch {
        console.warn(`OpenRouter ${model}: request failed or timed out`);
        return null;
    }

    if (response.status === 401) {
        throw new AuditError(
            "AI_FAILED",
            "The AI service rejected the API key.",
            500
        );
    }

    if (!response.ok) {
        const detail = (await response.text().catch(() => "")).slice(0, 200);

        console.warn(`OpenRouter ${model}: status ${response.status} ${detail}`);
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
    return null;
}

/*
 * DOCU: Sends a chat to OpenRouter and returns the first usable reply.
 * Models are tried in order until one answers and passes the usability check.
 * @param {ChatMessage[]} messages - System and user messages
 * @param {(reply: string) => boolean} isUsable - Returns false to reject a reply and try the next model
 * @returns {Promise<string>} - Text of the model reply
 * @throws {AuditError} - AI_FAILED when the key is missing or rejected, or no model gave a usable reply
 */
export async function askModel(
    messages: ChatMessage[],
    isUsable: (reply: string) => boolean = () => true
): Promise<string> {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        throw new AuditError(
            "AI_FAILED",
            "The AI service is not configured.",
            500
        );
    }

    const models = await pickModels();
    const startedAt = Date.now();

    for (const model of models) {
        if (Date.now() - startedAt > TOTAL_BUDGET_MS) {
            break;
        }

        const reply = await tryModel(model, messages, apiKey);

        if (reply && isUsable(reply)) {
            return reply;
        }

        if (reply) {
            console.warn(`OpenRouter ${model}: reply was not usable`);
        }
    }

    throw new AuditError(
        "AI_FAILED",
        "The AI service is busy. Try again in a moment.",
        503
    );
}