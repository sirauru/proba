import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

/*
 * DOCU: Defines the site's public URLs.
 * @returns {MetadataRoute.Sitemap} - List of public URLs
 */
export default function sitemap(): MetadataRoute.Sitemap {
    return [
        {
            url: getSiteUrl(),
            changeFrequency: "monthly",
            priority: 1,
        },
    ];
}