import { MAX_LINKS } from "./clipboard";
import {
    companyKeys,
    domainName,
    isJobBoard,
    jobBoardName,
    rootDomain,
} from "./domainCheck";
import type { JobDetails } from "@/types/audit";

const MAX_LINK_CHARS = 300;
const MAILTO = /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i;

/*
 * DOCU: Gets the host of a web link without www
 * @param {string} link - Link from the paste
 * @returns {string} - Lowercase host, empty for a mailto link or an invalid link
 */
function hostOf(link: string): string {
    try {
        const url = new URL(link);
        const isWeb = url.protocol === "http:" || url.protocol === "https:";

        return isWeb ? url.hostname.toLowerCase().replace(/^www\./, "") : "";
    } catch {
        return "";
    }
}

/*
 * DOCU: Validates browser links and excludes all links except web and mailto links.
 * @param {unknown} value - The links field of the request
 * @returns {string[]} - Distinct valid links, at most 25
 */
export function cleanLinkList(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    const links = new Set<string>();

    for (const item of value) {
        if (typeof item !== "string" || item.length > MAX_LINK_CHARS) {
            continue;
        }

        if (MAILTO.test(item) || hostOf(item) !== "") {
            links.add(item);
        }

        if (links.size >= MAX_LINKS) {
            break;
        }
    }

    return [...links];
}

/*
 * DOCU: Enriches job details from pasted links, using matching domains, mailto addresses, and known job boards.
 * @param {JobDetails} details - Job details read from the pasted text
 * @param {string[]} links - Checked links from the paste
 * @returns {JobDetails} - Details with website, email, and linked board filled in where they were missing
 */
export function applyLinks(details: JobDetails, links: string[]): JobDetails {
    if (links.length === 0) {
        return details;
    }

    const hosts = links.map(hostOf).filter(Boolean);
    const keys = companyKeys(details.company);
    let website = details.website;
    let email = details.email;

    if (website === "") {
        const domains = hosts
            .filter((host) => !isJobBoard(host))
            .map((host) => rootDomain(host))
            .filter((domain) =>
                keys.some((key) => domainName(domain).includes(key))
            );
        const exact = domains.find((domain) =>
            keys.includes(domainName(domain))
        );

        website = exact ?? domains[0] ?? "";
    }

    if (email === "") {
        const address = links
            .filter((link) => MAILTO.test(link))
            .map((link) => link.slice(7).toLowerCase())
            .find((mail) => !isJobBoard(mail.split("@")[1] ?? ""));

        email = address ?? "";
    }

    const board = hosts.map(jobBoardName).find((name) => name !== "") ?? "";

    return { ...details, website, email, linksBoard: board };
}