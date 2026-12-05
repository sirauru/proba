import type {
  DomainCheck,
  JobDetails,
  OfficialSiteCheck,
} from "@/types/audit";
import InfoTable, { type InfoBadge, type InfoRow } from "./InfoTable";

type DomainMismatchTableProps = {
  details: JobDetails;
  check: DomainCheck;
  siteCheck: OfficialSiteCheck;
};

const NOT_FOUND = "Not found in post";
const NOT_AVAILABLE = "Not available";

/*
 * DOCU: Writes the assessment line from the check result
 * @param {DomainCheck} check - Domain check result
 * @param {OfficialSiteCheck} siteCheck - Company site found online, empty when the post gave a domain
 * @returns {string} - One sentence for the Assessment row
 */
function getAssessment(
  check: DomainCheck,
  siteCheck: OfficialSiteCheck,
): string {
  if (check.flags.length > 0) {
    return "Warning signs found in the domain and email checks.";
  }

  if (!check.hasContactDetails) {
    return siteCheck.domain
      ? `The post shows no email or website, so the company's site found online, ${siteCheck.domain}, was checked instead.`
      : "The post shows no email or website. Check the poster's profile on the platform.";
  }

  if (check.domain && check.ageDays === null) {
    return "The domain was found, but its registration date was not available, so its age could not be judged. This does not mean the domain is safe.";
  }

  return "No warning signs found in the domain and email checks. This is not proof that the post is safe.";
}

/*
 * DOCU: Picks the badge for the checked domain from the company name comparison
 * @param {DomainCheck} check - Domain check result
 * @returns {InfoBadge | undefined} - Badge, or undefined when no comparison was possible
 */
function getDomainBadge(check: DomainCheck): InfoBadge | undefined {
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
 * DOCU: Picks the badge for a domain age
 * @param {boolean} isNew - True when the domain is under 90 days old
 * @param {number | null} ageDays - Age in days, null when the date is unknown
 * @returns {InfoBadge | undefined} - Badge, or undefined when the registration date is unknown
 */
function getAgeBadge(
  isNew: boolean,
  ageDays: number | null,
): InfoBadge | undefined {
  if (isNew) {
    return { status: "mismatch", text: "New domain" };
  }

  if (ageDays !== null) {
    return { status: "verified", text: "Older than 90 days" };
  }

  return undefined;
}

/*
 * DOCU: Picks the badge for the contact email
 * @param {DomainCheck} check - Domain check result
 * @param {string} email - Contact email found in the post
 * @returns {InfoBadge | undefined} - Badge, or undefined when there is no email or nothing to compare
 */
function getEmailBadge(
  check: DomainCheck,
  email: string,
): InfoBadge | undefined {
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
 * @param {OfficialSiteCheck} siteCheck - Company site found online, empty when the post gave a domain
 */
export default function DomainMismatchTable({
  details,
  check,
  siteCheck,
}: DomainMismatchTableProps) {
  const rows: InfoRow[] = [
    {
      label: "Claimed Company",
      value: details.company || NOT_FOUND,
      emphasis: true,
      muted: !details.company,
    },
    {
      label: "Domain Checked",
      value: check.domain || NOT_FOUND,
      emphasis: true,
      muted: !check.domain,
      badge: getDomainBadge(check),
    },
    {
      label: "Registered",
      value: check.registered || (check.domain ? NOT_AVAILABLE : NOT_FOUND),
      muted: !check.registered,
      badge: getAgeBadge(check.isNewDomain, check.ageDays),
    },
  ];

  if (!check.domain && siteCheck.domain) {
    rows.push(
      {
        label: "Company Site (found online)",
        value: siteCheck.domain,
        emphasis: true,
      },
      {
        label: "Site Registered",
        value: siteCheck.registered || NOT_AVAILABLE,
        muted: !siteCheck.registered,
        badge: getAgeBadge(
          siteCheck.ageDays !== null && siteCheck.ageDays < 90,
          siteCheck.ageDays,
        ),
      },
    );
  }

  rows.push(
    {
      label: "Contact Email",
      value: details.email || NOT_FOUND,
      emphasis: true,
      muted: !details.email,
      badge: getEmailBadge(check, details.email),
    },
    {
      label: "Assessment",
      value: getAssessment(check, siteCheck),
    },
  );

  return (
    <section className="mt-12 border-t border-[var(--border)] pt-10">
      <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
        Domain Age & Email Mismatch Detector
      </h2>
      <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[560px]">
        Checks the website and contact email found in the post: whether the
        domain matches the company, how old it is, and whether the email comes
        from a free provider.
      </p>
      <InfoTable rows={rows} />
    </section>
  );
}