import { companyTokens, domainName, rootDomain } from "./domainCheck";
import type {
    CareersCheck,
    DomainCheck,
    EvidenceLabel,
    Finding,
    FindingKind,
    JobDetails,
    RedFlag,
    RedFlagType,
    Source,
    VerdictLabel,
} from "@/types/audit";

const OLD_DOMAIN_DAYS = 730;
const MIN_PROFILE_PLATFORMS = 2;
const PROFILE_HOSTS = ["indeed.com", "glassdoor.com", "jobstreet.com"];
const FLAG_TEXT: Record<RedFlagType, string> = {
    upfront_payment: "The post asks for a payment",
    personal_info: "The post asks for sensitive personal details",
    chat_app_only: "The post sends applicants to a chat app",
    guaranteed_hire: "The post promises a job with no interview",
};

type AssessInput = {
    details: JobDetails;
    check: DomainCheck;
    labels: EvidenceLabel[];
    careers: CareersCheck;
    sources: Source[];
    labelsAvailable: boolean;
};

type Assessment = {
    label: VerdictLabel;
    findings: Finding[];
};

type LabelInput = {
    details: JobDetails;
    check: DomainCheck;
    sources: Source[];
    labelsAvailable: boolean;
    accused: number;
    established: boolean;
};

/*
 * DOCU: Finds a source that comes from the company's own website. The domain name must equal a word of the
 * company name or the whole name, so lookalike domains with extra words do not match.
 * @param {Source[]} sources - Web sources found for the company
 * @param {string[]} tokens - Lowercase words of the company name
 * @returns {string} - Registrable domain of the company site, empty when no source comes from it
 */
export function findOfficialSite(sources: Source[], tokens: string[]): string {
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
 * DOCU: Writes one readable finding for each scam sign found in the post, with its quote.
 * Signs read from a screenshot say so, since their quotes could not be checked against text.
 * @param {RedFlag[]} flags - Scam signs with their quotes
 * @returns {string[]} - One finding per sign
 */
function describeRedFlags(flags: RedFlag[]): string[] {
    return flags.map((flag) => {
        const origin = flag.verified ? "" : " (read from the screenshot)";

        return `${FLAG_TEXT[flag.type]}${origin}: "${flag.quote}"`;
    });
}

/*
 * DOCU: Picks the verdict label from fixed rules. Only strong evidence gives Likely scam.
 * Reviews and a thin online presence never change the label.
 * @param {LabelInput} input - Job details, domain check, sources, whether sources were analyzed, accusation count, and the established company result
 * @returns {VerdictLabel} - LIKELY_SCAM, SUSPICIOUS, LIKELY_LEGITIMATE, or UNVERIFIED
 */
function determineLabel(input: LabelInput): VerdictLabel {
    const { details, check, sources, labelsAvailable, accused, established } =
        input;
    const flags = details.redFlags;
    const hasFlag = (type: RedFlagType) => flags.some((flag) => flag.type === type);
    const verifiedPayment = flags.some(
        (flag) => flag.type === "upfront_payment" && flag.verified
    );
    const strongCombo =
        flags.length >= 3 || (hasFlag("personal_info") && flags.length >= 2);
    const lookalikePlus =
        check.lookalike &&
        (check.emailIsFree || check.isNewDomain || flags.length > 0);

    if (verifiedPayment || strongCombo || lookalikePlus || accused >= 2) {
        return "LIKELY_SCAM";
    }

    if (check.flags.length > 0 || flags.length > 0 || accused === 1) {
        return "SUSPICIOUS";
    }

    const ownDomainVerified =
        labelsAvailable &&
        sources.length > 0 &&
        check.emailMatchesWebsite === true &&
        check.domainMatchesCompany === true &&
        check.ageDays !== null &&
        check.ageDays >= OLD_DOMAIN_DAYS;

    return established || ownDomainVerified
        ? "LIKELY_LEGITIMATE"
        : "UNVERIFIED";
}

/*
 * DOCU: Builds the verdict label and the findings from fixed rules over the post, the domain checks, and the labeled web sources.
 * Findings are grouped by kind: verified facts, warning signs, things that could not be verified, and workplace reputation.
 * @param {AssessInput} input - Job details, domain check, source labels, careers check, sources, and whether the labels could be read
 * @returns {Assessment} - Verdict label and the findings that explain it
 */
export function assessAudit(input: AssessInput): Assessment {
    const { details, check, labels, careers, sources, labelsAvailable } =
        input;
    const findings: Finding[] = [];
    const hasDomainWarnings = check.flags.length > 0;
    const hasPostWarnings = details.redFlags.length > 0;
    let accused = 0;
    let established = false;

    function add(kind: FindingKind, text: string) {
        findings.push({ kind, text });
    }

    function count(label: EvidenceLabel): number {
        return labels.filter((item) => item === label).length;
    }

    if (!check.hasContactDetails) {
        add(
            "unverified",
            "The post shows no email or website, so the domain checks did not run"
        );
    }

    check.flags.forEach((flag) => add("warning", flag));
    describeRedFlags(details.redFlags).forEach((text) => add("warning", text));

    if (!hasDomainWarnings && !hasPostWarnings) {
        if (check.emailMatchesWebsite === true) {
            add("verified", "Contact email matches the company website");
        }

        if (check.ageDays !== null && check.ageDays >= OLD_DOMAIN_DAYS) {
            add(
                "verified",
                `Domain ${check.domain} has been registered for ${Math.floor(check.ageDays / 365)} years`
            );
        }
    }

    if (!details.company) {
        add("unverified", "No company name found in the post");
    } else if (sources.length === 0) {
        add("unverified", "No public reviews or reports found for this company");
    } else if (!labelsAvailable) {
        add("unverified", "Web sources were found but could not be analyzed");
    } else {
        accused = count("company_accused");

        const warnings = count("impersonation_warning") + count("official_notice");
        const negative = count("reviews_negative");
        const positive = count("reviews_positive");
        const officialSite = findOfficialSite(
            sources,
            companyTokens(details.company)
        );
        const platforms = countProfilePlatforms(sources);

        if (accused > 0) {
            add(
                "warning",
                `${accused} ${accused === 1 ? "source reports" : "sources report"} scam activity by this company`
            );
        }

        if (warnings > 0) {
            add(
                "warning",
                `${warnings} ${warnings === 1 ? "source warns" : "sources warn"} that scammers use this company's name`
            );
        }

        established =
            officialSite !== "" &&
            platforms >= MIN_PROFILE_PLATFORMS &&
            accused === 0 &&
            !hasDomainWarnings &&
            !hasPostWarnings;

        if (established) {
            add(
                "verified",
                `${details.company} has its own website (${officialSite}) and profiles on ${platforms} review sites`
            );
        }

        if (negative >= 2 && negative > positive) {
            add("reputation", "Employee reviews are mostly negative");
        } else if (positive >= 2 && positive > negative) {
            add("reputation", "Employee reviews are mostly positive");
        }
    }

    const label = determineLabel({
        details,
        check,
        sources,
        labelsAvailable,
        accused,
        established,
    });

    if (careers.status === "found") {
        if (!hasDomainWarnings && !hasPostWarnings) {
            add(
                "verified",
                `A page on the company's own site mentions this role: ${careers.url}`
            );
        }
    } else if (careers.status === "not_found") {
        add(
            "unverified",
            "No page on the company's own site mentioned this role, though careers pages are often missing from search"
        );
    } else if (label === "LIKELY_LEGITIMATE" && !check.hasContactDetails) {
        add("unverified", "The listing itself could not be verified from the post");
    }

    return { label, findings };
}