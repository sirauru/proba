"use client";

import { useRef, useState } from "react";
import { IMAGE_ACCEPT, prepareScreenshot } from "@/lib/image";
import type { Screenshot } from "@/types/audit";

type ScreenshotPanelProps = {
    screenshot: Screenshot | null;
    onScreenshotChange: (value: Screenshot | null) => void;
};

/*
 * DOCU: Screenshot tab with a file picker, a drop zone, and a preview. Large images are shrunk in the browser.
 * @param {Screenshot | null} screenshot - Prepared screenshot, null when none
 * @param {Function} onScreenshotChange - Receives the prepared screenshot, or null to clear it
 */
export default function ScreenshotPanel({
    screenshot,
    onScreenshotChange,
}: ScreenshotPanelProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [message, setMessage] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    async function handleFile(file: File | undefined) {
        if (!file) {
            return;
        }

        setMessage("");
        setIsProcessing(true);

        try {
            onScreenshotChange(await prepareScreenshot(file));
        } catch (caught) {
            setMessage(
                caught instanceof Error
                    ? caught.message
                    : "The image could not be read."
            );
        } finally {
            setIsProcessing(false);
        }
    }

    function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
        handleFile(event.target.files?.[0]);
        event.target.value = "";
    }

    function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(true);
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(false);
        handleFile(event.dataTransfer.files[0]);
    }

    const zoneStyle = isDragging
        ? "border-[var(--text)] bg-[var(--surface-2)]"
        : "border-[var(--border)] bg-[var(--surface-2)]/40";

    return (
        <div>
            <input
                ref={inputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                aria-label="Upload screenshot"
                onChange={handleInputChange}
                className="sr-only"
            />
            {screenshot ? (
                <div className="flex items-center gap-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)]/40 p-4">
                    <img
                        src={screenshot.dataUrl}
                        alt="Screenshot preview"
                        className="w-28 h-20 shrink-0 object-cover rounded-[8px] border border-[var(--border)]"
                    />
                    <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[var(--text)] truncate">
                            {screenshot.name}
                        </div>
                        <div className="text-[12px] text-[var(--text-tertiary)] mt-1">
                            {screenshot.sizeKb} KB after shrinking
                        </div>
                        <button
                            onClick={() => onScreenshotChange(null)}
                            className="mt-2 text-[12px] font-medium underline text-[var(--text-secondary)]"
                        >
                            Remove
                        </button>
                    </div>
                </div>
            ) : (
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`rounded-[10px] border border-dashed py-10 px-6 text-center transition-colors ${zoneStyle}`}
                >
                    <div className="text-[14px] font-medium text-[var(--text)]">
                        Drop screenshot here for private Facebook groups
                    </div>
                    <div className="text-[12px] text-[var(--text-tertiary)] mt-1.5">
                        PNG, JPG, or WebP up to 10MB. VeripsAI reads the text
                        from the image.
                    </div>
                    <button
                        onClick={() => inputRef.current?.click()}
                        disabled={isProcessing}
                        className="mt-4 px-3.5 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-40"
                    >
                        {isProcessing ? "Preparing image..." : "Upload file"}
                    </button>
                </div>
            )}
            {message && (
                <p role="alert" className="mt-3 text-[12px] text-red-600">
                    {message}
                </p>
            )}
            <p className="mt-3 text-[11px] text-[var(--text-tertiary)]">
                Crop out names, phone numbers, and other personal details before
                uploading.
            </p>
        </div>
    );
}