import { contrastRatio, isHexColor, withAlpha } from "./colors";
import { heroBreakpoints } from "./options";
import type { HeroButton, HeroEyebrowStyle, HeroHighlightStyle } from "./types";

/**
 * Stylesheet building blocks shared by every hero style.
 *
 * A style's stylesheet is generated from its configuration and injected next to
 * the markup. Container queries on the hero's own wrapper (not viewport media
 * queries) decide the layout, which is what lets the admin preview show a true
 * 390px phone inside a desktop browser window using the very same stylesheet the
 * storefront ships. Every value that reaches these helpers has already been
 * through the style's normalizer (numbers clamped, colours reduced to hex,
 * strings to enums), so no merchant-supplied text is ever interpolated into CSS.
 */

const { mobileBelow, tabletBelow } = heroBreakpoints;

export type Rules = Record<string, Record<string, string>>;

export const px = (value: number) => `${Math.round(value * 100) / 100}px`;

export const rulesToCss = (scope: string, rules: Rules): string =>
  Object.entries(rules)
    .filter(([, declarations]) => Object.keys(declarations).length > 0)
    .map(([selector, declarations]) => {
      const body = Object.entries(declarations)
        .map(([property, value]) => `${property}:${value}`)
        .join(";");
      return `.${scope} ${selector}{${body}}`;
    })
    .join("");

/** The declarations in `next` that differ from `previous`, so each breakpoint only restates what changed. */
export const diffRules = (previous: Rules, next: Rules): Rules => {
  const result: Rules = {};
  for (const [selector, declarations] of Object.entries(next)) {
    for (const [property, value] of Object.entries(declarations)) {
      if (previous[selector]?.[property] !== value) {
        (result[selector] ??= {})[property] = value;
      }
    }
  }
  return result;
};

/**
 * Desktop rules as they are, then only what changes for tablet (below 1024px of
 * container width) and for mobile (below 640px).
 */
export const responsiveRulesCss = (scope: string, container: string, desktop: Rules, tablet: Rules, mobile: Rules): string =>
  rulesToCss(scope, desktop) +
  `@container ${container} (width < ${tabletBelow}px){${rulesToCss(scope, diffRules(desktop, tablet))}}` +
  `@container ${container} (width < ${mobileBelow}px){${rulesToCss(scope, diffRules(tablet, mobile))}}`;

/** Hides `selector` on the devices the merchant switched off. */
export const hideForDevicesCss = (
  scope: string,
  container: string,
  selector: string,
  devices: { desktop: boolean; tablet: boolean; mobile: boolean }
): string =>
  [
    !devices.mobile ? `@container ${container} (width < ${mobileBelow}px){.${scope} ${selector}{display:none}}` : "",
    !devices.tablet ? `@container ${container} (width >= ${mobileBelow}px) and (width < ${tabletBelow}px){.${scope} ${selector}{display:none}}` : "",
    !devices.desktop ? `@container ${container} (width >= ${tabletBelow}px){.${scope} ${selector}{display:none}}` : ""
  ].join("");

/** White or near-black, whichever reads better on `background` — for the "fill" hover. */
export const readableOn = (background: string): string => {
  const onDark = contrastRatio("#ffffff", background);
  const onLight = contrastRatio("#111827", background);
  if (onDark === null || onLight === null) return "#ffffff";
  return onDark >= onLight ? "#ffffff" : "#111827";
};

const buttonSizes = {
  sm: { padding: "9px 18px", font: "14px", min: "40px" },
  md: { padding: "12px 26px", font: "15px", min: "46px" },
  lg: { padding: "15px 34px", font: "16px", min: "52px" }
} as const;

/**
 * The look of one button. `prefix` is the style's class prefix (`toi`, `spl`):
 * the rule targets `.<scope> .<prefix>__btn--<name>`. `within` narrows it to one
 * part of the hero (a Split panel's `[data-panel="words"]`) when a hero has more
 * than one set of buttons.
 */
