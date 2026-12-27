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
      // The store's own colours from Settings; see src/lib/brand.ts.
      colors: {
        brand: { DEFAULT: "rgb(var(--brand) / <alpha-value>)", hover: "rgb(var(--brand-hover) / <alpha-value>)", ink: "rgb(var(--brand-ink) / <alpha-value>)" },
        "on-brand": "rgb(var(--on-brand) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        "on-accent": "rgb(var(--on-accent) / <alpha-value>)"
      },
      // The look of the store: see the top of src/index.css.
      fontFamily: { sans: "var(--font-text)", heading: "var(--font-heading)" },
      borderRadius: { control: "var(--radius-control)", box: "var(--radius-box)", photo: "var(--radius-photo)" }
    }
  },
  plugins: []
};

export default config;
