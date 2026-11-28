const steps = [
    { label: "Extracted", sub: "Company, role, domain" },
    { label: "Domain Check", sub: "Registration age, email match" },
    { label: "Web Search", sub: "Scam reports, reviews" },
    { label: "Review Synthesis", sub: "Verdict" },
];

export default function PipelineSteps() {
    const stepItems = steps.map((step, index) => (
        <li key={step.label} className="border-t border-[var(--border)] pt-4">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 shrink-0 rounded-full bg-[var(--black)] text-white flex items-center justify-center text-[11px] font-medium">
                    {index + 1}
                </div>
                <div className="text-[13px] font-medium text-[var(--text)]">
                    {step.label}
                </div>
            </div>
            <div className="mt-1 ml-8 text-[11px] text-[var(--text-tertiary)]">
                {step.sub}
            </div>
        </li>
    ));

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[14px] font-medium text-[var(--text)]">
                Investigation pipeline
            </h2>
            <ol className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-6">
                {stepItems}
            </ol>
        </section>
    );
}