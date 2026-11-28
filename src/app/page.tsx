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
import { MAX_LINKS } from "@/lib/clipboard";
import { packScreenshots } from "@/lib/image";
import type {
    AuditEvent,
    AuditMode,
    AuditResponse,
    AuditStatus,
    Screenshot,
} from "@/types/audit";

const modes: AuditMode[] = ["url", "text", "screenshot"];

export default function HomePage() {
    const [tabIndex, setTabIndex] = useState(0);
    const [url, setUrl] = useState("");
    const [text, setText] = useState("");
    const [links, setLinks] = useState<string[]>([]);
    const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
    const [status, setStatus] = useState<AuditStatus>("idle");
    const [stepDetails, setStepDetails] = useState<string[]>([]);
    const [result, setResult] = useState<AuditResponse | null>(null);
    const [error, setError] = useState("");
    const [isBlocked, setIsBlocked] = useState(false);
    const [isHowOpen, setIsHowOpen] = useState(false);

    const resultsRef = useRef<HTMLElement>(null);
    const auditAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (status === "done") {
            resultsRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [status]);

    function handleEvent(event: AuditEvent) {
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

            setResult(response);
            setStatus("done");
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
        }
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
        setStatus("idle");
        setResult(null);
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
                        error={error}
                        stepDetails={stepDetails}
                    />
                </div>
                {status === "done" && result && (
                    <section
                        ref={resultsRef}
                        className="border-t border-[var(--border)]"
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
                                <JobFactsCard facts={result.details.facts} />
                                <DomainMismatchTable
                                    details={result.details}
                                    check={result.domainCheck}
                                />
                                <SourceCitations
                                    sources={result.sources}
                                    listedOn={result.details.listedOn}
                                />
                                <PipelineSteps />
                            </div>
                            <div className="lg:sticky lg:top-[88px] self-start">
                                <ExtractedEntities
                                    details={result.details}
                                    domain={result.domainCheck.domain}
                                    tabIndex={tabIndex}
                                    onReset={handleReset}
                                />
                                <NextSteps label={result.verdict.label} />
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