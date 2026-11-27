import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Inter'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "'Helvetica Neue'", "sans-serif"],
        display: ["'Inter'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "'Helvetica Neue'", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "'Liberation Mono'", "monospace"],
      },
      colors: {
        ink: {
          DEFAULT: "#0F172A",
          2: "#1E293B",
          3: "#475569",
          4: "#94A3B8",
        },
        paper: "#F8FAFC",
        tile: "#F1F5F9",
        line: {
          DEFAULT: "#E2E8F0",
          strong: "#CBD5E1",
        },
        brand: {
          DEFAULT: "#0E5A6B",
          ink: "#09404C",
          tint: "#E6EFF1",
          soft: "#CFE0E4",
        },
        positive: { DEFAULT: "#059669", tint: "#ECFDF5" },
        warning: { DEFAULT: "#D97706", tint: "#FFFBEB" },
        critical: { DEFAULT: "#DC2626", tint: "#FEF2F2" },
        info: { DEFAULT: "#2563EB", tint: "#EFF6FF" },
        night: {
          DEFAULT: "#0F172A",
          2: "#1E293B",
          3: "#334155",
          line: "#334155",
        },
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(15, 23, 42, 0.05)",
        lift: "0 10px 30px -14px rgba(15, 23, 42, 0.18)",
        panel: "0 20px 40px -15px rgba(15, 23, 42, 0.12)",
      },
    },
  },
  plugins: [],
} satisfies Config;
