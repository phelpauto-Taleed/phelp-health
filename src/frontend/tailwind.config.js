import typography from "@tailwindcss/typography";
import containerQueries from "@tailwindcss/container-queries";
import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["index.html", "src/**/*.{js,ts,jsx,tsx,html,css}"],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "oklch(var(--border))",
        input: "oklch(var(--input))",
        ring: "oklch(var(--ring) / <alpha-value>)",
        background: "oklch(var(--background))",
        foreground: "oklch(var(--foreground))",
        primary: {
          DEFAULT: "oklch(var(--primary) / <alpha-value>)",
          foreground: "oklch(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "oklch(var(--secondary) / <alpha-value>)",
          foreground: "oklch(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "oklch(var(--destructive) / <alpha-value>)",
          foreground: "oklch(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "oklch(var(--success) / <alpha-value>)",
          foreground: "oklch(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "oklch(var(--warning) / <alpha-value>)",
          foreground: "oklch(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "oklch(var(--info) / <alpha-value>)",
          foreground: "oklch(var(--info-foreground))",
        },
        pending: {
          DEFAULT: "oklch(var(--pending) / <alpha-value>)",
          foreground: "oklch(var(--pending-foreground))",
        },
        muted: {
          DEFAULT: "oklch(var(--muted) / <alpha-value>)",
          foreground: "oklch(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "oklch(var(--accent) / <alpha-value>)",
          foreground: "oklch(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "oklch(var(--popover))",
          foreground: "oklch(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "oklch(var(--card))",
          foreground: "oklch(var(--card-foreground))",
        },
        dhi: {
          background: "oklch(var(--dhi-background))",
          card: "oklch(var(--dhi-card))",
          surface: "oklch(var(--dhi-surface-elevated))",
          "text-primary": "oklch(var(--dhi-text-primary))",
          "text-secondary": "oklch(var(--dhi-text-secondary))",
          border: "oklch(var(--dhi-border))",
          "status-covered": "oklch(var(--dhi-status-covered))",
          "status-pending": "oklch(var(--dhi-status-pending))",
          "status-preauth": "oklch(var(--dhi-status-preauth))",
          "status-rejected": "oklch(var(--dhi-status-rejected))",
        },
        chart: {
          1: "oklch(var(--chart-1))",
          2: "oklch(var(--chart-2))",
          3: "oklch(var(--chart-3))",
          4: "oklch(var(--chart-4))",
          5: "oklch(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "oklch(var(--sidebar))",
          foreground: "oklch(var(--sidebar-foreground))",
          primary: "oklch(var(--sidebar-primary))",
          "primary-foreground": "oklch(var(--sidebar-primary-foreground))",
          accent: "oklch(var(--sidebar-accent))",
          "accent-foreground": "oklch(var(--sidebar-accent-foreground))",
          border: "oklch(var(--sidebar-border))",
          ring: "oklch(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(0,0,0,0.05)",
        subtle: "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-crimson": "0 4px 14px 0 oklch(0.55 0.22 25 / 0.25)",
        "shadow-gateway": "0 8px 24px -6px oklch(0.55 0.22 25 / 0.12), 0 2px 6px 0 oklch(0.18 0.02 25 / 0.04)",
        "shadow-map": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-alert": "0 0 0 1px oklch(0.55 0.24 25 / 0.3), 0 8px 24px -4px oklch(0.55 0.24 25 / 0.35)",
        "shadow-master": "0 4px 14px 0 oklch(0.78 0.14 75 / 0.35)",
        "shadow-chat": "0 10px 30px -6px oklch(0.18 0.02 25 / 0.18), 0 4px 10px 0 oklch(0.18 0.02 25 / 0.08)",
        "shadow-thinking": "0 2px 10px -2px oklch(0.55 0.22 25 / 0.12), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.04)",
        "shadow-facilities-nearest": "0 6px 20px -4px oklch(0.55 0.22 25 / 0.18), 0 2px 6px 0 oklch(0.18 0.02 25 / 0.05)",
        "shadow-portal-dropdown": "0 12px 32px -8px oklch(0.18 0.02 25 / 0.22), 0 4px 10px 0 oklch(0.18 0.02 25 / 0.08), 0 0 0 1px oklch(0.55 0.2 32 / 0.08)",
        "shadow-critical-file": "0 0 0 1px oklch(0.62 0.15 145 / 0.3), 0 10px 28px -6px oklch(0.62 0.15 145 / 0.28), 0 2px 8px 0 oklch(0.18 0.02 25 / 0.06)",
        "shadow-fast-track": "0 0 0 1px oklch(0.78 0.15 70 / 0.35), 0 8px 24px -4px oklch(0.78 0.15 70 / 0.3), 0 2px 6px 0 oklch(0.18 0.02 25 / 0.05)",
        "shadow-dev-toast": "0 12px 32px -8px oklch(0.18 0.02 25 / 0.22), 0 4px 10px 0 oklch(0.18 0.02 25 / 0.08), 0 0 0 1px oklch(0.55 0.22 25 / 0.15)",
        "shadow-dev-pane": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-dev-pane-active": "0 0 0 2px oklch(0.55 0.22 25 / 0.5), 0 4px 14px -2px oklch(0.55 0.22 25 / 0.12)",
        "shadow-dev-drawer": "0 16px 48px -8px oklch(0.18 0.02 25 / 0.28), 0 4px 12px 0 oklch(0.18 0.02 25 / 0.1)",
        "shadow-dev-suite-card": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04), 0 0 0 1px oklch(0.55 0.22 25 / 0.06)",
        "shadow-mkt-pane": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-mkt-preview": "0 2px 10px -2px oklch(0.55 0.22 25 / 0.12), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.04)",
        "shadow-mkt-calendar-today": "0 0 0 2px oklch(0.55 0.22 25 / 0.5), 0 4px 14px -2px oklch(0.55 0.22 25 / 0.18)",
        "shadow-mkt-integ": "0 4px 14px 0 oklch(0.55 0.22 25 / 0.12), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.05)",
        "shadow-mkt-provider": "0 0 0 1px oklch(0.55 0.22 25 / 0.2), 0 6px 20px -4px oklch(0.55 0.22 25 / 0.15)",
        "shadow-doctor-hero": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-doctor-affiliation": "0 4px 14px 0 oklch(0.55 0.22 25 / 0.12), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.05)",
        "shadow-doctor-request": "0 4px 14px 0 oklch(0.55 0.22 25 / 0.25)",
        "shadow-session-current": "0 0 0 1px oklch(0.55 0.22 25 / 0.3), 0 4px 14px -2px oklch(0.55 0.22 25 / 0.12)",
        "shadow-import-card": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-branch-dragging": "0 12px 28px -6px oklch(0.55 0.22 25 / 0.22), 0 4px 10px 0 oklch(0.18 0.02 25 / 0.08)",
        "shadow-buffer-card": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-mkt-week-slot": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-replay-card": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04)",
        "shadow-replay-control": "0 2px 8px -2px oklch(0.55 0.22 25 / 0.18), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.05)",
        "shadow-preauth-thread": "0 2px 10px -2px oklch(0.55 0.22 25 / 0.12), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.04)",
        "shadow-sig-pad": "0 0 0 1px oklch(0.55 0.22 25 / 0.15), 0 4px 14px -2px oklch(0.55 0.22 25 / 0.1)",
        "ws-card": "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06), 0 1px 2px -1px oklch(0.18 0.02 25 / 0.04), 0 0 0 1px oklch(0.55 0.22 25 / 0.04)",
        "ws-fhir": "0 0 0 1px oklch(0.55 0.22 25 / 0.12), 0 4px 14px -2px oklch(0.18 0.02 25 / 0.08)",
        "dhi": "0 1px 3px oklch(0.20 0.02 250 / 0.08), 0 1px 2px oklch(0.20 0.02 250 / 0.04)",
        "mpesa-vault": "0 0 0 1px oklch(0.55 0.22 25 / 0.18), 0 4px 14px -2px oklch(0.55 0.22 25 / 0.12)",
        "mpesa-ratiba": "0 2px 10px -2px oklch(0.55 0.22 25 / 0.16), 0 1px 3px 0 oklch(0.18 0.02 25 / 0.05)",
        "mpesa-stk": "0 0 0 1px oklch(0.78 0.15 75 / 0.25), 0 4px 14px -2px oklch(0.78 0.15 75 / 0.18)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "pulse-ambulance": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.05)", opacity: "0.85" },
        },
        "fade-in-up": {
          from: { transform: "translateY(20px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "card-select-pop": {
          "0%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.03)" },
          "100%": { transform: "scale(1.02)" },
        },
        "shimmer-pending": {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "pin-drop": {
          "0%": { transform: "translateY(-18px) scale(0.9)", opacity: "0" },
          "60%": { transform: "translateY(2px) scale(1.05)", opacity: "1" },
          "100%": { transform: "translateY(0) scale(1)", opacity: "1" },
        },
        "pin-pulse": {
          "0%": { transform: "scale(0.6)", opacity: "0.55" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        "geocode-shimmer": {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "alert-flash": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.24 25 / 0.5)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.55 0.24 25 / 0)" },
        },
        "countdown-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.04)", opacity: "0.9" },
        },
        "countdown-critical": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.08)", opacity: "0.75" },
        },
        "chat-badge-pop": {
          "0%": { transform: "scale(0)", opacity: "0" },
          "60%": { transform: "scale(1.25)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "master-shimmer": {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "thinking-dot-bounce": {
          "0%, 60%, 100%": { transform: "translateY(0)", opacity: "0.45" },
          "30%": { transform: "translateY(-5px)", opacity: "1" },
        },
        "thinking-hint-fade": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "thinking-bubble-enter": {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "consent-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.55 0.22 25 / 0)" },
        },
        "audit-fade": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "allowance-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.55 0.22 25 / 0)" },
        },
        "settlement-row-fade": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "facilities-count-up": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.92)" },
          "60%": { opacity: "1", transform: "translateY(-2px) scale(1.04)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "facilities-stat-enter": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "facilities-card-enter": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scanner-scanline": {
          "0%": { transform: "translateY(-100%)", opacity: "0.4" },
          "50%": { opacity: "1" },
          "100%": { transform: "translateY(100%)", opacity: "0.4" },
        },
        "scanner-frame-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.62 0.22 25 / 0.55)" },
          "50%": { boxShadow: "0 0 0 4px oklch(0.62 0.22 25 / 0)" },
        },
        "confidence-fill-grow": {
          from: { width: "0%" },
          to: { width: "var(--confidence-target, 100%)" },
        },
        "critical-file-unlock": {
          "0%": { transform: "scale(0.92) translateY(12px)", opacity: "0", filter: "blur(6px)" },
          "60%": { transform: "scale(1.02) translateY(-2px)", opacity: "1", filter: "blur(0)" },
          "100%": { transform: "scale(1) translateY(0)", opacity: "1", filter: "blur(0)" },
        },
        "fast-track-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.78 0.15 70 / 0.5)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.78 0.15 70 / 0)" },
        },
        "photo-progress-enter": {
          from: { strokeDashoffset: "283" },
          to: { strokeDashoffset: "var(--photo-progress-offset, 283)" },
        },
        "photo-render-enter": {
          "0%": { transform: "scale(0.96)", opacity: "0", filter: "blur(8px)" },
          "100%": { transform: "scale(1)", opacity: "1", filter: "blur(0)" },
        },
        "biometric-pulse": {
          "0%, 100%": { transform: "scale(1)", boxShadow: "0 0 0 0 oklch(0.62 0.22 25 / 0.5)" },
          "50%": { transform: "scale(1.06)", boxShadow: "0 0 0 8px oklch(0.62 0.22 25 / 0)" },
        },
        "portal-active-slide": {
          from: { transform: "translateX(-8px)", opacity: "0" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
        "dev-toast-pop": {
          "0%": { transform: "scale(0.85) translateY(12px)", opacity: "0" },
          "60%": { transform: "scale(1.04) translateY(-2px)", opacity: "1" },
          "100%": { transform: "scale(1) translateY(0)", opacity: "1" },
        },
        "dev-drawer-slide": {
          from: { transform: "translateX(100%)", opacity: "0.6" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
        "dev-pane-fade": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "dev-card-fade": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "live-map-route-draw": {
          from: { strokeDashoffset: "200", opacity: "0" },
          to: { strokeDashoffset: "0", opacity: "1" },
        },
        "live-map-waiting-pulse": {
          "0%, 100%": {
            boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.5)",
            transform: "scale(1)",
          },
          "50%": {
            boxShadow: "0 0 0 12px oklch(0.55 0.22 25 / 0)",
            transform: "scale(1.04)",
          },
        },
        "sha-empanel-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.75 0.16 70 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.75 0.16 70 / 0)" },
        },
        "sha-query-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.7 0.17 60 / 0.5)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.7 0.17 60 / 0)" },
        },
        "sha-progress-fill": {
          from: { width: "0%" },
          to: { width: "var(--sha-progress-pct, 0%)" },
        },
        "sha-progress-step-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.5)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.55 0.22 25 / 0)" },
        },
        "mkt-preview-enter": {
          from: { opacity: "0", transform: "translateY(10px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "mkt-calendar-cell-enter": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "mkt-counter-pulse": {
          "0%, 100%": { color: "oklch(0.6 0.14 145 / 1)" },
          "50%": { color: "oklch(0.75 0.16 70 / 1)" },
        },
        "mkt-generate-shimmer": {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "mkt-txn-row-enter": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "mkt-provider-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.55 0.22 25 / 0)" },
        },
        "doctor-rating-fill": {
          from: { width: "0%" },
          to: { width: "var(--rating-target, 0%)" },
        },
        "doctor-slot-pop": {
          "0%": { transform: "scale(0.92)", opacity: "0" },
          "60%": { transform: "scale(1.04)", opacity: "1" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "session-revoke-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.5 0.24 27 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.5 0.24 27 / 0)" },
        },
        "import-row-enter": {
          from: { opacity: "0", transform: "translateY(-6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "import-progress-fill": {
          from: { width: "0%" },
          to: { width: "var(--import-progress-pct, 0%)" },
        },
        "branch-lift": {
          "0%": { transform: "translateY(0) scale(1)", boxShadow: "0 1px 3px 0 oklch(0.18 0.02 25 / 0.06)" },
          "100%": { transform: "translateY(-2px) scale(1.01)", boxShadow: "0 12px 28px -6px oklch(0.55 0.22 25 / 0.22), 0 4px 10px 0 oklch(0.18 0.02 25 / 0.08)" },
        },
        "branch-drop-indicator": {
          "0%, 100%": { opacity: "0.6" },
          "50%": { opacity: "1" },
        },
        "buffer-sparkline-draw": {
          from: { strokeDashoffset: "200", opacity: "0" },
          to: { strokeDashoffset: "0", opacity: "1" },
        },
        "mkt-week-suggestion-enter": {
          from: { opacity: "0", transform: "translateY(10px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "replay-scrub": {
          from: { left: "0%" },
          to: { left: "var(--replay-scrub-pct, 0%)" },
        },
        "replay-waypoint-pulse": {
          "0%, 100%": { transform: "scale(1)", boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.5)" },
          "50%": { transform: "scale(1.15)", boxShadow: "0 0 0 6px oklch(0.55 0.22 25 / 0)" },
        },
        "sig-pending-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.75 0.16 70 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.75 0.16 70 / 0)" },
        },
        "deficit-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.7 0.18 55 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.7 0.18 55 / 0)" },
        },
        "crowdfund-progress-fill": {
          from: { width: "0%" },
          to: { width: "var(--crowdfund-progress-pct, 0%)" },
        },
        "sig-signed-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.6 0.14 145 / 0.45)" },
          "50%": { boxShadow: "0 0 0 5px oklch(0.6 0.14 145 / 0)" },
        },
        "loc-picker-panel-slide": {
          from: { opacity: "0", transform: "translateY(-8px)", maxHeight: "0" },
          to: { opacity: "1", transform: "translateY(0)", maxHeight: "var(--loc-panel-maxh, 480px)" },
        },
        "loc-picker-spinner": {
          to: { transform: "rotate(360deg)" },
        },
        "loc-picker-card-enter": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "ws-submit-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.5)" },
          "50%": { boxShadow: "0 0 0 8px oklch(0.55 0.22 25 / 0)" },
        },
        "ws-queue-enter": {
          from: { opacity: "0", transform: "translateX(-8px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "ws-fhir-line": {
          from: { opacity: "0", transform: "translateY(2px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "dhiPulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        "dhiFade": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "mpesa-stk-pulse": {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.04)", opacity: "0.8" },
        },
        "mpesa-conn-testing": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
        "mpesa-txn-row-enter": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "mpesa-stk-pending-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.78 0.15 75 / 0.4)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.78 0.15 75 / 0)" },
        },
        "health-score-fill": {
          from: { width: "0%" },
          to: { width: "var(--health-score-pct, 0%)" },
        },
        "repair-step-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 oklch(0.55 0.22 25 / 0.5)" },
          "50%": { boxShadow: "0 0 0 6px oklch(0.55 0.22 25 / 0)" },
        },
        "repair-scan-pulse": {
          "0%, 100%": { opacity: "1", transform: "scaleY(1)" },
          "50%": { opacity: "0.5", transform: "scaleY(1.04)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "pulse-ambulance": "pulse-ambulance 1.8s ease-in-out infinite",
        "fade-in-up": "fade-in-up 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "card-select-pop": "card-select-pop 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
        "shimmer-pending": "shimmer-pending 2s linear infinite",
        "pin-drop": "pin-drop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "pin-pulse": "pin-pulse 1.6s ease-out infinite",
        "geocode-shimmer": "geocode-shimmer 1.4s linear infinite",
        "alert-flash": "alert-flash 1.2s ease-in-out infinite",
        "countdown-pulse": "countdown-pulse 1s ease-in-out infinite",
        "countdown-critical": "countdown-critical 0.6s ease-in-out infinite",
        "chat-badge-pop": "chat-badge-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "master-shimmer": "master-shimmer 3s linear infinite",
        "thinking-dot-bounce": "thinking-dot-bounce 1.3s ease-in-out infinite",
        "thinking-hint-fade": "thinking-hint-fade 0.6s cubic-bezier(0.4, 0, 0.2, 1) both",
        "thinking-bubble-enter": "thinking-bubble-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "consent-pulse": "consent-pulse 2.4s ease-in-out infinite",
        "audit-fade": "audit-fade 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "allowance-pulse": "allowance-pulse 2.4s ease-in-out infinite",
        "settlement-row-fade": "settlement-row-fade 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "facilities-count-up": "facilities-count-up 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "facilities-stat-enter": "facilities-stat-enter 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "facilities-card-enter": "facilities-card-enter 0.45s cubic-bezier(0.4, 0, 0.2, 1) both",
        "scanner-scanline": "scanner-scanline 2.2s ease-in-out infinite",
        "scanner-frame-pulse": "scanner-frame-pulse 1.8s ease-in-out infinite",
        "confidence-fill-grow": "confidence-fill-grow 1.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "critical-file-unlock": "critical-file-unlock 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "fast-track-pulse": "fast-track-pulse 1.6s ease-in-out infinite",
        "photo-progress-enter": "photo-progress-enter 0.9s cubic-bezier(0.4, 0, 0.2, 1) both",
        "photo-render-enter": "photo-render-enter 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "biometric-pulse": "biometric-pulse 1.4s ease-in-out infinite",
        "portal-active-slide": "portal-active-slide 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
        "dev-toast-pop": "dev-toast-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "dev-drawer-slide": "dev-drawer-slide 0.35s cubic-bezier(0.4, 0, 0.2, 1) both",
        "dev-pane-fade": "dev-pane-fade 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "dev-card-fade": "dev-card-fade 0.45s cubic-bezier(0.4, 0, 0.2, 1) both",
        "live-map-route-draw":
          "live-map-route-draw 0.9s cubic-bezier(0.4, 0, 0.2, 1) both",
        "live-map-waiting-pulse":
          "live-map-waiting-pulse 1.8s ease-in-out infinite",
        "sha-empanel-pulse": "sha-empanel-pulse 2.4s ease-in-out infinite",
        "sha-query-pulse": "sha-query-pulse 1.8s ease-in-out infinite",
        "sha-progress-fill":
          "sha-progress-fill 0.8s cubic-bezier(0.4, 0, 0.2, 1) both",
        "sha-progress-step-pulse":
          "sha-progress-step-pulse 2s ease-in-out infinite",
        "mkt-preview-enter": "mkt-preview-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mkt-calendar-cell-enter": "mkt-calendar-cell-enter 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mkt-counter-pulse": "mkt-counter-pulse 1.4s ease-in-out infinite",
        "mkt-generate-shimmer": "mkt-generate-shimmer 1.6s linear infinite",
        "mkt-txn-row-enter": "mkt-txn-row-enter 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mkt-provider-pulse": "mkt-provider-pulse 2.4s ease-in-out infinite",
        "doctor-rating-fill": "doctor-rating-fill 1.2s cubic-bezier(0.4, 0, 0.2, 1) both",
        "doctor-slot-pop": "doctor-slot-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        "session-revoke-pulse": "session-revoke-pulse 2.4s ease-in-out infinite",
        "import-row-enter": "import-row-enter 0.5s cubic-bezier(0.4, 0, 0.2, 1) both",
        "import-progress-fill": "import-progress-fill 0.8s cubic-bezier(0.4, 0, 0.2, 1) both",
        "branch-lift": "branch-lift 0.2s cubic-bezier(0.4, 0, 0.2, 1) both",
        "branch-drop-indicator": "branch-drop-indicator 1.2s ease-in-out infinite",
        "buffer-sparkline-draw": "buffer-sparkline-draw 0.9s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mkt-week-suggestion-enter": "mkt-week-suggestion-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "replay-scrub": "replay-scrub 0.3s linear both",
        "replay-waypoint-pulse": "replay-waypoint-pulse 1.6s ease-in-out infinite",
        "sig-pending-pulse": "sig-pending-pulse 2.4s ease-in-out infinite",
        "sig-signed-pulse": "sig-signed-pulse 2.4s ease-in-out infinite",
        "deficit-pulse": "deficit-pulse 2.4s ease-in-out infinite",
        "crowdfund-progress-fill":
          "crowdfund-progress-fill 0.9s cubic-bezier(0.4, 0, 0.2, 1) both",
        "loc-picker-panel-slide": "loc-picker-panel-slide 0.3s cubic-bezier(0.4, 0, 0.2, 1) both",
        "loc-picker-spinner": "loc-picker-spinner 0.7s linear infinite",
        "loc-picker-card-enter": "loc-picker-card-enter 0.35s cubic-bezier(0.4, 0, 0.2, 1) both",
        "ws-submit-pulse": "ws-submit-pulse 2s ease-in-out infinite",
        "ws-queue-enter": "ws-queue-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "ws-fhir-line": "ws-fhir-line 0.25s ease-out both",
        "dhi-pulse": "dhiPulse 2s ease-in-out infinite",
        "dhi-fade": "dhiFade 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mpesa-stk-pulse": "mpesa-stk-pulse 1.8s ease-in-out infinite",
        "mpesa-conn-testing": "mpesa-conn-testing 1.4s ease-in-out infinite",
        "mpesa-txn-row-enter": "mpesa-txn-row-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1) both",
        "mpesa-stk-pending-pulse": "mpesa-stk-pending-pulse 1.6s ease-in-out infinite",
        "health-score-fill": "health-score-fill 1.2s cubic-bezier(0.4, 0, 0.2, 1) both",
        "repair-step-pulse": "repair-step-pulse 1.8s ease-in-out infinite",
        "repair-scan-pulse": "repair-scan-pulse 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [typography, containerQueries, animate],
};
