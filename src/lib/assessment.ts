import { companyKeys, domainName, rootDomain } from "./domainCheck";
import type { CompanyStatus, ListingStatus } from "@/types/audit";
import type {
    CareersCheck,
    BoardProfile,
    DomainCheck,
    EvidenceLabel,
    OfficialSiteCheck,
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
const MIN_RELIABLE_REVIEWS = 10;
const COMPANY_SUFFIXES = ["inc", "corp", "co", "ltd", "llc", "group", "global", "ph"];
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
    siteCheck: OfficialSiteCheck;
    sources: Source[];
    labelsAvailable: boolean;
};

type Assessment = {
    label: VerdictLabel;
    findings: Finding[];
    company: CompanyStatus;
    listing: ListingStatus;
};

type CompanyInput = {
    flagged: boolean;
    established: boolean;
    hasOfficialSite: boolean;
    platforms: number;
    hasBoardProfile: boolean;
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
 * DOCU: Finds a source from the company's own website. The domain name must equal a brand name, with or without a suffix such as inc, so hiring-word lookalikes do not match.
 * @param {Source[]} sources - Web sources found for the company
 * @param {string} company - Company name from the post
 * @returns {string} - Registrable domain of the company site, empty when no source comes from it
 */
export function findOfficialSite(sources: Source[], company: string): string {
    const keys = companyKeys(company);

    if (keys.length === 0) {
        return "";
    }

    const accepted = new Set(
        keys.flatMap((key) => [
            key,
            ...COMPANY_SUFFIXES.map((suffix) => `${key}${suffix}`),
        ])
    );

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
 * DOCU: Rates how well the company itself is confirmed
 * @param {CompanyInput} input - Scam reports, established result, official site, review site count, and job site profile
 * @returns {CompanyStatus} - flagged, verified, partial, or unverified
 */
function getCompanyStatus(input: CompanyInput): CompanyStatus {
    if (input.flagged) {
        return "flagged";
    }

    if (input.established) {
        return "verified";
    }

    if (input.hasOfficialSite || input.platforms > 0 || input.hasBoardProfile) {
        return "partial";
    }

    return "unverified";
}

/*
 * DOCU: Rates how well this specific listing is confirmed
 * @param {boolean} hasWarnings - True when the post or domain checks show warning signs
 * @param {boolean} onOfficialSite - True when the company site mentions the role
 * @returns {ListingStatus} - warning, found, or not_confirmed
 */
function getListingStatus(
    hasWarnings: boolean,
    onOfficialSite: boolean
): ListingStatus {
    if (hasWarnings) {
        return "warning";
    }

    return onOfficialSite ? "found" : "not_confirmed";
}

/*
 * DOCU: Writes the job site rating as one finding, with a note when the review count is small or unknown
 * @param {BoardProfile} profile - Rating and review count shown by the job site
 * @returns {string} - Readable rating line
 */
function describeBoardRating(profile: BoardProfile): string {
    const { rating, reviewCount } = profile;
    const count =
        reviewCount === null
            ? ""
            : ` (${reviewCount} ${reviewCount === 1 ? "review" : "reviews"})`;
    let text = `Rated ${rating.toFixed(1)} out of 5 on the job site${count}.`;

    if (reviewCount === null) {
        text += " The number of reviews is not shown.";
    } else if (reviewCount < MIN_RELIABLE_REVIEWS) {
        text += " Too few reviews to rely on.";
    }

    return text;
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
    const {
        details,
        check,
        labels,
        careers,
        siteCheck,
        sources,
        labelsAvailable,
    } = input;
    const siteIsOld =
        siteCheck.ageDays !== null && siteCheck.ageDays >= OLD_DOMAIN_DAYS;
    const findings: Finding[] = [];
    const hasDomainWarnings = check.flags.length > 0;
    const hasPostWarnings = details.redFlags.length > 0;
    let accused = 0;
    let established = false;
    let hasOfficialSite = false;
    let platformCount = 0;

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

    if (details.isAgency) {
        add(
            "unverified",
            "This looks like a staffing or recruitment agency. The company you would work for may not be named in the post, so ask who the client is."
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

    const profile = details.boardProfile;

    if (profile) {
        add("reputation", describeBoardRating(profile));
    }

    if (siteIsOld && !hasDomainWarnings && !hasPostWarnings) {
        add(
            "verified",
            `Company site ${siteCheck.domain} has been registered for ${Math.floor((siteCheck.ageDays ?? 0) / 365)} years`
        );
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
        const officialSite = findOfficialSite(sources, details.company);
        const platforms = countProfilePlatforms(sources);

        hasOfficialSite = officialSite !== "";
        platformCount = platforms;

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
            (platforms >= MIN_PROFILE_PLATFORMS ||
                (platforms >= 1 && siteIsOld)) &&
            accused === 0 &&
            !hasDomainWarnings &&
            !hasPostWarnings;

        if (established) {
            add(
                "verified",
                `${details.company} has its own website (${officialSite}) and profiles on ${platforms} review sites`
            );
        }

        if (!profile && negative >= 2 && negative > positive) {
            add("reputation", "Employee reviews are mostly negative");
        } else if (!profile && positive >= 2 && positive > negative) {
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

    const company = getCompanyStatus({
        flagged: accused > 0 || check.lookalike,
        established,
        hasOfficialSite,
        platforms: platformCount,
        hasBoardProfile: details.boardProfile !== null,
    });
    const listing = getListingStatus(
        hasDomainWarnings || hasPostWarnings,
        careers.status === "found"
    );

    return { label, findings, company, listing };
}