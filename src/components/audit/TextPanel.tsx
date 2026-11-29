"use client";

import { extractLinks } from "@/lib/clipboard";

type TextPanelProps = {
    text: string;
    linkCount: number;
    onTextChange: (value: string) => void;
    onLinksPasted: (links: string[]) => void;
    onSubmit: () => void;
};

/*
 * DOCU: Paste Text tab with a textarea for the full job description
 * @param {string} text - Current textarea value
 * @param {number} linkCount - Number of links captured from copied page data
 * @param {Function} onTextChange - Receives the new textarea value
 * @param {Function} onLinksPasted - Receives the links found in pasted page data
 * @param {Function} onSubmit - Starts the audit when Enter is pressed, Shift+Enter adds a new line
 */
export default function TextPanel({
    text,
    linkCount,
    onTextChange,
    onLinksPasted,
    onSubmit,
}: TextPanelProps) {
    function handlePaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
        const links = extractLinks(event.clipboardData.getData("text/html"));

        if (links.length > 0) {
            onLinksPasted(links);
        }
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
        const isSubmit =
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing;

        if (isSubmit) {
            event.preventDefault();
            onSubmit();
        }
    }
    return (
        <div>
            <label htmlFor="job-text" className="sr-only">
                Job description
            </label>
            <textarea
                id="job-text"
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                onPaste={handlePaste}
                onKeyDown={handleKeyDown}
                placeholder="Paste the full job description, including company name, recruiter contact, requirements..."
                className="w-full h-[148px] p-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[14px] leading-[1.5] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] focus:ring-1 focus:ring-[var(--border-strong)] resize-none"
            />
            {linkCount > 0 && (
                <p className="mt-2 text-[11px] text-[var(--text-tertiary)]">
                    {linkCount} {linkCount === 1 ? "link" : "links"} captured
                    from the copied page. Only the addresses are used.
                </p>
            )}
        </div>
    );
}