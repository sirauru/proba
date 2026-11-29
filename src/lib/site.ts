const FALLBACK_URL = "http://localhost:3000";

export const SITE_NAME = "Proba";
export const SITE_TITLE = "Proba | Make Every Application a Safer Choice";
export const SITE_DESCRIPTION =
    "Paste a job link, text, or screenshot. Proba checks scam reports, employee reviews, and domain records, then shows what is verified and what is not.";
export const SITE_KEYWORDS = [
    "job scam checker",
    "fake job post detector",
    "job post verification",
    "is this job legit",
    "recruitment scam",
    "company legitimacy check",
    "domain age checker",
    "employee reviews",
];

/*
 * DOCU: Builds the public base URL of the site
 * @returns {string} - Public site URL.
 */
export function getSiteUrl(): string {
    const explicit = process.env.SITE_URL?.trim();
    const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    const raw = explicit || (vercelHost ? `https://${vercelHost}` : FALLBACK_URL);
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

    return withScheme.replace(/\/+$/, "");
}

/*
 * DOCU: Builds the schema.org data that describes the site and the tool
 * @returns {Record<string, unknown>} - JSON-LD graph with a WebSite and a WebApplication
 */
export function buildSiteSchema(): Record<string, unknown> {
    const url = getSiteUrl();

    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": `${url}/#website`,
                name: SITE_NAME,
                url,
                description: SITE_DESCRIPTION,
                inLanguage: "en",
            },
            {
                "@type": "WebApplication",
                "@id": `${url}/#app`,
                name: SITE_NAME,
                url,
                description: SITE_DESCRIPTION,
                applicationCategory: "SecurityApplication",
                operatingSystem: "Any",
                browserRequirements: "Requires JavaScript",
                isAccessibleForFree: true,
                isPartOf: { "@id": `${url}/#website` },
                offers: {
                    "@type": "Offer",
                    price: "0",
                    priceCurrency: "USD",
                },
            },
        ],
    };
}