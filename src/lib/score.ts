import type { DomainCheck, EvidenceLabel, JobDetails } from "@/types/audit";

const BASE_SCORE = 65;
const MIN_SCORE = 5;
const MAX_SCORE = 95;
const MAX_SCORE_WITHOUT_CONTACT = 69;
const OLD_DOMAIN_DAYS = 730;
const LOW_RISK_FROM = 70;
const MEDIUM_RISK_FROM = 40;

type ScoreInput = {
    details: JobDetails;
    check: DomainCheck;
    labels: EvidenceLabel[];
    sourceCount: number;
    labelsAvailable: boolean;
};

type ScoreResult = {
    score: number;
    findings: string[];
};

/*
 * DOCU: Turns a score into a risk label
 * @param {number} score - Trust score from 0 to 100
 * @returns {string} - Low Risk from 70, Medium Risk from 40, High Risk below
 */
export function getRisk(score: number): string {
    if (score >= LOW_RISK_FROM) {
        return "Low Risk";
    }

    if (score >= MEDIUM_RISK_FROM) {
        return "Medium Risk";
    }

    return "High Risk";
}

/*
 * DOCU: Builds the trust score from fixed rules over the domain checks and the labeled web sources
 * @param {ScoreInput} input - Job details, domain check, source labels, source count, and whether the labels could be read
 * @returns {ScoreResult} - Score from 5 to 95, at most 69 when the post shows no email or website, and the findings that explain it
 */
export function scoreAudit(input: ScoreInput): ScoreResult {
    const { details, check, labels, sourceCount, labelsAvailable } = input;
    const findings: string[] = [];
    const hasDomainWarnings = check.flags.length > 0;
    let score = BASE_SCORE;

    function count(label: EvidenceLabel): number {
        return labels.filter((item) => item === label).length;
    }

    if (!check.hasContactDetails) {
        findings.push(
            "The post shows no email or website, so the domain checks did not run"
        );
    }

    findings.push(...check.flags);

    if (check.lookalike) {
        score -= 35;
    }

    if (check.isNewDomain) {
        score -= 25;
    }

    if (check.emailIsFree) {
        score -= 20;
    } else if (check.emailMatchesWebsite === false) {
        score -= 10;
    }

    if (check.domainMatchesCompany === false) {
        score -= 10;
    }

    if (!hasDomainWarnings) {
        if (check.emailMatchesWebsite === true) {
            score += 5;
            findings.push("Contact email matches the company website");
        }

        if (check.ageDays !== null && check.ageDays >= OLD_DOMAIN_DAYS) {
            score += 5;
            findings.push(
                `Domain ${check.domain} has been registered for ${Math.floor(check.ageDays / 365)} years`
            );
        }
    }

    if (!details.company) {
        score -= 10;
        findings.push("No company name found in the post");
    } else if (sourceCount === 0) {
        score -= 12;
        findings.push("No public reviews or reports found for this company");
    } else if (!labelsAvailable) {
        findings.push("Web sources were found but could not be analyzed");
    } else {
        const accused = count("company_accused");
        const warnings = count("impersonation_warning") + count("official_notice");
        const negative = count("reviews_negative");
        const positive = count("reviews_positive");

        if (accused > 0) {
            score -= Math.min(50, 30 + (accused - 1) * 10);
            findings.push(
                `${accused} ${accused === 1 ? "source reports" : "sources report"} scam activity by this company`
            );
        }

        if (warnings > 0) {
            findings.push(
                `${warnings} ${warnings === 1 ? "source warns" : "sources warn"} that scammers use this company's name`
            );

            if (hasDomainWarnings) {
                score -= 10;
            }
        }

        if (negative >= 2 && negative > positive) {
            score -= 10;
            findings.push("Employee reviews are mostly negative");
        } else if (
            positive >= 2 &&
            positive > negative &&
            accused === 0 &&
            !hasDomainWarnings
        ) {
            score += 10;
            findings.push("Employee reviews are mostly positive");
        }
    }

    const cap = check.hasContactDetails ? MAX_SCORE : MAX_SCORE_WITHOUT_CONTACT;

    if (score > cap) {
        findings.push(
            "Without an email or website to check, the score stays in the Medium range"
        );
    }

    return {
        score: Math.round(Math.min(cap, Math.max(MIN_SCORE, score))),
        findings,
    };
}