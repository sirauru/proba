"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HeroIntro from "@/components/hero/HeroIntro";
import AuditForm from "@/components/audit/AuditForm";
import ScoreSummary from "@/components/results/ScoreSummary";
import DomainMismatchTable from "@/components/results/DomainMismatchTable";
import SourceCitations from "@/components/results/SourceCitations";
import PipelineSteps from "@/components/results/PipelineSteps";
import ExtractedEntities from "@/components/results/ExtractedEntities";
import NextSteps from "@/components/results/NextSteps";
import HowItWorksModal from "@/components/modals/HowItWorksModal";
import { AuditRequestError, requestAudit } from "@/lib/auditClient";
import type {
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
    const [screenshot, setScreenshot] = useState<Screenshot | null>(null);
    const [status, setStatus] = useState<AuditStatus>("idle");
    const [result, setResult] = useState<AuditResponse | null>(null);
    const [error, setError] = useState("");
    const [isBlocked, setIsBlocked] = useState(false);
    const [isHowOpen, setIsHowOpen] = useState(false);

    const resultsRef = useRef<HTMLElement>(null);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => {
        const pending = timers.current;

        return () => pending.forEach(clearTimeout);
    }, []);

    async function handleSubmit() {
        let input = "";

        if (tabIndex === 0) {
            input = url;
        } else if (tabIndex === 1) {
            input = text;
        } else if (screenshot) {
            input = screenshot.dataUrl;
        }

        if (!input.trim()) {
            return;
        }

        setError("");
        setIsBlocked(false);
        setStatus("extracting");
        timers.current.push(
            setTimeout(() => setStatus("checking"), 900),
            setTimeout(() => setStatus("scanning"), 1900),
            setTimeout(() => setStatus("synthesizing"), 2900)
        );

        const minimumWait = new Promise((resolve) => {
            timers.current.push(setTimeout(resolve, 3900));
        });

        try {
            const [response] = await Promise.all([
                requestAudit({ mode: modes[tabIndex], input }),
                minimumWait,
            ]);

            setResult(response);
            setStatus("done");
            setTimeout(
                () =>
                    resultsRef.current?.scrollIntoView({
                        behavior: "smooth",
                    }),
                100
            );
        } catch (caught) {
            timers.current.forEach(clearTimeout);
            timers.current.length = 0;
            setStatus("idle");

            if (caught instanceof AuditRequestError && caught.code === "BLOCKED") {
                setIsBlocked(true);
                return;
            }

            setError(
                caught instanceof Error ? caught.message : "Audit failed. Try again."
            );
        }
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
        setScreenshot(null);
        setIsBlocked(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return (
        <div className="min-h-screen bg-[var(--bg)] overflow-x-clip">
            <Header onOpenHowItWorks={() => setIsHowOpen(true)} />
            <main className="mx-auto max-w-[1160px] px-6 sm:px-8">
                <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 pt-14 sm:pt-20 pb-12">
                    <HeroIntro />
                    <AuditForm
                        tabIndex={tabIndex}
                        onTabChange={setTabIndex}
                        url={url}
                        onUrlChange={handleUrlChange}
                        isBlocked={isBlocked}
                        text={text}
                        onTextChange={setText}
                        screenshot={screenshot}
                        onScreenshotChange={setScreenshot}
                        status={status}
                        onSubmit={handleSubmit}
                        error={error}
                    />
                </div>
                {status === "done" && result && (
                    <section
                        ref={resultsRef}
                        className="border-t border-[var(--border)]"
                    >
                        <div className="py-10 sm:py-14 grid lg:grid-cols-[minmax(0,1fr)_300px] gap-12">
                            <div className="min-w-0">
                                <ScoreSummary
                                    score={result.verdict.score}
                                    risk={result.verdict.risk}
                                    findings={result.verdict.findings}
                                    summary={result.verdict.summary}
                                    sourceCount={result.sources.length}
                                />
                                <DomainMismatchTable
                                    details={result.details}
                                    check={result.domainCheck}
                                />
                                <SourceCitations sources={result.sources} />
                                <PipelineSteps />
                            </div>
                            <div className="lg:sticky lg:top-[88px] self-start">
                                <ExtractedEntities
                                    details={result.details}
                                    domain={result.domainCheck.domain}
                                    tabIndex={tabIndex}
                                    onReset={handleReset}
                                />
                                <NextSteps risk={result.verdict.risk} />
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