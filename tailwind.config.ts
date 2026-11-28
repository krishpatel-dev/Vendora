import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        page: "var(--color-page, #F8F9FA)",
        surface: "var(--color-surface, #FFFFFF)",
        raised: "var(--color-raised, #F1F3F5)",
        border: "var(--color-border, rgba(0, 0, 0, 0.08))",
        text: "var(--color-text, #0F172A)",
        muted: "var(--color-muted, #64748B)",
        faint: "var(--color-faint, #94A3B8)",
        accent: {
          DEFAULT: "var(--color-accent, #047857)",
          hover: "var(--color-accent-hover, #065F46)",
          ink: "var(--color-accent-ink, #FFFFFF)",
        },
        ok: "var(--color-ok, #047857)",
        warn: "var(--color-warn, #CA8A04)",
        error: "var(--color-error, #DC2626)",
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ],
        mono: [
          'ui-monospace',
          '"SF Mono"',
          'Menlo',
          'Consolas',
          'monospace'
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
