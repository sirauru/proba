import { lookupRegistrationDate } from "./rdap";
import type { DomainCheck, JobDetails } from "@/types/audit";

const FREE_EMAIL_DOMAINS = new Set([
    "gmail.com",
    "googlemail.com",
    "yahoo.com",
    "yahoo.com.ph",
    "ymail.com",
    "rocketmail.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "msn.com",
    "icloud.com",
    "me.com",
    "aol.com",
    "proton.me",
    "protonmail.com",
    "gmx.com",
    "mail.com",
    "zoho.com",
    "yandex.com",
]);
const SECOND_LEVELS = new Set(["com", "co", "org", "net", "gov", "edu", "ac"]);
const COMPANY_FILLER =
    /\b(inc|incorporated|corp|corporation|co|company|llc|ltd|limited|plc|philippines|ph|group|holdings)\b/g;
const HIRING_WORDS = /career|jobs?|hiring|recruit|apply|talent|vacanc|^hr|hr$/;
const NEW_DOMAIN_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * DOCU: Reduces a host to its registrable domain, such as careers.example.com to example.com
 * @param {string} host - Host name in lowercase
 * @returns {string} - Registrable domain, keeping three labels for endings like com.ph
 */
function rootDomain(host: string): string {
    const labels = host.split(".");
    const last = labels[labels.length - 1];
    const secondLast = labels[labels.length - 2];

    if (labels.length >= 3 && last.length === 2 && SECOND_LEVELS.has(secondLast)) {
        return labels.slice(-3).join(".");
    }

    return labels.slice(-2).join(".");
}

/*
 * DOCU: Gets the name part of a domain, such as bdo-careers.site to bdocareers
 * @param {string} domain - Registrable domain
 * @returns {string} - First label with hyphens removed
 */
function domainName(domain: string): string {
    return domain.split(".")[0].replace(/-/g, "");
}

/*
 * DOCU: Splits a company name into lowercase words, dropping filler such as Inc and Corp
 * @param {string} company - Company name as written in the post
 * @returns {string[]} - Words of three characters or more
 */
function companyTokens(company: string): string[] {
    return company
        .toLowerCase()
        .replace(COMPANY_FILLER, " ")
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 3);
}

/*
 * DOCU: Formats a registration date as an age with the date, such as 12 days ago (2024-11-12)
 * @param {Date} date - Registration date
 * @param {number} ageDays - Whole days since the registration
 * @returns {string} - Readable age followed by the ISO date
 */
function formatAge(date: Date, ageDays: number): string {
    const isoDate = date.toISOString().slice(0, 10);
    let age: string;

    if (ageDays < 1) {
        age = "today";
    } else if (ageDays < 60) {
        age = `${ageDays} ${ageDays === 1 ? "day" : "days"} ago`;
    } else if (ageDays < 730) {
        age = `${Math.floor(ageDays / 30)} months ago`;
    } else {
        age = `${Math.floor(ageDays / 365)} years ago`;
    }

    return `${age} (${isoDate})`;
}

/*
 * DOCU: Runs the domain and email checks on the details found in a job post
 * @param {JobDetails} details - Company, role, email, and website from the post
 * @returns {Promise<DomainCheck>} - Check results and a list of readable flags
 */
export async function checkDomains(details: JobDetails): Promise<DomainCheck> {
    const emailDomain = details.email.split("@")[1] ?? "";
    const emailIsFree = FREE_EMAIL_DOMAINS.has(emailDomain);
    const website = details.website ? rootDomain(details.website) : "";
    const businessEmailDomain =
        emailDomain && !emailIsFree ? rootDomain(emailDomain) : "";
    const domain = website || businessEmailDomain;

    let emailMatchesWebsite: boolean | null = null;

    if (details.email && website) {
        emailMatchesWebsite = emailIsFree
            ? false
            : businessEmailDomain === website;
    }

    const tokens = companyTokens(details.company);
    const name = domain ? domainName(domain) : "";
    let domainMatchesCompany: boolean | null = null;

    if (tokens.length > 0 && name.length >= 3) {
        domainMatchesCompany =
            tokens.some((token) => name.includes(token)) ||
            tokens.join("").includes(name);
    }

    const lookalike =
        domainMatchesCompany === true &&
        HIRING_WORDS.test(name) &&
        name !== tokens.join("");

    const registeredAt = domain ? await lookupRegistrationDate(domain) : null;
    let ageDays: number | null = null;
    let registered = "";

    if (registeredAt) {
        ageDays = Math.max(
            0,
            Math.floor((Date.now() - registeredAt.getTime()) / DAY_MS)
        );
        registered = formatAge(registeredAt, ageDays);
    }

    const isNewDomain = ageDays !== null && ageDays < NEW_DOMAIN_DAYS;
    const flags: string[] = [];

    if (isNewDomain) {
        flags.push(`Domain ${domain} was registered only ${registered}`);
    }

    if (lookalike) {
        flags.push(
            `Domain ${domain} copies the company name and adds hiring words`
        );
    }

    if (emailIsFree) {
        flags.push(
            `Contact email uses a free provider (${emailDomain}), not a company domain`
        );
    } else if (emailMatchesWebsite === false) {
        flags.push(
            `Contact email domain (${emailDomain}) differs from the posted website (${website})`
        );
    }

    if (domainMatchesCompany === false) {
        flags.push(`Domain ${domain} does not contain the company name`);
    }

    if (!details.email && !details.website) {
        flags.push("No contact email or website found in the post");
    }

    return {
        domain,
        registered,
        ageDays,
        isNewDomain,
        emailDomain,
        emailIsFree,
        emailMatchesWebsite,
        domainMatchesCompany,
        lookalike,
        flags,
    };
}