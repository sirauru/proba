import { Fragment } from "react";
import type { Audit } from "@/types/audit";
import StatusBadge from "./StatusBadge";

type Row = {
    label: string;
    valueStyle: string;
    value: string;
    badge?: { status: "verified" | "mismatch"; text: string };
};

const labelCell =
    "px-4 py-3 bg-[var(--surface-2)]/60 text-[var(--text-tertiary)] border-r border-[var(--border)]";

/*
 * DOCU: Key and value table comparing the official domain with the posted domain and email
 * @param {object} audit - Audit result with company, domain, email, actualDomain, and registered
 */
export default function DomainMismatchTable({ audit }: { audit: Audit }) {
    const { company, domain, email, actualDomain, registered } = audit;

    const rows: Row[] = [
        {
            label: "Claimed Company",
            valueStyle: "font-medium text-[var(--text)]",
            value: company,
        },
        {
            label: "Official Domain",
            valueStyle: "font-medium text-[var(--text)]",
            value: domain,
            badge: { status: "verified", text: "Verified" },
        },
        {
            label: "Posted Domain",
            valueStyle: "font-medium text-red-700",
            value: actualDomain,
            badge: { status: "mismatch", text: "Mismatch" },
        },
        {
            label: "Registered",
            valueStyle: "text-[var(--text)]",
            value: registered,
        },
        {
            label: "Contact Email",
            valueStyle: "text-[var(--text)]",
            value: email,
            badge: { status: "mismatch", text: "Mismatch" },
        },
        {
            label: "Assessment",
            valueStyle: "text-[var(--text)]",
            value: "Impersonation risk. Legitimate banks never recruit via Gmail or newly registered domains.",
        },
    ];

    const rowCells = rows.map((row) => (
        <Fragment key={row.label}>
            <dt className={labelCell}>{row.label}</dt>
            <dd className={`px-4 py-3 ${row.valueStyle}`}>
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
    ));

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                Domain Age & Email Mismatch Detector
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[560px]">
                Claims to be {company} but contact is {email}, domain{" "}
                {actualDomain} registered {registered}. Official domain is{" "}
                {domain} since 1998. This is a common impersonation pattern.
            </p>
            <div className="mt-6 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] overflow-hidden">
                <dl className="grid grid-cols-[140px_1fr] sm:grid-cols-[160px_1fr] text-[13px] divide-y divide-[var(--border)]">
                    {rowCells}
                </dl>
            </div>
        </section>
    );
}