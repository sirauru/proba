"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HeroIntro from "@/components/hero/HeroIntro";
import AuditForm from "@/components/audit/AuditForm";
import VerdictSummary from "@/components/results/VerdictSummary";
import JobFactsCard from "@/components/results/JobFactsCard";
import DomainMismatchTable from "@/components/results/DomainMismatchTable";
import SourceCitations from "@/components/results/SourceCitations";
import PipelineSteps from "@/components/results/PipelineSteps";
import ExtractedEntities from "@/components/results/ExtractedEntities";
import NextSteps from "@/components/results/NextSteps";
import HowItWorksModal from "@/components/modals/HowItWorksModal";
import { AuditRequestError, requestAudit } from "@/lib/auditClient";
import { parseHttpUrl } from "@/lib/blockedPlatforms";
import { MAX_LINKS } from "@/lib/clipboard";
import { packScreenshots } from "@/lib/image";
import { fetchLimits } from "@/lib/limitsClient";
import { REPLAY_STEP_MS, describeReplay } from "@/lib/replay";
import { clearSavedAudit, loadSavedAudit, saveAudit } from "@/lib/resultStore";
import type {
    AuditEvent,
    AuditMode,
    AuditResponse,
    AuditStatus,
    LimitStatus,
    Screenshot,
} from "@/types/audit";

const modes: AuditMode[] = ["url", "text", "screenshot"];

/*
 * DOCU: Waits for a number of milliseconds
 * @param {number} ms - Time to wait
 */
function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/*
 * DOCU: Writes a short line that says what was audited, shown after the audit is done
 * @param {number} tab - Tab used for the audit, 0 link, 1 text, 2 screenshots
 * @param {string} value - Link or pasted text
 * @param {number} shotCount - Number of screenshots
 * @returns {string} - Site name of the link, Pasted text, or the screenshot count
 */
function describeInput(tab: number, value: string, shotCount: number): string {
    if (tab === 2) {
        return `${shotCount} ${shotCount === 1 ? "screenshot" : "screenshots"}`;
    }

    if (tab === 1) {
        return "Pasted text";
    }

    return parseHttpUrl(value)?.hostname.replace(/^www\./, "") ?? "Job link";
}

/*
 * DOCU: Picks the domain shown in the sidebar, the post's own or the company site found online
 * @param {AuditResponse} result - Finished audit
 * @returns {string} - Domain, with "(found online)" when it came from the search, empty when none
 */
function foundDomain(result: AuditResponse): string {
    const { domainCheck, siteCheck } = result;

    if (domainCheck.domain) {
        return domainCheck.domain;
    }

    return siteCheck.domain ? `${siteCheck.domain} (found online)` : "";
}

