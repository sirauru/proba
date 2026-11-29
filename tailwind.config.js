/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./src/**/*.{js,jsx,ts,tsx}"],
    theme: {
        extend: {
            keyframes: {
                "fade-in": {
                    from: { opacity: "0", transform: "translateY(4px)" },
                    to: { opacity: "1", transform: "translateY(0)" },
                },
                "check-pop": {
                    from: { opacity: "0", transform: "scale(0.4)" },
                    to: { opacity: "1", transform: "scale(1)" },
                },
                "check-draw": {
                    from: { "stroke-dashoffset": "1" },
                    to: { "stroke-dashoffset": "0" },
                },
            },
            animation: {
                "fade-in": "fade-in 300ms ease-out",
                "check-pop": "check-pop 300ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                "check-draw": "check-draw 350ms ease-out 100ms both",
            },
        },
    },
    plugins: [],
};