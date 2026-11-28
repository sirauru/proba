import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
    variable: "--font-inter",
    display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
    subsets: ["latin"],
    weight: ["700", "800"],
    variable: "--font-display",
    display: "swap",
});

export const metadata: Metadata = {
    title: "VeripsAI | Make Every Application a Safer Choice",
    description:
        "Paste a job link, description, or screenshot. VeripsAI cross-checks scam reports, employee reviews, and domain records, then shows what is verified and what is not.",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
            <body suppressHydrationWarning>{children}</body>
        </html>
    );
}