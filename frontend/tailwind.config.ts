import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--color-canvas) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        toolbar: "rgb(var(--color-toolbar) / <alpha-value>)",
        panel: "rgb(var(--color-panel) / <alpha-value>)",
        overlay: "rgb(var(--color-overlay) / <alpha-value>)",
        line: "rgb(var(--color-line) / <alpha-value>)",
        primary: "rgb(var(--color-primary) / <alpha-value>)",
        secondary: "rgb(var(--color-secondary) / <alpha-value>)",
        accent: "rgb(var(--color-accent) / <alpha-value>)",
        evidence: "rgb(var(--color-evidence) / <alpha-value>)",
        edge: "rgb(var(--color-edge) / <alpha-value>)",
        verified: "rgb(var(--color-verified) / <alpha-value>)",
        disputed: "rgb(var(--color-disputed) / <alpha-value>)",
        muted: "rgb(var(--color-muted) / <alpha-value>)",
        pin: "rgb(var(--color-pin) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-courier-prime)", '"Courier New"', "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
