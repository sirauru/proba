"use client";

import { Fragment } from "react";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";
import UrlPanel from "./UrlPanel";
import TextPanel from "./TextPanel";
import ScreenshotPanel from "./ScreenshotPanel";
import AuditsLeft from "./AuditsLeft";
import PipelineProgress from "./PipelineProgress";
import type { AuditStatus, LimitStatus, Screenshot } from "@/types/audit";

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
    onReset: () => void;
    inputLabel: string;
    limits: LimitStatus | null;
    company: string;
    role: string;
    error: string;
    isBlocked: boolean;
    stepDetails: string[];
};

const tabLabels = ["Job URL", "Paste Text", "Screenshot"];

/*
 * DOCU: Audit card with three input tabs and the submit button
 * @param {number} tabIndex - Selected tab, 0 URL, 1 text, 2 screenshot
 * @param {number} linkCount - Number of links captured from pasted page data
 * @param {AuditStatus} status - Pipeline status, idle, extracting, checking, scanning, synthesizing, or done
 * @param {string} inputLabel - Short line that says what was audited
 * @param {LimitStatus | null} limits - Audits left today, null hides the notice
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
    onReset,
    inputLabel,
    limits,
    company,
    role,
    error,
    isBlocked,
    stepDetails,
}: AuditFormProps) {
    const isBusy = status !== "idle" && status !== "done";
    const isDone = status === "done";
    let buttonLabel = "Audit this job";

    if (isBusy) {
        buttonLabel = "Auditing, please wait...";
    } else if (isDone) {
        buttonLabel = "Audit another job";
    }

    function hasInput() {
        if (tabIndex === 0) {
            return url.trim().length > 8;
        }

        if (tabIndex === 1) {
            return text.trim().length > 20;
        }

        return screenshots.length > 0;
    }

    function submitIfReady() {
        if (hasInput() && !isBusy) {
            onSubmit();
        }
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
                ) : isDone ? (
                    <div className="p-6">
                        <div className="flex items-start gap-3">
                            <div className="w-5 h-5 shrink-0 mt-0.5 rounded-full bg-green-600 text-white flex items-center justify-center">
                                <svg
                                    className="w-3 h-3"
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M5 10.5l3.5 3.5L15 6.5" />
                                </svg>
                            </div>
                            <div className="min-w-0 flex-1">
                                <h2 className="text-[14px] font-medium text-[var(--text)]">
                                    Audit complete
                                </h2>
                                <div className="mt-3">
                                    <p className="text-[15px] font-semibold leading-[1.3] tracking-[-0.01em] text-[var(--text)] break-words">
                                        {company || "Company not found"}
                                    </p>
                                    {role && (
                                        <p className="mt-1 text-[13px] leading-[1.4] text-[var(--text-secondary)] break-words line-clamp-2">
                                            {role}
                                        </p>
                                    )}
                                    <p className="mt-3 flex items-center gap-1.5 text-[12px] text-[var(--text-tertiary)]">
                                        <svg
                                            className="w-3.5 h-3.5 shrink-0"
                                            viewBox="0 0 20 20"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.6"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            {tabIndex === 0 && (
                                                <>
                                                    <path d="M8.5 11.5a3 3 0 004.2 0l2-2a3 3 0 00-4.2-4.2l-1 1" />
                                                    <path d="M11.5 8.5a3 3 0 00-4.2 0l-2 2a3 3 0 004.2 4.2l1-1" />
                                                </>
                                            )}
                                            {tabIndex === 1 && (
                                                <>
                                                    <path d="M6 3h6l3 3v11H6z" />
                                                    <path d="M12 3v3h3" />
                                                    <path d="M8 10h5M8 13h5" />
                                                </>
                                            )}
                                            {tabIndex === 2 && (
                                                <>
                                                    <rect x="3" y="4" width="14" height="12" rx="2" />
                                                    <circle cx="7.5" cy="8.5" r="1.2" />
                                                    <path d="M3.5 14l4-3.5 3 2.5 2.5-2 3.5 3" />
                                                </>
                                            )}
                                        </svg>
                                        <span className="truncate">{inputLabel}</span>
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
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
                                onSubmit={submitIfReady}
                                onUploadScreenshot={() => onTabChange(2)}
                            />
                        </TabPanel>
                        <TabPanel className="p-6">
                            <TextPanel
                                text={text}
                                linkCount={linkCount}
                                onTextChange={onTextChange}
                                onLinksPasted={onLinksPasted}
                                onSubmit={submitIfReady}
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
                        onClick={isDone ? onReset : onSubmit}
                        disabled={!isDone && (!hasInput() || isBusy)}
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
                        {buttonLabel}
                    </button>
                    {isBusy && (
                        <button
                            onClick={onCancel}
                            className="mt-2.5 w-full h-9 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
                        >
                            Cancel
                        </button>
                    )}
                    <AuditsLeft status={limits} />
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