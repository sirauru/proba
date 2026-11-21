import type { Audit } from "@/types/audit";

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
 * DOCU: Builds an audit result from the input text.
 * Returns the scam sample for bank-like or short input, the legit sample otherwise.
 * @param {string} input - Company name and role used to pick the sample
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