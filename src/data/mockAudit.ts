import type { Audit, Source } from "@/types/audit";

export const mockSources: Source[] = [
    {
        title: "r/Philippines - BDO hiring scam using Gmail accounts",
        url: "https://www.reddit.com/r/Philippines/comments/1a2b3c/bdo_scam_gmail/",
        source: "reddit.com",
        snippet: "Multiple users reported identical BDO Unibank job posts from gmail addresses asking for processing fees. Official BDO careers page lists bdo.com.ph only.",
    },
    {
        title: "Glassdoor - BDO Unibank Employee Reviews",
        url: "https://www.glassdoor.com/Reviews/BDO-Unibank-Reviews-EI_IE12345",
        source: "glassdoor.com",
        snippet: "Actual BDO recruiters use @bdo.com.ph domains. Any recruitment via Gmail or bdo-careers.site is not affiliated with BDO Unibank Inc.",
    },
    {
        title: "SEC Philippines - BDO Unibank Inc. Corporate Filing",
        url: "https://www.sec.gov.ph/bdo-unibank-inc-filing-2023/",
        source: "sec.gov.ph",
        snippet: "Registered domain for BDO Unibank is bdo.com.ph since 1998. No subsidiary registered under bdo-careers.site or similar.",
    },
    {
        title: "WHOIS Lookup - bdo-careers.site",
        url: "https://who.is/whois/bdo-careers.site",
        source: "who.is",
        snippet: "Domain created: 2024-11-12 (12 days ago). Registrar: NameCheap, privacy protected. Name servers changed twice in last week.",
    },
    {
        title: "JobStreet - Official BDO Unibank Listings",
        url: "https://www.jobstreet.com.ph/BDO-Unibank-jobs",
        source: "jobstreet.com.ph",
        snippet: "All verified BDO jobs on JobStreet link to bdo.com.ph/careers and show verified employer badge. No Gmail contacts listed.",
    },
    {
        title: "LinkedIn - BDO Unibank Company Page",
        url: "https://www.linkedin.com/company/bdo-unibank/",
        source: "linkedin.com",
        snippet: "BDO Unibank official page has 12k employees, domain claimed as bdo.com.ph. Job posts originate from bdo.com.ph domains.",
    },
];

const scamAudit: Audit = {
    company: "BDO Unibank",
    role: "Customer Service Representative",
    domain: "bdo.com.ph",
    email: "bdo.hr.recruitment@gmail.com",
    actualDomain: "bdo-careers.site",
    registered: "12 days ago (2024-11-12)",
    score: 24,
    risk: "High Risk",
    mismatch: true,
};

const legitAudit: Audit = {
    company: "TechStart Inc.",
    role: "Software Engineer",
    domain: "techstart.io",
    email: "hiring@techstart.io",
    actualDomain: "techstart.io",
    registered: "4 years ago (2020-03-15)",
    score: 82,
    risk: "Low Risk",
    mismatch: false,
};

/*
 * DOCU: Placeholder audit used until the real pipeline is built.
 * Returns the scam sample for bank-like or short input, the legit sample otherwise.
 * @param {string} input - URL or pasted text from the form
 * @returns {object} - Audit result with company, role, domain, email, score, and risk
 */
export function getMockAudit(input: string): Audit {
    const text = input.toLowerCase();
    const isScam = text.includes("bdo") || text.includes("bank") || input.length < 10;

    if (isScam) {
        return scamAudit;
    }

    return {
        ...legitAudit,
        company: input.slice(0, 30).split(" ")[0] || legitAudit.company,
    };
}