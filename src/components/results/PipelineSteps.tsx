const steps = [
    { label: "Extracted", sub: "Company, role, domain" },
    { label: "Domain Check", sub: "WHOIS, age, SSL" },
    { label: "Web Discussions", sub: "Reddit, Indeed" },
    { label: "Review Synthesis", sub: "Score 0-100" },
];

export default function PipelineSteps() {
    const stepItems = steps.map((step, index) => (
        <li key={step.label} className="flex items-center">
            <div className="min-w-[140px]">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-[var(--black)] text-white flex items-center justify-center text-[11px] font-medium">
                        {index + 1}
                    </div>
                    <div className="text-[13px] font-medium text-[var(--text)]">
                        {step.label}
                    </div>
                </div>
                <div className="mt-1 ml-8 text-[11px] text-[var(--text-tertiary)]">
                    {step.sub}
                </div>
            </div>
            {index < steps.length - 1 && (
                <div className="w-12 sm:w-16 h-px bg-[var(--border)] mx-2 sm:mx-4 shrink-0"></div>
            )}
        </li>
    ));

    return (
        <section className="mt-12 border-t border-[var(--border)] pt-10">
            <h2 className="text-[14px] font-medium text-[var(--text)]">
                Investigation pipeline
            </h2>
            <ol className="mt-6 flex items-center gap-0 overflow-x-auto pb-2">
                {stepItems}
            </ol>
        </section>
    );
}