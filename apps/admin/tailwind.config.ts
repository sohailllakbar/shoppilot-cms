import type { Config } from "tailwindcss";
import containerQueries from "@tailwindcss/container-queries";

const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const colour = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const scale = (name: string) => Object.fromEntries(steps.map((step) => [step, colour(`${name}-${step}`)]));

const config: Config = {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    /* The only colours of the admin. Their numbers are in app/theme.css, once for dark and once for light. */
    colors: {
      transparent: "transparent",
      current: "currentColor",
      white: "#ffffff",
      black: "#000000",
      strong: colour("strong"),
      page: colour("admin-page"),
      bar: colour("admin-bar"),
      ...Object.fromEntries(["zinc", "emerald", "amber", "red", "sky", "violet"].map((name) => [name, scale(name)]))
    },
    extend: {
      borderColor: { DEFAULT: colour("zinc-800") },
      ringColor: { DEFAULT: colour("emerald-500") },
      /**
       * The two smallest steps are bumped a pixel each.
       *
       * At 1x there simply are not many pixels to render a glyph with, and the
       * 12px help text and 10px eyebrows were the styles that read as fuzzy —
       * not because they were badly rendered, but because they were below the
       * size where this screen density can resolve them cleanly. 13px and 11px
       * cost almost no layout space and are noticeably crisper.
       */
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
        xs: ["0.8125rem", { lineHeight: "1.125rem" }]
      }
    }
  },
  // Builder panels (website-builder section editors) sit in a form column
  // whose *rendered* width varies with the live-preview panel next to it,
  // not with the viewport — a viewport media query (`md:grid-cols-3`) can't
  // know that. Container queries (`@md:`, `@lg:`, ...) size grids off the
  // column's own width instead, which is what actually prevents cramped
  // multi-column form fields on real laptop/desktop widths.
  plugins: [containerQueries]
};

export default config;
