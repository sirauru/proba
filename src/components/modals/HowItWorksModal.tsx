"use client";

import { Fragment } from "react";
import {
    Dialog,
    DialogPanel,
    DialogTitle,
    Transition,
    TransitionChild,
} from "@headlessui/react";

const steps = [
    {
        title: "1. Extraction",
        text: "Automatically extracts the company name, role, recruiter email, and domain from URLs, pasted text, or screenshots using local parsing.",
    },
    {
        title: "2. Parallel checks",
        text: "Domain registration date, email mismatch, Reddit discussions, Glassdoor reviews, JobStreet verification, and SEC records are checked in parallel.",
    },
    {
        title: "3. Verifiable synthesis",
        text: "An AI model synthesizes evidence into a Trust & Safety Score 0-100, but every citation is shown with its exact URL so you can verify, not just trust.",
    },
];

/*
 * DOCU: Dialog that explains the three audit stages
 * @param {boolean} open - Shows or hides the dialog
 * @param {Function} onClose - Called on backdrop click, Escape, or the Close button
 */
export default function HowItWorksModal({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const stepItems = steps.map((step) => (
        <section key={step.title}>
            <h3 className="font-medium text-[var(--text)]">{step.title}</h3>
            <p className="mt-1">{step.text}</p>
        </section>
    ));

    return (
        <Transition show={open} as={Fragment}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <TransitionChild
                    as={Fragment}
                    enter="ease-out duration-200"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-150"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm"></div>
                </TransitionChild>
                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4">
                        <TransitionChild
                            as={Fragment}
                            enter="ease-out duration-200"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-150"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <DialogPanel className="w-full max-w-[560px] rounded-[12px] bg-[var(--surface)] border border-[var(--border)] p-8 shadow-xl">
                                <DialogTitle className="text-[18px] font-semibold tracking-[-0.01em] text-[var(--text)]">
                                    How VeripsAI works
                                </DialogTitle>
                                <div className="mt-6 space-y-6 text-[13px] leading-[1.6] text-[var(--text-secondary)]">
                                    {stepItems}
                                    <aside className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-4">
                                        <h3 className="text-[12px] font-medium text-[var(--text)]">
                                            Graceful wall fallback
                                        </h3>
                                        <p className="mt-1 text-[12px]">
                                            LinkedIn and Facebook Groups may
                                            block automated access. When that
                                            happens, the platform prompts for
                                            pasted text or a screenshot, then
                                            processes the provided content
                                            using a vision model instead of
                                            failing silently.
                                        </p>
                                    </aside>
                                </div>
                                <div className="mt-8 flex justify-end">
                                    <button
                                        onClick={onClose}
                                        className="h-9 px-4 rounded-[8px] bg-[var(--black)] text-white text-[13px] font-medium"
                                    >
                                        Close
                                    </button>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}