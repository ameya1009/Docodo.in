import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        display: ["Unbounded", "sans-serif"],
        body: ["DM Sans", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      fontSize: {
        display: ["clamp(2rem, 4.2vw, 3.25rem)", { lineHeight: "1.08", letterSpacing: "-0.03em" }],
        heading: ["clamp(1.375rem, 2.2vw, 1.875rem)", { lineHeight: "1.2", letterSpacing: "-0.02em" }],
        body: ["1rem", { lineHeight: "1.55" }],
        meta: ["0.75rem", { lineHeight: "1.4" }],
      },
      colors: {
        void: "var(--bg-void)",
        deep: "var(--bg-deep)",
        surface: "var(--bg-surface)",
        elevated: "var(--bg-elevated)",
        lime: "var(--lime)",
        teal: "var(--teal)",
      },
    },
  },
  plugins: [],
};

export default config;
