import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#1E3A2F",
          deep: "#132A21",
          light: "#2E5544",
          mist: "#E7EDE7",
        },
        ivory: "#F8F4EB",
        sand: "#EFE7D7",
        gold: {
          DEFAULT: "#B08D57",
          soft: "#D8C29A",
          pale: "#F1E7D2",
        },
        charcoal: "#26231E",
        muted: "#6F685B",
        line: "#E4DBC9",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(38,35,30,0.05), 0 8px 24px -12px rgba(38,35,30,0.12)",
        lift: "0 2px 4px rgba(38,35,30,0.06), 0 16px 40px -16px rgba(19,42,33,0.25)",
      },
      letterSpacing: {
        luxe: "0.18em",
      },
    },
  },
  plugins: [],
};

export default config;
