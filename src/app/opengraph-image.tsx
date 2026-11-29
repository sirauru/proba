import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = "Proba | Make Every Application a Safer Choice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/*
 * DOCU: Creates the site's Open Graph preview image.
 * @returns {ImageResponse} - Open Graph PNG.
 */
export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: 80,
                    background: "#fafafa",
                    color: "#171717",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 20,
                    }}
                >
                    <div
                        style={{
                            width: 64,
                            height: 64,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            borderRadius: 14,
                            background: "#0a0a0a",
                        }}
                    >
                        <svg
                            width="40"
                            height="40"
                            viewBox="0 0 32 32"
                            fill="none"
                        >
                            <path
                                d="M16 6l8 2.9v6.2c0 5.2-3.3 9.2-8 10.9-4.7-1.7-8-5.7-8-10.9V8.9L16 6z"
                                stroke="#ffffff"
                                strokeWidth="1.8"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M12.4 15.8l2.6 2.6 4.8-5"
                                stroke="#ffffff"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>
                    <div
                        style={{
                            fontSize: 40,
                            fontWeight: 700,
                            letterSpacing: "-0.02em",
                        }}
                    >
                        {SITE_NAME}
                    </div>
                </div>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        fontSize: 92,
                        fontWeight: 700,
                        lineHeight: 1.05,
                        letterSpacing: "-0.04em",
                    }}
                >
                    <div style={{ display: "flex" }}>Make Every</div>
                    <div style={{ display: "flex" }}>Application a</div>
                    <div style={{ display: "flex", color: "#15803d" }}>
                        Safer Choice
                    </div>
                </div>
                <div
                    style={{
                        display: "flex",
                        fontSize: 30,
                        lineHeight: 1.4,
                        color: "#525252",
                    }}
                >
                    Paste a job link, text, or screenshot. Check scam reports,
                    reviews, and domain records.
                </div>
            </div>
        ),
        size
    );
}