"use client";

import { useRef } from "react";
import BlockedNotice from "./BlockedNotice";
import { isBlockedUrl } from "@/lib/blockedPlatforms";

type UrlPanelProps = {
    url: string;
    isBlocked: boolean;
    onUrlChange: (value: string) => void;
    onPasteText: () => void;
    onUploadScreenshot: () => void;
    onSubmit: () => void;
};

/*
 * DOCU: Job URL tab with paste button, quick links, and the blocked platform notice
 * @param {string} url - Current input value
 * @param {boolean} isBlocked - True when the API reported a blocked platform
 * @param {Function} onUrlChange - Receives the new input value
 * @param {Function} onPasteText - Switches the form to the Paste Text tab
 * @param {Function} onUploadScreenshot - Switches the form to the Screenshot tab
 * @param {Function} onSubmit - Starts the audit when Enter is pressed
 */
export default function UrlPanel({
    url,
    isBlocked,
    onUrlChange,
    onPasteText,
    onUploadScreenshot,
    onSubmit,
}: UrlPanelProps) {
    const showNotice = isBlocked || isBlockedUrl(url);
    const inputRef = useRef<HTMLInputElement>(null);

    async function handlePaste() {
        try {
            const clipboardText = await navigator.clipboard?.readText?.();

            if (clipboardText) {
                onUrlChange(clipboardText);
                inputRef.current?.focus();
            }
        } catch {
            return;
        }
    }

    return (
        <div className="space-y-4">
            <div className="relative">
                <label htmlFor="job-url" className="sr-only">
                    Job URL
                </label>
                <input
                    id="job-url"
                    ref={inputRef}
                    value={url}
                    onChange={(event) => onUrlChange(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                            event.preventDefault();
                            onSubmit();
                        }
                    }}
                    placeholder="https://www.linkedin.com/jobs/view/..."
                    className="w-full h-[44px] px-4 pr-[72px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-[14px] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)] focus:ring-1 focus:ring-[var(--border-strong)]"
                />
                <button
                    onClick={handlePaste}
                    className="absolute right-1.5 top-1.5 h-[32px] px-3 rounded-[8px] bg-[var(--surface-2)] border border-[var(--border)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
                >
                    Paste
                </button>
            </div>
            <BlockedNotice
                show={showNotice}
                onPasteText={onPasteText}
                onUploadScreenshot={onUploadScreenshot}
            />
        </div>
    );
}