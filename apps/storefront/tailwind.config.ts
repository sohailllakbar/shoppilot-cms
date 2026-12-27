import { heroBandMaxAspect } from "@shoppilot/shared";
import type { Config } from "tailwindcss";

/**
 * Hero band crop ceilings, generated rather than hand-written.
 *
 * Tailwind's JIT only emits utilities whose class names appear literally in the
 * source, so `min-h-[calc(100vw/2.2)]` can't be built from a variable at the
 * call site. Generating named utilities here instead keeps the class names
 * static (`lg:min-h-hero-standard`) while the divisor behind them comes from
 * @shoppilot/shared — the same module the admin reads to predict how much of a
 * photo a band will crop. Neither side can drift from the other.
 */
const heroBandMinHeights = Object.fromEntries(
  Object.entries(heroBandMaxAspect).map(([band, maxAspect]) => [
    `hero-${band}`,
    `calc(100vw / ${maxAspect})`
  ])
);

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      minHeight: heroBandMinHeights,
      // The look and the colours of the store: see the top of src/index.css and src/lib/look.ts.
      colors: {
        slate: Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((step) => [step, `rgb(var(--grey-${step}) / <alpha-value>)`])),
        page: "rgb(var(--page) / <alpha-value>)",
        soft: "rgb(var(--soft) / <alpha-value>)",
        "photo-ground": "rgb(var(--photo-ground) / <alpha-value>)",
        brand: { DEFAULT: "rgb(var(--brand) / <alpha-value>)", hover: "rgb(var(--brand-hover) / <alpha-value>)", ink: "rgb(var(--brand-ink) / <alpha-value>)" },
        "on-brand": "rgb(var(--on-brand) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)"
      },
      fontFamily: { sans: "var(--font-text)", heading: "var(--font-heading)" },
      borderRadius: { button: "var(--radius-button)", control: "var(--radius-control)", box: "var(--radius-box)", photo: "var(--radius-photo)", thumb: "min(var(--radius-photo), 8px)" }
    }
  },
  plugins: []
};

export default config;
