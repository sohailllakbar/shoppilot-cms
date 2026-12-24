import type { Config } from "tailwindcss";
import containerQueries from "@tailwindcss/container-queries";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}"],
  theme: {
    extend: {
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
      },}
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
