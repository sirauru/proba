import { lookupRegistrationDate } from "./rdap";
import type { DomainCheck, JobDetails, OfficialSiteCheck } from "@/types/audit";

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
    /\b(inc|incorporated|corp|corporation|co|company|llc|ltd|limited|plc|philippines|ph|group|holdings|private|pvt|opc)\b/g;
const LEGAL_WORDS = new Set([
    "inc",
    "incorporated",
    "corp",
    "corporation",
    "co",
    "company",
    "llc",
    "ltd",
    "limited",
    "plc",
    "philippines",
    "ph",
    "group",
    "holdings",
    "private",
    "pvt",
    "opc",
]);
const HIRING_WORDS = /career|jobs?|hiring|recruit|apply|talent|vacanc|^hr|hr$/;
const JOB_BOARD_NAMES = new Set([
    "jobstreet",
    "jobsdb",
    "indeed",
    "linkedin",
    "glassdoor",
    "kalibrr",
    "onlinejobs",
    "bossjob",
    "seek",
    "jora",
    "monster",
    "ziprecruiter",
    "careerbuilder",
    "careerjet",
    "simplyhired",
    "jooble",
    "talent",
    "adzuna",
    "learn4good",
    "flexjobs",
    "remoteok",
    "weworkremotely",
    "wellfound",
    "upwork",
    "fiverr",
    "freelancer",
    "facebook",
    "fb",
    "instagram",
    "twitter",
    "x",
    "tiktok",
    "youtube",
    "reddit",
    "telegram",
    "whatsapp",
    "viber",
    "wechat",
    "messenger",
    "greenhouse",
    "lever",
    "workable",
    "ashbyhq",
    "smartrecruiters",
    "myworkdayjobs",
    "bamboohr",
    "recruitee",
    "jobvite",
    "icims",
    "taleo",
    "teamtailor",
    "breezy",
    "applytojob",
    "jotform",
    "typeform",
    "bit",
    "tinyurl",
    "linktr",
]);
const JOB_BOARD_LABELS: Record<string, string> = {
    "jobstreet.com": "JobStreet",
    "jobstreet.com.ph": "JobStreet",
    "jobsdb.com": "JobsDB",
    "indeed.com": "Indeed",
    "linkedin.com": "LinkedIn",
    "glassdoor.com": "Glassdoor",
    "kalibrr.com": "Kalibrr",
    "onlinejobs.ph": "OnlineJobs.ph",
    "bossjob.ph": "Bossjob",
    "seek.com.au": "SEEK",
    "jora.com": "Jora",
    "monster.com": "Monster",
    "ziprecruiter.com": "ZipRecruiter",
    "careerbuilder.com": "CareerBuilder",
    "wellfound.com": "Wellfound",
};
const NEW_DOMAIN_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * DOCU: Reduces a host to its registrable domain, such as careers.example.com to example.com
 * @param {string} host - Host name in lowercase
 * @returns {string} - Registrable domain, keeping three labels for endings like com.ph
 */
export function rootDomain(host: string): string {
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
export function domainName(domain: string): string {
    return domain.split(".")[0].replace(/-/g, "");
}

/*
 * DOCU: Gets the display name of a job board from a host, such as ph.jobstreet.com to JobStreet
 * @param {string} host - Host name of the job link
 * @returns {string} - Board name, empty when the host is not a known job board
 */
export function jobBoardName(host: string): string {
    return JOB_BOARD_LABELS[rootDomain(host.toLowerCase())] ?? "";
}

/*
 * DOCU: Checks if a host belongs to a job board or social platform, not an employer
 * @param {string} host - Host name in lowercase
 * @returns {boolean} - True for a platform such as JobStreet or LinkedIn
 */
export function isJobBoard(host: string): boolean {
    return JOB_BOARD_NAMES.has(domainName(rootDomain(host)));
}

/*
 * DOCU: Splits a company name into lowercase words, dropping filler such as Inc and Corp
 * @param {string} company - Company name as written in the post
 * @returns {string[]} - Words of three characters or more
 */
export function companyTokens(company: string): string[] {
    return company
        .toLowerCase()
        .replace(COMPANY_FILLER, " ")
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length >= 3);
}

/*
 * DOCU: Gets the company profile link key, such as empireeast.
 * @param {string} company - Company name as written in the post
 * @returns {string} - Brand key, empty when the name has no usable word
 */
export function brandKey(company: string): string {
    const keys = companyKeys(company);

    return keys.length >= 2 ? keys[1] : (keys[0] ?? "");
}

/*
 * DOCU: Removes legal words from a company name, such as E-team Workforce Private Corporation to E-team Workforce
 * @param {string} company - Company name as written in the post
 * @returns {string} - Name without legal words, the original name when nothing is left
 */
export function brandName(company: string): string {
    const words = company
        .trim()
        .split(/\s+/)
        .filter(
            (word) =>
                !LEGAL_WORDS.has(word.toLowerCase().replace(/[^a-z0-9]/g, ""))
        );

    return words.join(" ") || company.trim();
}

/*
 * DOCU: Builds the brand names a company website could use, such as e-team workforce to eteam and eteamworkforce
 * @param {string} company - Company name as written in the post
 * @returns {string[]} - Lowercase keys of three characters or more, without spaces or hyphens
 */
export function companyKeys(company: string): string[] {
    const words = company
        .toLowerCase()
        .split(/\s+/)
        .map((word) => word.replace(/[^a-z0-9-]/g, ""))
        .filter((word) => word !== "" && !LEGAL_WORDS.has(word))
        .map((word) => word.replace(/-/g, ""));
    const keys = [words[0] ?? "", words.slice(0, 2).join(""), words.join("")];

    return [...new Set(keys)].filter((key) => key.length >= 3);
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
 * DOCU: Looks up how old the company site found in the web sources is
 * @param {string} domain - Registrable domain of the company site, empty to skip
 * @returns {Promise<OfficialSiteCheck>} - Domain with its age, empty values when skipped or the date is not available
 */
export async function checkOfficialSite(
    domain: string
): Promise<OfficialSiteCheck> {
    const empty = { domain: "", registered: "", ageDays: null };

    if (!domain) {
        return empty;
    }

    const registeredAt = await lookupRegistrationDate(domain);

    if (!registeredAt) {
        return { ...empty, domain };
    }

    const ageDays = Math.max(
        0,
        Math.floor((Date.now() - registeredAt.getTime()) / DAY_MS)
    );

    return { domain, registered: formatAge(registeredAt, ageDays), ageDays };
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
    const hasContactDetails = Boolean(details.email || details.website);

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
        hasContactDetails,
    };
}