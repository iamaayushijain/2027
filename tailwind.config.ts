import type { Config } from "tailwindcss";

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        sidebar: v("sidebar"),
        fg: v("fg"),
        muted: v("muted"),
        faint: v("faint"),
        accent: v("accent"),
        callout: v("callout"),
        card: v("card"),
        peach: v("peach"),
        mint: v("mint"),
        sky: v("sky"),
        butter: v("butter"),
        blush: v("blush"),
        lilac: v("lilac"),
        line: "var(--line)",
        hover: "var(--hover)",
        pressed: "var(--pressed)",
      },
      fontFamily: {
        sans: [
          "var(--font-nunito)",
          "ui-rounded",
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Inter",
          "Helvetica",
          '"Apple Color Emoji"',
          "Arial",
          "sans-serif",
        ],
        serif: ["Lyon-Text", "Georgia", "ui-serif", "serif"],
        hand: ["var(--font-hand)", "cursive"],
      },
      borderRadius: { sm: "6px", DEFAULT: "8px", md: "12px", lg: "16px", xl: "20px", "2xl": "24px" },
      boxShadow: {
        pop: "0 0 0 1px rgba(60,30,90,0.05), 0 4px 10px rgba(60,30,90,0.08), 0 16px 40px rgba(60,30,90,0.16)",
        soft: "0 1px 2px rgba(60,30,90,0.04), 0 6px 20px rgba(60,30,90,0.06)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-in-right": { from: { transform: "translateX(24px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
        "slide-up": { from: { transform: "translateY(6px)", opacity: "0" }, to: { transform: "none", opacity: "1" } },
        pop: { "0%": { transform: "scale(0.8)" }, "60%": { transform: "scale(1.15)" }, "100%": { transform: "scale(1)" } },
        float: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
      },
      animation: {
        "fade-in": "fade-in 150ms ease-out",
        "slide-in-right": "slide-in-right 200ms ease-out",
        "slide-up": "slide-up 180ms ease-out both",
        pop: "pop 260ms cubic-bezier(.3,1.6,.5,1)",
        float: "float 4s ease-in-out infinite",
        marquee: "marquee 45s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
