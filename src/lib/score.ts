import { companyTokens, domainName, rootDomain } from "./domainCheck";
import type {
    DomainCheck,
    EvidenceLabel,
    JobDetails,
    RedFlag,
    RedFlagType,
    Source,
} from "@/types/audit";

const BASE_SCORE = 65;
const MIN_SCORE = 5;
const MAX_SCORE = 95;
const MAX_SCORE_NO_CONTACT = 69;
const MAX_SCORE_NO_CONTACT_ESTABLISHED = 79;
const OLD_DOMAIN_DAYS = 730;
const LOW_RISK_FROM = 70;
const MEDIUM_RISK_FROM = 40;
const MIN_PROFILE_PLATFORMS = 2;
const PROFILE_HOSTS = ["indeed.com", "glassdoor.com", "jobstreet.com"];
const MAX_FLAG_PENALTY = 50;
const UNVERIFIED_FACTOR = 0.5;
const FLAG_PENALTY: Record<RedFlagType, number> = {
    upfront_payment: 35,
    personal_info: 15,
    chat_app_only: 10,
    guaranteed_hire: 10,
};
const FLAG_TEXT: Record<RedFlagType, string> = {
    upfront_payment: "The post asks for a payment",
    personal_info: "The post asks for sensitive personal details",
    chat_app_only: "The post sends applicants to a chat app",
    guaranteed_hire: "The post promises a job with no interview",
};

type ScoreInput = {
    details: JobDetails;
    check: DomainCheck;
    labels: EvidenceLabel[];
    sources: Source[];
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
 * DOCU: Finds a source that comes from the company's own website. The domain name must equal a word of the
 * company name or the whole name, so lookalike domains with extra words do not match.
 * @param {Source[]} sources - Web sources found for the company
 * @param {string[]} tokens - Lowercase words of the company name
 * @returns {string} - Registrable domain of the company site, empty when no source comes from it
 */
function findOfficialSite(sources: Source[], tokens: string[]): string {
    if (tokens.length === 0) {
        return "";
    }

    const accepted = new Set([...tokens, tokens.join("")]);

    for (const source of sources) {
        const domain = rootDomain(source.source);

        if (accepted.has(domainName(domain))) {
            return domain;
        }
    }

    return "";
}

/*
 * DOCU: Counts the different company profile sites among the sources, such as Indeed, Glassdoor, and JobStreet
 * @param {Source[]} sources - Web sources found for the company
 * @returns {number} - Number of distinct profile sites
 */
function countProfilePlatforms(sources: Source[]): number {
    const platforms = new Set<string>();

    for (const source of sources) {
        const domain = rootDomain(source.source);

        if (PROFILE_HOSTS.includes(domain)) {
            platforms.add(domain);
        }
    }

    return platforms.size;
}

/*
 * DOCU: Turns the scam signs found in the post into a score penalty and readable findings.
 * Signs read from a screenshot cannot be checked against text, so they count half.
 * @param {RedFlag[]} flags - Scam signs with their quotes
 * @returns {{ penalty: number; findings: string[] }} - Points to subtract, at most 50, and one finding per sign
 */
function applyRedFlags(flags: RedFlag[]): {
    penalty: number;
    findings: string[];
} {
    let penalty = 0;
    const findings = flags.map((flag) => {
        penalty +=
            FLAG_PENALTY[flag.type] * (flag.verified ? 1 : UNVERIFIED_FACTOR);

        const origin = flag.verified ? "" : " (read from the screenshot)";

        return `${FLAG_TEXT[flag.type]}${origin}: "${flag.quote}"`;
    });

    return { penalty: Math.min(MAX_FLAG_PENALTY, penalty), findings };
}

/*
 * DOCU: Builds the trust score from fixed rules over the domain checks and the labeled web sources.
 * A company with its own website and profiles on several review sites counts as established and gets a higher cap
 * when the post shows no contact details.
 * @param {ScoreInput} input - Job details, domain check, source labels, sources, and whether the labels could be read
 * @returns {ScoreResult} - Score from 5 to 95, at most 69 or 79 when the post shows no email or website, and the findings that explain it
 */
export function scoreAudit(input: ScoreInput): ScoreResult {
    const { details, check, labels, sources, labelsAvailable } = input;
    const findings: string[] = [];
    const hasDomainWarnings = check.flags.length > 0;
    const hasPostWarnings = details.redFlags.length > 0;
    let score = BASE_SCORE;
    let established = false;

    function count(label: EvidenceLabel): number {
        return labels.filter((item) => item === label).length;
    }

    if (!check.hasContactDetails) {
        findings.push(
            "The post shows no email or website, so the domain checks did not run"
        );
    }

    findings.push(...check.flags);

    const postFlags = applyRedFlags(details.redFlags);

    findings.push(...postFlags.findings);
    score -= postFlags.penalty;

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

    if (!hasDomainWarnings && !hasPostWarnings) {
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
    } else if (sources.length === 0) {
        score -= 12;
        findings.push("No public reviews or reports found for this company");
    } else if (!labelsAvailable) {
        findings.push("Web sources were found but could not be analyzed");
    } else {
        const accused = count("company_accused");
        const warnings = count("impersonation_warning") + count("official_notice");
        const negative = count("reviews_negative");
        const positive = count("reviews_positive");
        const officialSite = findOfficialSite(
            sources,
            companyTokens(details.company)
        );
        const platforms = countProfilePlatforms(sources);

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

        established =
            officialSite !== "" &&
            platforms >= MIN_PROFILE_PLATFORMS &&
            accused === 0 &&
            !hasDomainWarnings &&
            !hasPostWarnings;

        if (established) {
            score += 10;
            findings.push(
                `${details.company} has its own website (${officialSite}) and profiles on ${platforms} review sites`
            );
        }

        if (negative >= 2 && negative > positive) {
            score -= 10;
            findings.push("Employee reviews are mostly negative");
        } else if (
            positive >= 2 &&
            positive > negative &&
            accused === 0 &&
            !hasDomainWarnings &&
            !hasPostWarnings
        ) {
            score += 10;
            findings.push("Employee reviews are mostly positive");
        }
    }

    let cap = MAX_SCORE;

    if (!check.hasContactDetails) {
        cap = established
            ? MAX_SCORE_NO_CONTACT_ESTABLISHED
            : MAX_SCORE_NO_CONTACT;
    }

    if (score > cap) {
        findings.push(
            established
                ? "The listing itself could not be verified from the post, so the score is capped"
                : "Without an email or website to check, the score stays in the Medium range"
        );
    }

    return {
        score: Math.round(Math.min(cap, Math.max(MIN_SCORE, score))),
        findings,
    };
}