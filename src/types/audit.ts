export type AuditStatus =
    | "idle"
    | "extracting"
    | "checking"
    | "scanning"
    | "synthesizing"
    | "done";

export type Audit = {
    company: string;
    role: string;
    domain: string;
    email: string;
    actualDomain: string;
    registered: string;
    score: number;
    risk: string;
    mismatch: boolean;
};

export type Source = {
    title: string;
    url: string;
    source: string;
    snippet: string;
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

export type AuditMode = "url" | "text" | "screenshot";

export type AuditRequest = {
    mode: AuditMode;
    input: string;
};

export type AuditErrorCode =
    | "INVALID_INPUT"
    | "INVALID_URL"
    | "BLOCKED"
    | "FETCH_FAILED"
    | "NO_JOB_FOUND"
    | "AI_FAILED";

export type JobDetails = {
    company: string;
    role: string;
    email: string;
    website: string;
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

export type Verdict = {
    score: number;
    risk: string;
    findings: string[];
    summary: string;
};

export type AuditResponse = {
    audit: Audit;
    sources: Source[];
    details: JobDetails;
    domainCheck: DomainCheck;
    verdict: Verdict;
};

export type Screenshot = {
    dataUrl: string;
    name: string;
    sizeKb: number;
};