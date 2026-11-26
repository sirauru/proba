import Link from "next/link";

export default function NotFound() {
    return (
        <main className="min-h-screen bg-[var(--bg)] flex items-center justify-center px-6">
            <section className="max-w-[420px] text-center">
                <p className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                    VeripsAI
                </p>
                <h1 className="mt-8 text-[28px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--text)]">
                    Page not found
                </h1>
                <p className="mt-3 text-[14px] leading-[1.6] text-[var(--text-secondary)]">
                    This address does not exist. Go back and audit a job post.
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-flex items-center h-[44px] px-5 rounded-[10px] bg-[var(--black)] text-white text-[14px] font-medium hover:bg-black transition-colors"
                >
                    Back to VeripsAI
                </Link>
            </section>
        </main>
    );
}