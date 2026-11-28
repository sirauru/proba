import { Fragment } from "react";
import type { DomainCheck, JobDetails } from "@/types/audit";
import StatusBadge from "./StatusBadge";

type Badge = {
    status: "verified" | "mismatch";
    text: string;
};

type Row = {
    label: string;
    value: string;
    emphasis?: boolean;
    badge?: Badge;
};

type DomainMismatchTableProps = {
    details: JobDetails;
    check: DomainCheck;
};

/*
 * DOCU: Writes the assessment line from the check result
 * @param {DomainCheck} check - Domain check result
 * @returns {string} - One sentence for the Assessment row
 */
function getAssessment(check: DomainCheck): string {
    if (check.flags.length > 0) {
        return "Warning signs found in the domain and email checks.";
    }

    if (!check.hasContactDetails) {
        return "The post shows no email or website. Check the poster's profile on the platform.";
    }

    if (check.domain && check.ageDays === null) {
        return "The domain was found, but its registration date was not available, so its age could not be judged. This does not mean the domain is safe.";
    }

    return "No warning signs found in the domain and email checks. This is not proof that the post is safe.";
}

const NOT_FOUND = "Not found in post";
const NOT_AVAILABLE = "Not available";
const labelCell =
    "px-4 py-3 bg-[var(--surface-2)]/60 text-[var(--text-tertiary)] border-r border-[var(--border)]";

/*
 * DOCU: Picks the badge for the checked domain from the company name comparison
 * @param {DomainCheck} check - Domain check result
 * @returns {Badge | undefined} - Badge, or undefined when no comparison was possible
 */
function getDomainBadge(check: DomainCheck): Badge | undefined {
    if (check.lookalike) {
        return { status: "mismatch", text: "Lookalike of company name" };
    }

    if (check.domainMatchesCompany === true) {
        return { status: "verified", text: "Matches company" };
    }

    if (check.domainMatchesCompany === false) {
        return { status: "mismatch", text: "Does not match company" };
    }

    return undefined;
}

/*
 * DOCU: Picks the badge for the domain age
 * @param {DomainCheck} check - Domain check result
 * @returns {Badge | undefined} - Badge, or undefined when the registration date is unknown
 */
function getAgeBadge(check: DomainCheck): Badge | undefined {
    if (check.isNewDomain) {
        return { status: "mismatch", text: "New domain" };
    }

    if (check.ageDays !== null) {
        return { status: "verified", text: "Older than 90 days" };
    }

    return undefined;
}

/*
 * DOCU: Picks the badge for the contact email
 * @param {DomainCheck} check - Domain check result
 * @param {string} email - Contact email found in the post
 * @returns {Badge | undefined} - Badge, or undefined when there is no email or nothing to compare
 */
function getEmailBadge(check: DomainCheck, email: string): Badge | undefined {
    if (!email) {
        return undefined;
    }

    if (check.emailIsFree) {
        return { status: "mismatch", text: "Free provider" };
    }

    if (check.emailMatchesWebsite === true) {
        return { status: "verified", text: "Matches website" };
    }

    if (check.emailMatchesWebsite === false) {
        return { status: "mismatch", text: "Different domain" };
    }

    return undefined;
}

/*
 * DOCU: Table of the domain and contact email checks for the job post
 * @param {JobDetails} details - Company, email, and website found in the post
 * @param {DomainCheck} check - Domain check result with its flags
 */
export default function DomainMismatchTable({
    details,
    check,
}: DomainMismatchTableProps) {
    const registered =
        check.registered || (check.domain ? NOT_AVAILABLE : NOT_FOUND);

    const rows: Row[] = [
        {
            label: "Claimed Company",
            value: details.company || NOT_FOUND,
            emphasis: true,
        },
        {
            label: "Domain Checked",
            value: check.domain || NOT_FOUND,
            emphasis: true,
            badge: getDomainBadge(check),
        },
        {
            label: "Registered",
            value: registered,
            badge: getAgeBadge(check),
        },
        {
            label: "Contact Email",
            value: details.email || NOT_FOUND,
            emphasis: true,
            badge: getEmailBadge(check, details.email),
        },
        {
            label: "Assessment",
            value: getAssessment(check),
        },
    ];

    const rowCells = rows.map((row) => {
        const isMissing = row.value === NOT_FOUND || row.value === NOT_AVAILABLE;
        let valueStyle = "text-[var(--text)]";

        if (isMissing) {
            valueStyle = "text-[var(--text-tertiary)]";
        } else if (row.emphasis) {
            valueStyle = "font-medium text-[var(--text)]";
        }

        return (
            <Fragment key={row.label}>
                <dt className={labelCell}>{row.label}</dt>
                <dd className={`px-4 py-3 min-w-0 break-words ${valueStyle}`}>
                    {row.value}
                    {row.badge && (
                        <>
                            {" "}
                            <StatusBadge
                                status={row.badge.status}
                                label={row.badge.text}
                            />
                        </>
                    )}
                </dd>
            </Fragment>
        );
    });

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                Domain Age & Email Mismatch Detector
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[560px]">
                Checks the website and contact email found in the post: whether
                the domain matches the company, how old it is, and whether the
                email comes from a free provider.
            </p>
            <div className="mt-6 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] overflow-hidden">
                <dl className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] text-[13px] divide-y divide-[var(--border)]">
                    {rowCells}
                </dl>
            </div>
        </section>
    );
}