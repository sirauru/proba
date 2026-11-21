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
    Audit,
    AuditMode,
    AuditStatus,
    DomainCheck,
    JobDetails,
    Screenshot,
    Source,
} from "@/types/audit";

const modes: AuditMode[] = ["url", "text", "screenshot"];

/*
 * DOCU: Picks the findings shown next to the score
 * @param {DomainCheck} check - Domain check result
 * @returns {string[]} - Warning flags, a note when no contact details were checked, or an empty list when all checks passed
 */
function getFindings(check: DomainCheck): string[] {
    if (check.flags.length > 0) {
        return check.flags;
    }

    if (!check.hasContactDetails) {
        return [
            "The post shows no email or website, so the domain checks did not run",
        ];
    }

    return [];
}

export default function HomePage() {
    const [tabIndex, setTabIndex] = useState(0);
    const [url, setUrl] = useState("");
    const [text, setText] = useState("");
    const [screenshot, setScreenshot] = useState<Screenshot | null>(null);
    const [status, setStatus] = useState<AuditStatus>("idle");
    const [audit, setAudit] = useState<Audit | null>(null);
    const [sources, setSources] = useState<Source[]>([]);
    const [details, setDetails] = useState<JobDetails | null>(null);
    const [domainCheck, setDomainCheck] = useState<DomainCheck | null>(null);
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
            const [result] = await Promise.all([
                requestAudit({ mode: modes[tabIndex], input }),
                minimumWait,
            ]);

            setAudit(result.audit);
            setSources(result.sources);
            setDetails(result.details);
            setDomainCheck(result.domainCheck);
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
            timers.current = [];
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
        setAudit(null);
        setUrl("");
        setText("");
        setScreenshot(null);
        setIsBlocked(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    return (
        <div className="min-h-screen bg-[var(--bg)] overflow-x-clip">
            <Header
                onOpenHowItWorks={() => setIsHowOpen(true)}
            />
            <main className="mx-auto max-w-[1160px] px-6 sm:px-8">
                <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 pt-14 sm:pt-20 pb-12">
                    <HeroIntro />
                    <AuditForm
                        tabIndex={tabIndex}
                        onTabChange={setTabIndex}
                        url={url}
                        onUrlChange={handleUrlChange}
                        text={text}
                        onTextChange={setText}
                        screenshot={screenshot}
                        onScreenshotChange={setScreenshot}
                        status={status}
                        onSubmit={handleSubmit}
                        error={error}
                        isBlocked={isBlocked}
                    />
                </div>
                {status === "done" && audit && details && domainCheck && (
                    <section
                        ref={resultsRef}
                        className="border-t border-[var(--border)]"
                    >
                        <div className="py-10 sm:py-14 grid lg:grid-cols-[1fr_300px] gap-12">
                            <div>
                                <ScoreSummary
                                    score={audit.score}
                                    risk={audit.risk}
                                    findings={getFindings(domainCheck)}
                                    sourceCount={sources.length}
                                />
                                <DomainMismatchTable
                                    details={details}
                                    check={domainCheck}
                                />
                                <SourceCitations sources={sources} />
                                <PipelineSteps />
                            </div>
                            <div className="lg:sticky lg:top-[88px] self-start">
                                <ExtractedEntities
                                    audit={audit}
                                    tabIndex={tabIndex}
                                    onReset={handleReset}
                                />
                                <NextSteps />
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