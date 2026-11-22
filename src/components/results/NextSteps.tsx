type NextStepsProps = {
    risk: string;
};

const ADVICE: Record<string, string> = {
    "High Risk":
        "Do not send money, ID numbers, or personal documents. Report the post on the platform where it appeared. Verify the job only through the company's official website or phone number.",
    "Medium Risk":
        "Verify the company on its official website before sharing documents. Check the poster's profile on the platform. Legitimate employers do not ask for fees to apply.",
    "Low Risk":
        "No major warning signs were found. Still confirm the job on the company's official careers page. Legitimate employers do not ask for fees to apply.",
};

/*
 * DOCU: Advice card under the sidebar, with text that matches the risk level
 * @param {string} risk - Risk label, High Risk, Medium Risk, or Low Risk
 */
export default function NextSteps({ risk }: NextStepsProps) {
    return (
        <aside className="mt-4 border border-[var(--border)] rounded-[12px] bg-[var(--surface)] p-4">
            <h2 className="text-[12px] font-medium text-[var(--text)]">
                What happens next?
            </h2>
            <p className="mt-2 text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                {ADVICE[risk] ?? ADVICE["Medium Risk"]}
            </p>
        </aside>
    );
}