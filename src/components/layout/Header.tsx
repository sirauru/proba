"use client";

type HeaderProps = {
    onOpenHowItWorks: () => void;
};

/*
 * DOCU: Sticky top bar with brand, nav links, and action buttons
 * @param {Function} onOpenHowItWorks - Opens the How it works modal
 */
export default function Header({ onOpenHowItWorks }: HeaderProps) {

    return (
        <header className="sticky top-0 z-30 backdrop-blur-[12px] border-b border-[var(--border)] bg-[var(--surface)]/80">
            <div className="mx-auto max-w-[1160px] px-6 sm:px-8 h-[64px] flex items-center justify-between">
                <div className="flex items-center gap-10">
                    <div className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                        VeripsAI
                    </div>
                    <nav className="hidden md:flex items-center gap-8">
                        <button
                            onClick={onOpenHowItWorks}
                            className="text-[14px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                        >
                            How it works
                        </button>
                    </nav>
                </div>
                <button
                    onClick={onOpenHowItWorks}
                    className="md:hidden h-9 px-3 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                >
                    How it works
                </button>
            </div>
        </header>
    );
}