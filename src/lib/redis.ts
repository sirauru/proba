import { Redis } from "@upstash/redis";

let client: Redis | null = null;
let warned = false;

/*
 * DOCU: Gets the shared Upstash Redis client, created on first use
 * @returns {Redis | null} - The client, or null when the Upstash URL or token is not set
 */
export function getRedis(): Redis | null {
    if (client) {
        return client;
    }

    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (!url || !token) {
        if (!warned) {
            console.warn(
                "Upstash Redis is not configured, cache and rate limit are off"
            );
            warned = true;
        }

        return null;
    }

    client = new Redis({ url, token });

    return client;
}