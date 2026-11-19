export default function Footer() {
    return (
        <footer className="border-t border-[var(--border)] py-8 mt-8 flex flex-col sm:flex-row gap-3 justify-between text-[12px] text-[var(--text-tertiary)]">
            <p>© 2026 JCS</p>
            <ul className="flex gap-5">
                <li>How data is sourced</li>
                <li>Report a false score</li>
            </ul>
        </footer>
    );
}