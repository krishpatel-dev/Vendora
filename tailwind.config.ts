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
        // Theme-aware tokens mapped to CSS variables
        page: "var(--bg-main, #F2F6F4)",
        surface: "var(--glass-primary, rgba(255, 255, 255, 0.76))",
        raised: "var(--bg-secondary, #EAF0EC)",
        border: "var(--border-glass, rgba(135, 160, 145, 0.22))",
        text: "var(--text-primary, #17251F)",
        muted: "var(--text-secondary, #68766F)",
        faint: "var(--text-muted, #89958E)",

        // Brand Palette
        'bg-main': "var(--bg-main, #F2F6F4)",
        'bg-secondary': "var(--bg-secondary, #EAF0EC)",
        'glass-primary': "var(--glass-primary, rgba(255, 255, 255, 0.76))",
        'glass-secondary': "var(--glass-secondary, rgba(255, 255, 255, 0.55))",
        'glass-sidebar': "var(--glass-sidebar, rgba(255, 255, 255, 0.82))",
        'glass-floating': "var(--glass-floating, rgba(255, 255, 255, 0.90))",
        'text-primary': "var(--text-primary, #17251F)",
        'text-secondary': "var(--text-secondary, #68766F)",
        'text-muted': "var(--text-muted, #89958E)",
        'border-glass': "var(--border-glass, rgba(135, 160, 145, 0.22))",
        'border-divider': "var(--border-divider, #E2EAE5)",

        // Emerald Brand Accents
        'emerald-brand': {
          DEFAULT: "var(--emerald-primary, #087F5B)",
          hover: "var(--emerald-hover, #066B4D)",
          soft: "var(--emerald-soft, #E3F2EB)",
          border: "var(--emerald-border, rgba(8, 127, 91, 0.22))",
        },
        accent: {
          DEFAULT: "var(--emerald-primary, #087F5B)",
          hover: "var(--emerald-hover, #066B4D)",
          ink: "var(--color-accent-ink, #FFFFFF)",
        },

        // Status Semantics
        ok: "var(--color-success, #138A5B)",
        warn: "var(--color-warning, #D58B25)",
        error: "var(--color-error, #D94C58)",
        info: "var(--color-info, #3978C6)",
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
