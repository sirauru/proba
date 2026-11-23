"use client";

import { useRef, useState } from "react";
import { IMAGE_ACCEPT, MAX_SCREENSHOTS, prepareScreenshot } from "@/lib/image";
import type { Screenshot } from "@/types/audit";

const MAX_NAME_CHARS = 28;

/*
 * DOCU: Shortens a long file name in the middle and keeps the extension, such as screencapture-ph-jobs....png
 * @param {string} name - File name
 * @returns {string} - The name unchanged when short, otherwise cut to 28 characters with ... before the extension
 */
function shortenName(name: string): string {
    if (name.length <= MAX_NAME_CHARS) {
        return name;
    }

    const dot = name.lastIndexOf(".");
    const extension = dot > 0 ? name.slice(dot) : "";
    const base = dot > 0 ? name.slice(0, dot) : name;

    return `${base.slice(0, MAX_NAME_CHARS - extension.length - 3)}...${extension}`;
}

type ScreenshotPanelProps = {
    screenshots: Screenshot[];
    onScreenshotsChange: (value: Screenshot[]) => void;
};

/*
 * DOCU: Screenshot tab with a file picker, a drop zone, and a list of up to 3 screenshots. Large images are shrunk in the browser.
 * @param {Screenshot[]} screenshots - Prepared screenshots, in reading order
 * @param {Function} onScreenshotsChange - Receives the new list after an image is added or removed
 */
export default function ScreenshotPanel({
    screenshots,
    onScreenshotsChange,
}: ScreenshotPanelProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [message, setMessage] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const slotsLeft = MAX_SCREENSHOTS - screenshots.length;

    async function handleFiles(files: File[]) {
        if (files.length === 0 || slotsLeft === 0) {
            return;
        }

        setMessage("");
        setIsProcessing(true);

        const added: Screenshot[] = [];
        let problem =
            files.length > slotsLeft
                ? `Only ${MAX_SCREENSHOTS} screenshots are allowed.`
                : "";

        for (const file of files.slice(0, slotsLeft)) {
            try {
                added.push(await prepareScreenshot(file));
            } catch (caught) {
                problem =
                    caught instanceof Error
                        ? caught.message
                        : "The image could not be read.";
            }
        }

        if (added.length > 0) {
            onScreenshotsChange([...screenshots, ...added]);
        }

        setMessage(problem);
        setIsProcessing(false);
    }

    function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
        handleFiles(Array.from(event.target.files ?? []));
        event.target.value = "";
    }

    function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(true);
    }

    function handleDrop(event: React.DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsDragging(false);
        handleFiles(Array.from(event.dataTransfer.files));
    }

    function removeAt(index: number) {
        setMessage("");
        onScreenshotsChange(screenshots.filter((_, position) => position !== index));
    }

    const zoneStyle = isDragging
        ? "border-[var(--text)] bg-[var(--surface-2)]"
        : "border-[var(--border)] bg-[var(--surface-2)]/40";
    const hasShots = screenshots.length > 0;

    const items = screenshots.map((shot, index) => (
        <li
            key={`${shot.name}-${index}`}
            className="flex items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)]/40 p-3"
        >
            <img
                src={shot.dataUrl}
                alt={`Screenshot ${index + 1} preview`}
                className="w-20 h-14 shrink-0 object-cover rounded-[6px] border border-[var(--border)]"
            />
            <div className="min-w-0 flex-1">
                <div
                    title={shot.name}
                    className="text-[13px] font-medium text-[var(--text)] truncate"
                >
                    {index + 1}. {shortenName(shot.name)}
                </div>
                <div className="text-[12px] text-[var(--text-tertiary)] mt-0.5">
                    {shot.sizeKb} KB after shrinking
                </div>
            </div>
            <button
                onClick={() => removeAt(index)}
                className="text-[12px] font-medium underline text-[var(--text-secondary)]"
            >
                Remove
            </button>
        </li>
    ));

    return (
        <div>
            <input
                ref={inputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                multiple
                aria-label="Upload screenshots"
                onChange={handleInputChange}
                className="sr-only"
            />
            {hasShots && <ul className="space-y-2.5">{items}</ul>}
            {slotsLeft > 0 && (
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`rounded-[10px] border border-dashed px-6 text-center transition-colors ${zoneStyle} ${
                        hasShots ? "mt-3 py-5" : "py-10"
                    }`}
                >
                    <div className="text-[14px] font-medium text-[var(--text)]">
                        {hasShots
                            ? `Add another screenshot (${slotsLeft} left)`
                            : "Drop screenshots of the job post here"}
                    </div>
                    {!hasShots && (
                        <div className="text-[12px] text-[var(--text-tertiary)] mt-1.5">
                            PNG, JPG, or WebP, up to {MAX_SCREENSHOTS} images.
                            VeripsAI reads the text from the images.
                        </div>
                    )}
                    <button
                        onClick={() => inputRef.current?.click()}
                        disabled={isProcessing}
                        className={`px-3.5 py-2 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-40 ${
                            hasShots ? "mt-3" : "mt-4"
                        }`}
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
                Long post? Split it across up to {MAX_SCREENSHOTS} screenshots,
                in reading order. Crop out names, phone numbers, and other
                personal details before uploading.
            </p>
        </div>
    );
}