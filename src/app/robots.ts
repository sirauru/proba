import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

/*
 * DOCU: Defines crawler access rules for the site and API.
 * @returns {MetadataRoute.Robots} - Crawl rules and the sitemap link
 */
export default function robots(): MetadataRoute.Robots {
    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: "/api/",
        },
        sitemap: `${getSiteUrl()}/sitemap.xml`,
    };
}