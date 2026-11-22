const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";
const BOOTSTRAP_CACHE_MS = 24 * 60 * 60 * 1000;
const DATE_CACHE_MS = 24 * 60 * 60 * 1000;
const TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 2;

type BootstrapService = [string[], string[]];

type RdapEvent = {
    eventAction?: string;
    eventDate?: string;
};

let bootstrapCache: { services: BootstrapService[]; loadedAt: number } | null =
    null;
const dateCache = new Map<string, { date: Date; savedAt: number }>();

/*
 * DOCU: Loads the IANA list that maps each domain ending to its RDAP server. The list is cached for 24 hours.
 * @returns {Promise<BootstrapService[]>} - Pairs of [endings, server URLs], empty when the list cannot be loaded
 */
async function loadBootstrap(): Promise<BootstrapService[]> {
    if (
        bootstrapCache &&
        Date.now() - bootstrapCache.loadedAt < BOOTSTRAP_CACHE_MS
    ) {
        return bootstrapCache.services;
    }

    try {
        const response = await fetch(BOOTSTRAP_URL, {
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        if (!response.ok) {
            console.warn(`RDAP bootstrap: status ${response.status}`);
            return [];
        }

        const data = await response.json();
        const services: BootstrapService[] = Array.isArray(data?.services)
            ? data.services
            : [];

        bootstrapCache = { services, loadedAt: Date.now() };

        return services;
    } catch {
        console.warn("RDAP bootstrap: request failed or timed out");
        return [];
    }
}

/*
 * DOCU: Finds the RDAP server that handles a domain ending
 * @param {string} domain - Registrable domain, such as example.com
 * @returns {Promise<string | null>} - Server base URL without a trailing slash, or null when the ending has no RDAP server
 */
async function findServer(domain: string): Promise<string | null> {
    const ending = domain.split(".").pop() ?? "";
    const services = await loadBootstrap();
    const service = services.find(([endings]) => endings.includes(ending));
    const urls = service?.[1] ?? [];
    const url = urls.find((item) => item.startsWith("https://")) ?? urls[0];

    return url ? url.replace(/\/$/, "") : null;
}

/*
 * DOCU: Looks up when a domain was registered by asking the registry's RDAP server.
 * A failed or timed out request is tried once more, and found dates are kept for 24 hours.
 * @param {string} domain - Registrable domain, such as example.com
 * @returns {Promise<Date | null>} - Registration date, or null when the registry has no answer for the domain
 */
export async function lookupRegistrationDate(
    domain: string
): Promise<Date | null> {
    const cached = dateCache.get(domain);

    if (cached && Date.now() - cached.savedAt < DATE_CACHE_MS) {
        return cached.date;
    }

    const server = await findServer(domain);

    if (!server) {
        console.warn(`RDAP ${domain}: no RDAP server for this ending`);
        return null;
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
            const response = await fetch(
                `${server}/domain/${encodeURIComponent(domain)}`,
                {
                    headers: { Accept: "application/rdap+json" },
                    signal: AbortSignal.timeout(TIMEOUT_MS),
                }
            );

            if (response.status >= 500) {
                console.warn(
                    `RDAP ${domain}: status ${response.status}, attempt ${attempt}`
                );
                continue;
            }

            if (!response.ok) {
                console.warn(`RDAP ${domain}: status ${response.status}`);
                return null;
            }

            const data = await response.json();
            const events: RdapEvent[] = Array.isArray(data?.events)
                ? data.events
                : [];
            const registration = events.find(
                (event) => event.eventAction === "registration"
            );

            if (!registration?.eventDate) {
                console.warn(`RDAP ${domain}: no registration date in the answer`);
                return null;
            }

            const date = new Date(registration.eventDate);

            if (Number.isNaN(date.getTime())) {
                return null;
            }

            dateCache.set(domain, { date, savedAt: Date.now() });

            return date;
        } catch {
            console.warn(
                `RDAP ${domain}: request failed or timed out, attempt ${attempt}`
            );
        }
    }

    return null;
}