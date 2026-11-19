"use client";

import { Fragment } from "react";
import { Button, Transition } from "@headlessui/react";

type BlockedNoticeProps = {
    show: boolean;
    onPasteText: () => void;
    onUploadScreenshot: () => void;
};

/*
 * DOCU: Notice shown when a pasted link comes from a platform that blocks bots
 * @param {boolean} show - Controls the enter and leave animation
 * @param {Function} onPasteText - Switches the form to the Paste Text tab
 * @param {Function} onUploadScreenshot - Switches the form to the Screenshot tab
 */
export default function BlockedNotice({
    show,
    onPasteText,
    onUploadScreenshot,
}: BlockedNoticeProps) {
    return (
        <Transition
            show={show}
            as={Fragment}
            enter="transition duration-150 ease-out"
            enterFrom="opacity-0 -translate-y-1"
            enterTo="opacity-100 translate-y-0"
            leave="transition duration-100 ease-in"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
        >
            <div
                role="status"
                className="flex gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-4"
            >
                <svg
                    className="w-5 h-5 shrink-0 mt-0.5 text-[var(--text-secondary)]"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <circle cx="10" cy="10" r="8" />
                    <path d="M10 9v4.5" />
                    <path d="M10 6.5h.01" />
                </svg>
                <div>
                    <h3 className="text-[13px] font-medium text-[var(--text)]">
                        This platform blocks automated readers
                    </h3>
                    <p className="mt-1 text-[12px] leading-[1.5] text-[var(--text-secondary)]">
                        Paste the post text or drop a screenshot instead. Vision
                        extraction handles the rest.
                    </p>
                    <div className="mt-3 flex gap-2">
                        <Button
                            onClick={onPasteText}
                            className="text-[12px] font-medium px-3 py-1.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--border-strong)] transition-colors"
                        >
                            Paste text
                        </Button>
                        <Button
                            onClick={onUploadScreenshot}
                            className="text-[12px] font-medium px-3 py-1.5 rounded-[8px] bg-[var(--black)] text-white hover:bg-black transition-colors"
                        >
                            Upload screenshot
                        </Button>
                    </div>
                </div>
            </div>
        </Transition>
    );
}