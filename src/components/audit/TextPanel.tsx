"use client";

type TextPanelProps = {
    text: string;
    onTextChange: (value: string) => void;
};

/*
 * DOCU: Paste Text tab with a textarea for the full job description
 * @param {string} text - Current textarea value
 * @param {Function} onTextChange - Receives the new textarea value
 */
export default function TextPanel({ text, onTextChange }: TextPanelProps) {
    return (
        <div>
            <label htmlFor="job-text" className="sr-only">
                Job description
            </label>
            <textarea
                id="job-text"
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                placeholder="Paste the full job description, including company name, recruiter contact, requirements..."
                className="w-full h-[148px] p-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[14px] leading-[1.5] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] focus:ring-1 focus:ring-[var(--border-strong)] resize-none"
            />
            <p className="mt-3 text-[11px] text-[var(--text-tertiary)]">
                Company, role, contact email, and domain are extracted
                automatically.
            </p>
        </div>
    );
}