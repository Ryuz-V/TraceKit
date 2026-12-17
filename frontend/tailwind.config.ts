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
        canvas: "#171717",
        surface: "#202020",
        toolbar: "#1D1D1D",
        panel: "#1C1C1C",
        overlay: "#222222",
        line: "#303030",
        primary: "#E5E7EB",
        secondary: "#9CA3AF",
        accent: "#3B82F6",
        evidence: "#2F9E6E",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