export default function HomePage() {
    const [tabIndex, setTabIndex] = useState(0);
    const [url, setUrl] = useState("");
    const [text, setText] = useState("");
    const [links, setLinks] = useState<string[]>([]);
    const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
    const [status, setStatus] = useState<AuditStatus>("idle");
    const [stepDetails, setStepDetails] = useState<string[]>([]);
    const [result, setResult] = useState<AuditResponse | null>(null);
    const [inputLabel, setInputLabel] = useState("");
    const [limits, setLimits] = useState<LimitStatus | null>(null);
    const [error, setError] = useState("");
    const [isBlocked, setIsBlocked] = useState(false);
    const [isHowOpen, setIsHowOpen] = useState(false);

    const resultsRef = useRef<HTMLElement>(null);
    const auditAbortRef = useRef<AbortController | null>(null);
    const eventSeenRef = useRef(false);

    useEffect(() => {
        function refresh() {
            if (document.visibilityState === "visible") {
                fetchLimits().then(setLimits);
            }
        }

        refresh();
        document.addEventListener("visibilitychange", refresh);

        return () => document.removeEventListener("visibilitychange", refresh);
    }, []);

    useEffect(() => {
        const saved = loadSavedAudit();

        if (!saved) {
            return;
        }

        setResult(saved.result);
        setTabIndex(saved.tabIndex);
        setInputLabel(saved.inputLabel);
        setStatus("done");
    }, []);

    useEffect(() => {
        if (status === "done") {
            resultsRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [status]);

    useEffect(() => {
        const isRunning = status !== "idle" && status !== "done";

        if (!isRunning || isHowOpen) {
            return;
        }

        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") {
                handleCancel();
            }
        }

        window.addEventListener("keydown", handleKey);

        return () => window.removeEventListener("keydown", handleKey);
    }, [status, isHowOpen]);

    function handleEvent(event: AuditEvent) {
        eventSeenRef.current = true;

        if (event.type === "stage") {
            setStatus(event.stage);
        }

        if (event.type === "detail") {
            setStepDetails((previous) => {
                const next = [...previous];

                next[event.step] = event.text;

                return next;
            });
        }
    }

    async function handleSubmit() {
        const isRunning =
            auditAbortRef.current !== null ||
            (status !== "idle" && status !== "done");

        if (isRunning) {
            return;
        }

        let input = "";

        if (tabIndex === 0) {
            input = url;
        } else if (tabIndex === 1) {
            input = text;
        } else if (screenshots.length > 0) {
            input = packScreenshots(screenshots);
        }

        if (!input.trim()) {
            return;
        }

        const controller = new AbortController();

        auditAbortRef.current = controller;
        eventSeenRef.current = false;
        setError("");
        setIsBlocked(false);
        setStepDetails([]);
        setStatus("extracting");

        try {
            const response = await requestAudit(
                {
                    mode: modes[tabIndex],
                    input,
                    ...(tabIndex === 1 && links.length > 0 ? { links } : {}),
                },
                handleEvent,
                controller.signal
            );

            const finished =
                eventSeenRef.current ||
                (await replayProgress(response, controller.signal));

            if (!finished) {
                setStatus("idle");
                return;
            }

            const label = describeInput(tabIndex, input, screenshots.length);

            setResult(response);
            setInputLabel(label);
            setStatus("done");
            saveAudit({ result: response, tabIndex, inputLabel: label });
        } catch (caught) {
            setStatus("idle");

            if (caught instanceof AuditRequestError && caught.code === "CANCELLED") {
                return;
            }

            if (caught instanceof AuditRequestError && caught.code === "BLOCKED") {
                setIsBlocked(true);
                return;
            }

            setError(
                caught instanceof Error ? caught.message : "Audit failed. Try again."
            );
        } finally {
            auditAbortRef.current = null;
            fetchLimits().then(setLimits);
        }
    }

    async function replayProgress(
        response: AuditResponse,
        signal: AbortSignal
    ): Promise<boolean> {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return true;
        }

        const lines = describeReplay(response);
        const stages: AuditStatus[] = ["checking", "scanning", "synthesizing"];

        for (let step = 0; step < REPLAY_STEP_MS.length; step++) {
            await wait(REPLAY_STEP_MS[step]);

            if (signal.aborted) {
                return false;
            }

            if (step < lines.length) {
                setStepDetails((previous) => {
                    const next = [...previous];

                    next[step] = lines[step];

                    return next;
                });
            }

            if (step < stages.length) {
                setStatus(stages[step]);
            }
        }

        return true;
    }

    function handleCancel() {
        auditAbortRef.current?.abort();
    }

    function handleTextChange(value: string) {
        setText(value);

        if (value.trim() === "") {
            setLinks([]);
        }
    }

    function handleLinksPasted(found: string[]) {
        setLinks((previous) =>
            [...new Set([...previous, ...found])].slice(0, MAX_LINKS)
        );
    }

    function handleUrlChange(value: string) {
        setUrl(value);
        setIsBlocked(false);
    }

    function handleReset() {
        clearSavedAudit();
        setStatus("idle");
        setResult(null);
        setInputLabel("");
        setError("");
        setUrl("");
        setText("");
        setLinks([]);
        setScreenshots([]);
        setIsBlocked(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return (
        <div className="min-h-screen bg-[var(--bg)] overflow-x-clip">
            <Header onOpenHowItWorks={() => setIsHowOpen(true)} />
            <main className="mx-auto max-w-[1160px] px-6 sm:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-12 lg:gap-16 pt-12 sm:pt-16 pb-12">
                    <HeroIntro />
                    <AuditForm
                        tabIndex={tabIndex}
                        onTabChange={setTabIndex}
                        url={url}
                        onUrlChange={handleUrlChange}
                        isBlocked={isBlocked}
                        text={text}
                        onTextChange={handleTextChange}
                        linkCount={links.length}
                        onLinksPasted={handleLinksPasted}
                        screenshots={screenshots}
                        onScreenshotsChange={setScreenshots}
                        status={status}
                        onSubmit={handleSubmit}
                        onCancel={handleCancel}
                        onReset={handleReset}
                        inputLabel={inputLabel}
                        limits={limits}
                        company={result?.details.company ?? ""}
                        role={result?.details.role ?? ""}
                        error={error}
                        stepDetails={stepDetails}
                    />
                </div>
                {status === "done" && result && (
                    <section
                        ref={resultsRef}
                        className="scroll-mt-[64px] border-t border-[var(--border)]"
                    >
                        <div className="py-10 sm:py-14 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-12">
                            <div className="min-w-0">
                                <VerdictSummary
                                    label={result.verdict.label}
                                    findings={result.verdict.findings}
                                    summary={result.verdict.summary}
                                    sourceCount={result.sources.length}
                                    company={result.verdict.company}
                                    listing={result.verdict.listing}
                                    analyzed={result.verdict.analyzed}
                                    listedOn={result.details.listedOn}
                                />
                                <div className="lg:hidden">
                                    <div className="mt-8">
                                        <ExtractedEntities
                                            details={result.details}
                                            domain={foundDomain(result)}
                                            tabIndex={tabIndex}
                                        />
                                    </div>
                                    <NextSteps
                                        label={result.verdict.label}
                                        listing={result.verdict.listing}
                                        listedOn={result.details.listedOn}
                                        isAgency={result.details.isAgency}
                                        analyzed={result.verdict.analyzed}
                                        className="mt-4"
                                    />
                                </div>
                                <JobFactsCard facts={result.details.facts} />
                                <DomainMismatchTable
                                    details={result.details}
                                    check={result.domainCheck}
                                    siteCheck={result.siteCheck}
                                />
                                <SourceCitations
                                    sources={result.sources}
                                    listedOn={result.details.listedOn}
                                />
                                <PipelineSteps />
                            </div>
                            <div className="hidden lg:block lg:sticky lg:top-[88px] self-start">
                                <ExtractedEntities
                                    details={result.details}
                                    domain={foundDomain(result)}
                                    tabIndex={tabIndex}
                                />
                                <div className="hidden lg:block">
                                    <NextSteps
                                        label={result.verdict.label}
                                        listing={result.verdict.listing}
                                        listedOn={result.details.listedOn}
                                        isAgency={result.details.isAgency}
                                        analyzed={result.verdict.analyzed}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>
                )}
                <Footer />
            </main>
            <HowItWorksModal
                open={isHowOpen}
                onClose={() => setIsHowOpen(false)}
            />
        </div>
    );
}