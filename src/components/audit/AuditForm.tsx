"use client";

import { Fragment } from "react";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";
import UrlPanel from "./UrlPanel";
import TextPanel from "./TextPanel";
import ScreenshotPanel from "./ScreenshotPanel";
import PipelineProgress from "./PipelineProgress";
import type { AuditStatus, Screenshot } from "@/types/audit";

type AuditFormProps = {
    tabIndex: number;
    onTabChange: (index: number) => void;
    url: string;
    onUrlChange: (value: string) => void;
    text: string;
    onTextChange: (value: string) => void;
    linkCount: number;
    onLinksPasted: (links: string[]) => void;
    screenshots: Screenshot[];
    onScreenshotsChange: (value: Screenshot[]) => void;
    status: AuditStatus;
    onSubmit: () => void;
    onCancel: () => void;
    error: string;
    isBlocked: boolean;
    stepDetails: string[];
};

const tabLabels = ["Job URL", "Paste Text", "Screenshot"];

/*
 * DOCU: Audit card with three input tabs and the submit button
 * @param {number} tabIndex - Selected tab, 0 URL, 1 text, 2 screenshot
 * @param {Function} onTabChange - Receives the new tab index
 * @param {string} url - Job URL value
 * @param {Function} onUrlChange - Receives the new URL value
 * @param {string} text - Pasted description value
 * @param {Function} onTextChange - Receives the new description value
 * @param {number} linkCount - Number of links captured from pasted page data
 * @param {Function} onLinksPasted - Receives the links found in pasted page data
 * @param {Screenshot[]} screenshots - Prepared screenshots, up to 3
 * @param {Function} onScreenshotsChange - Receives the new list after an image is added or removed
 * @param {string} status - Pipeline status, idle, extracting, checking, scanning, synthesizing, or done
 * @param {Function} onSubmit - Starts the audit
 * @param {Function} onCancel - Aborts the running audit
 * @param {string} error - Message shown under the button, empty hides it
 * @param {boolean} isBlocked - True when the API reported a blocked platform
 * @param {string[]} stepDetails - Result text for each finished pipeline step
 */
export default function AuditForm({
    tabIndex,
    onTabChange,
    url,
    onUrlChange,
    text,
    onTextChange,
    linkCount,
    onLinksPasted,
    screenshots,
    onScreenshotsChange,
    status,
    onSubmit,
    onCancel,
    error,
    isBlocked,
    stepDetails,
}: AuditFormProps) {
    const isBusy = status !== "idle" && status !== "done";

    function hasInput() {
        if (tabIndex === 0) {
            return url.trim().length > 8;
        }

        if (tabIndex === 1) {
            return text.trim().length > 20;
        }

        return screenshots.length > 0;
    }

    const tabButtons = tabLabels.map((label) => (
        <Tab key={label} as={Fragment}>
            {({ selected }) => (
                <button
                    className={`flex-1 py-2 px-3 rounded-[8px] text-[13px] font-medium transition-all outline-none focus-visible:outline-none focus-visible:border-[var(--border-strong)] ${
                        selected
                            ? "bg-[var(--surface)] border border-[var(--border)] shadow-sm text-[var(--text)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text)] border border-transparent"
                    }`}
                >
                    {label}
                </button>
            )}
        </Tab>
    ));

    return (
        <div
            id="audit-input"
            className="min-w-0 lg:sticky lg:top-[88px] self-start"
        >
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[12px] overflow-hidden">
                {isBusy ? (
                    <PipelineProgress status={status} details={stepDetails} />
                ) : (
                <TabGroup selectedIndex={tabIndex} onChange={onTabChange}>
                    <TabList className="flex border-b border-[var(--border)] p-1.5 gap-1.5 bg-[var(--surface-2)]/50">
                        {tabButtons}
                    </TabList>
                    <TabPanels>
                        <TabPanel className="p-6">
                            <UrlPanel
                                url={url}
                                onUrlChange={onUrlChange}
                                isBlocked={isBlocked}
                                onPasteText={() => onTabChange(1)}
                                onUploadScreenshot={() => onTabChange(2)}
                            />
                        </TabPanel>
                        <TabPanel className="p-6">
                            <TextPanel
                                text={text}
                                linkCount={linkCount}
                                onTextChange={onTextChange}
                                onLinksPasted={onLinksPasted}
                            />
                        </TabPanel>
                        <TabPanel className="p-6">
                            <ScreenshotPanel
                                screenshots={screenshots}
                                onScreenshotsChange={onScreenshotsChange}
                            />
                        </TabPanel>
                    </TabPanels>
                </TabGroup>
                )}
                <div className="border-t border-[var(--border)] p-4 bg-[var(--surface-2)]/40">
                    <button
                        onClick={onSubmit}
                        disabled={!hasInput() || isBusy}
                        className={`w-full h-[44px] rounded-[10px] bg-[var(--black)] text-white text-[14px] font-medium hover:bg-black transition-colors flex items-center justify-center gap-2 ${
                            isBusy
                                ? "cursor-wait"
                                : "disabled:opacity-40 disabled:cursor-not-allowed"
                        }`}
                    >
                        {isBusy && (
                            <svg
                                className="w-4 h-4 animate-spin"
                                viewBox="0 0 24 24"
                                fill="none"
                                aria-hidden="true"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                                />
                            </svg>
                        )}
                        {isBusy ? "Auditing, please wait..." : "Audit this job"}
                    </button>
                    {isBusy && (
                        <button
                            onClick={onCancel}
                            className="mt-2.5 w-full h-9 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
                        >
                            Cancel
                        </button>
                    )}
                    <p className="mt-2.5 text-center text-[11px] text-[var(--text-tertiary)]">
                        Takes about 10 to 30 seconds. No signup required.
                    </p>
                    {error && (
                        <p
                            role="alert"
                            className="mt-2.5 text-center text-[12px] text-red-600"
                        >
                            {error}
                        </p>
                    )}
                </div>
            </div>
            <p className="mt-4 flex items-center gap-2 text-[11px] text-[var(--text-tertiary)] px-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-600 inline-block"></span>
                <span>
                    Checks run in your browser view • Sources linked for
                    verification
                </span>
            </p>
        </div>
    );
}