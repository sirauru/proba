"use client";

import { useState } from "react";

type ScreenshotPanelProps = {
    hasScreenshot: boolean;
    onScreenshotChange: (value: boolean) => void;
};

/*
 * DOCU: Screenshot tab with a drop zone. Visual placeholder only,
 * a click or drop marks a sample file as ready. Real file reading comes later.
 * @param {boolean} hasScreenshot - True when a screenshot is marked ready
 * @param {Function} onScreenshotChange - Receives true or false
 */
export default function ScreenshotPanel({
    hasScreenshot,
    onScreenshotChange,
}: ScreenshotPanelProps) {
    const [isDragging, setIsDragging] = useState(false);

    function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(true);
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(false);
        onScreenshotChange(true);
    }

    const borderStyle = isDragging
        ? "border-[var(--text)] bg-[var(--surface-2)]"
        : "border-[var(--border)] bg-[var(--surface-2)]/40";
    const readyStyle = hasScreenshot ? "bg-green-50 border-green-200" : "";

    return (
        <div
            onDragOver={handleDragOver}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-[10px] border border-dashed py-10 px-6 text-center transition-colors ${borderStyle} ${readyStyle}`}
        >
            {hasScreenshot ? (
                <div>
                    <div className="text-[13px] font-medium text-green-900">
                        Screenshot ready
                    </div>
                    <div className="text-[12px] text-green-700 mt-1">
                        facebook_group_bdo_hiring.png • 1.2MB
                    </div>
                    <button
                        onClick={() => onScreenshotChange(false)}
                        className="mt-3 text-[12px] font-medium underline text-[var(--text-secondary)]"
                    >
                        Remove
                    </button>
                </div>
            ) : (
                <>
                    <div className="text-[14px] font-medium text-[var(--text)]">
                        Drop screenshot here for private Facebook groups
                    </div>
                    <div className="text-[12px] text-[var(--text-tertiary)] mt-1.5">
                        PNG, JPG up to 10MB. A vision model extracts the text.
                    </div>
                    <button
                        onClick={() => onScreenshotChange(true)}
                        className="mt-4 px-3.5 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)]"
                    >
                        Upload file
                    </button>
                </>
            )}
        </div>
    );
}