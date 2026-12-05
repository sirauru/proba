export type AuditStatus =
    | "idle"
    | "extracting"
    | "checking"
    | "scanning"
    | "synthesizing"
    | "done";

export type SourceKind = "official" | "profile" | "other";

export type Source = {
    title: string;
    url: string;
    source: string;
    snippet: string;
    kind?: SourceKind;
};

export type AuditRecord = {
    id: string;
    value: {
        company: string;
        role: string;
        score: number;
        created_at: string;
    };
};

export type LimitStatus = {
  visitorLeft: number;
  visitorLimit: number;
  siteLeft: number;
  siteLimit: number;
  resetAt: number;
};

export type AuditMode = "url" | "text" | "screenshot";

export type AuditRequest = {
    mode: AuditMode;
    input: string;
    links?: string[];
};

export type AuditErrorCode =
    | "INVALID_INPUT"
    | "INVALID_URL"
    | "BLOCKED"
    | "FETCH_FAILED"
    | "NO_JOB_FOUND"
    | "AI_FAILED"
    | "RATE_LIMITED"
    | "CANCELLED"
    | "NOT_A_POST";

export type RedFlagType =
    | "upfront_payment"
    | "personal_info"
    | "chat_app_only"
    | "guaranteed_hire";

export type RedFlag = {
    type: RedFlagType;
    quote: string;
    verified: boolean;
};

export type BoardProfile = {
    rating: number;
    reviewCount: number | null;
};

export type JobFacts = {
    location: string;
    setup: string;
    employment: string;
    salary: string;
    posted: string;
    verified: boolean;
};

export type JobDetails = {
    company: string;
    role: string;
    email: string;
    website: string;
    redFlags: RedFlag[];
    boardProfile: BoardProfile | null;
    facts: JobFacts;
    isAgency: boolean;
    listedOn: string;
    linksBoard: string;
};

export type DomainCheck = {
    domain: string;
    registered: string;
    ageDays: number | null;
    isNewDomain: boolean;
    emailDomain: string;
    emailIsFree: boolean;
    emailMatchesWebsite: boolean | null;
    domainMatchesCompany: boolean | null;
    lookalike: boolean;
    flags: string[];
    hasContactDetails: boolean;
};

export type EvidenceLabel =
    | "company_accused"
    | "impersonation_warning"
    | "official_notice"
    | "reviews_positive"
    | "reviews_negative"
    | "neutral";

export type VerdictLabel =
    | "LIKELY_LEGITIMATE"
    | "SUSPICIOUS"
    | "LIKELY_SCAM"
    | "UNVERIFIED";

export type FindingKind =
    | "verified"
    | "warning"
    | "unverified"
    | "reputation";

export type Finding = {
    kind: FindingKind;
    text: string;
};

export type OfficialSiteCheck = {
    domain: string;
    registered: string;
    ageDays: number | null;
};

export type CareersStatus = "found" | "not_found" | "skipped";

export type CareersCheck = {
    status: CareersStatus;
    url: string;
};

export type CompanyStatus = "verified" | "partial" | "unverified" | "flagged";

export type ListingStatus = "found" | "listed" | "not_confirmed" | "warning";

export type Verdict = {
    label: VerdictLabel;
    company: CompanyStatus;
    listing: ListingStatus;
    findings: Finding[];
    summary: string;
    analyzed: boolean;
};

export type AuditResponse = {
    sources: Source[];
    details: JobDetails;
    domainCheck: DomainCheck;
    careers: CareersCheck;
    siteCheck: OfficialSiteCheck;
    verdict: Verdict;
};

export type Screenshot = {
    dataUrl: string;
    name: string;
    sizeKb: number;
};

export type AuditEvent =
    | { type: "stage"; stage: AuditStatus }
    | { type: "detail"; step: number; text: string }
    | { type: "result"; data: AuditResponse }
    | { type: "error"; error: string; code?: AuditErrorCode };