export const buttonCss = (scope: string, prefix: string, name: "primary" | "secondary", button: HeroButton, within = ""): string => {
  const selector = `.${scope}${within ? ` ${within}` : ""} .${prefix}__btn--${name}`;
  const size = buttonSizes[button.size];
  const { variant } = button;
  const borderWidth = variant === "text" ? 0 : variant === "outline" ? Math.max(1, button.borderWidth) : button.borderWidth;
  const background = variant === "solid" ? button.background : "transparent";
  const borderColor = variant === "text" ? "transparent" : button.borderColor;
  const padding = variant === "text" ? `${size.padding.split(" ")[0]} 4px` : size.padding;

  const base =
    `${selector}{padding:${padding};font-size:${size.font};min-height:${size.min};` +
    `color:${button.color};background:${background};border:${borderWidth}px solid ${borderColor};` +
    `border-radius:${px(button.radius)};` +
    `${variant === "text" ? "text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px;" : ""}}`;

  let hover = "";
  if (button.hover === "lift") {
    hover = `${selector}:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(0,0,0,0.28)}`;
  } else if (button.hover === "darken") {
    hover = `${selector}:hover{filter:brightness(0.86)}`;
  } else if (button.hover === "fill") {
    if (variant === "solid") {
      hover = `${selector}:hover{background:${button.color};color:${isHexColor(button.background) ? button.background : readableOn(button.color)};border-color:${button.color}}`;
    } else if (variant === "outline") {
      const fill = isHexColor(button.borderColor) ? button.borderColor : button.color;
      hover = `${selector}:hover{background:${fill};color:${readableOn(fill)}}`;
    } else {
      hover = `${selector}:hover{text-decoration-thickness:2px}`;
    }
  }

  return base + hover;
};

/**
 * The static rules every style's buttons and per-device words share: the button
 * shell and its focus ring, the "which words show at this width" switch, and
 * reduced motion. `prefix` is the style's class prefix.
 */
export const sharedWordsCss = (prefix: string, container: string): string =>
  `.${prefix}__btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;max-width:100%;font-weight:600;line-height:1.25;text-align:center;text-decoration:none;cursor:pointer;` +
  "transition:transform .18s ease,box-shadow .18s ease,background-color .18s ease,color .18s ease,filter .18s ease;-webkit-tap-highlight-color:transparent}" +
  `.${prefix}__btn svg{flex:none;width:1.15em;height:1.15em}` +
  `.${prefix}__btn:focus-visible{outline:3px solid #fff;outline-offset:3px;box-shadow:0 0 0 6px rgba(0,0,0,0.55)}` +
  `@container ${container} (width < ${tabletBelow}px){.${prefix}__btn{min-height:44px}}` +
  // Words written separately for tablet or mobile are all in the page; the
  // container width decides which set is shown. `contents` keeps the wrapper
  // out of the layout, so the text flows exactly as if it were written inline.
  `.${prefix}__v{display:contents}.${prefix}__v--t,.${prefix}__v--m{display:none}` +
  `@container ${container} (width < ${tabletBelow}px){.${prefix}__v--d{display:none}.${prefix}__v--t{display:contents}}` +
  `@container ${container} (width < ${mobileBelow}px){.${prefix}__v--t{display:none}.${prefix}__v--m{display:contents}}`;

/** How the highlighted words of a heading are drawn. */
export const highlightRule = (style: HeroHighlightStyle, color: string): string => {
  if (style === "underline") return `text-decoration:underline;text-decoration-color:${color};text-decoration-thickness:0.08em;text-underline-offset:0.14em`;
  if (style === "marker") return `background:linear-gradient(transparent 58%,${withAlpha(color, 55)} 58%);box-decoration-break:clone;-webkit-box-decoration-break:clone`;
  if (style === "italic") return `color:${color};font-style:italic`;
  return `color:${color}`;
};

/** The small label above a heading: plain text, a filled pill or an outlined pill. */
export const eyebrowRule = (size: number, color: string, uppercase: boolean, style: HeroEyebrowStyle): string =>
  `font-size:${px(size)};font-weight:700;letter-spacing:0.2em;line-height:1.3;color:${color};text-transform:${uppercase ? "uppercase" : "none"}` +
  (style === "plain"
    ? ""
    : `;width:fit-content;max-width:100%;padding:0.55em 1.1em;border-radius:999px;` +
      (style === "pill" ? `background:${withAlpha(color, 18)};` : `border:1px solid ${color};`));
