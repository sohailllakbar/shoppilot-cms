import { cascadeSource } from "../heroCore/cascade";
import { buttonCss, eyebrowRule, hideForDevicesCss, highlightRule, px, responsiveRulesCss, sharedWordsCss, type Rules } from "../heroCore/css";
import { promoBaseCss, promoColorCss } from "../heroCore/promo";
import { pickImageForDevice } from "../heroCore/images";
import { heroBreakpoints, heroFontStacks, heroHeadingFont, heroPhotoFilterCss, heroPresetHeights, heroScreenMinHeight } from "../heroCore/options";
import type { HeroDevice, HeroHeightSetting } from "../heroCore/types";
import { splitColumns, splitPanelFraction } from "./options";
import { photoValues, rowValues, wordsValues } from "./panels";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "./types";

/**
 * Config → stylesheet for a split.
 *
 * Like every hero the split is styled with *container* queries on its own
 * wrapper, so the admin can show a true 390px phone inside a desktop browser
 * using the very same stylesheet the storefront ships. Each panel is addressed
 * by its own id (`[data-panel="…"]`), so a row of two photos or three panels
 * needs no special cases: every panel just gets its own rules.
 *
 * Every value that reaches this file has already been through
 * `normalizeSplitConfig` (numbers clamped, colours reduced to hex, strings to
 * enums, ids to `[a-z0-9-]`), so no merchant-supplied text is ever interpolated
 * into CSS verbatim.
 */

const verticalFlex = { top: "flex-start", middle: "center", bottom: "flex-end" } as const;
const alignFlex = { left: "flex-start", center: "center", right: "flex-end" } as const;
const alignText = { left: "start", center: "center", right: "end" } as const;

/**
 * Inherited sizes are *capped to the panel*. A desktop heading of 52px inherited
 * onto a half-width panel on a tablet, or onto a phone, would overflow, so
 * tablet/mobile fall back to `min(value, a share of the panel's width)` until the
 * merchant sets a deliberate value for that device, at which point their number
 * is used exactly as written. The share is of the container width, scaled by the
 * fraction of the row the panel occupies.
 */
const fitCaps: Record<Exclude<HeroDevice, "desktop">, Record<string, { share: number; floor: number; ofPanel: boolean }>> = {
  tablet: {
    headingSize: { share: 8.4, floor: 28, ofPanel: true },
    descriptionSize: { share: 2.6, floor: 15, ofPanel: true },
    paddingX: { share: 5.5, floor: 0, ofPanel: false },
    paddingY: { share: 7, floor: 0, ofPanel: false }
  },
  mobile: {
    headingSize: { share: 9.6, floor: 24, ofPanel: true },
    descriptionSize: { share: 4.4, floor: 14, ofPanel: true },
    paddingX: { share: 6, floor: 0, ofPanel: false },
    paddingY: { share: 10, floor: 0, ofPanel: false }
  }
};

const heightCaps = { tablet: 90, mobile: 140 } as const;

const sizedValue = (value: number, device: HeroDevice, own: boolean, key: string, panelFraction: number): string => {
  if (device === "desktop" || own) return px(value);
  const cap = fitCaps[device][key];
  if (!cap) return px(value);
  const share = Math.round(cap.share * (cap.ofPanel ? panelFraction : 1) * 100) / 100;
  const limit = cap.floor > 0 ? `max(${px(cap.floor)},${share}cqw)` : `${share}cqw`;
  return `min(${px(value)},${limit})`;
};

/** The `min-height` a height setting asks for ("0" when the photo's own shape decides instead). */
const heightExpression = (height: HeroHeightSetting, device: HeroDevice, own: boolean): string => {
  const { preset, custom } = height;
  if (preset === "image") return "0";
  if (preset === "screen") return `max(${px(heroScreenMinHeight[device])},calc(var(--spl-vh,100svh) - var(--spl-offset,0px)))`;
  if (preset === "custom") {
    if (device !== "desktop" && !own) return `min(${px(custom)},${heightCaps[device]}cqw)`;
    return px(custom);
  }
  // On a phone the photo is capped near a square, so the headline is already
  // visible on the first screen instead of hiding below a tall picture.
  if (device === "mobile" && !own) return `min(${px(heroPresetHeights[device][preset])},104cqw)`;
  return px(heroPresetHeights[device][preset]);
};

const photoRules = (panel: SplitPhotoPanel, device: HeroDevice, stacked: boolean, height: HeroHeightSetting, heightOwn: boolean, order: number): Rules => {
  const values = photoValues(panel, device);
  const key = `[data-panel="${panel.id}"]`;
  const image = pickImageForDevice(panel.images, device);
  const ratio = image && image.width > 0 && image.height > 0 ? `${image.width} / ${image.height}` : "16 / 9";

  return {
    [key]: {
      "min-height": stacked ? heightExpression(height, device, heightOwn) : "0",
      "aspect-ratio": height.preset === "image" ? ratio : "auto",
      order: String(order)
    },
    [`${key} .spl__img`]: {
      "object-position": `${values.focal.x}% ${values.focal.y}%`,
      "transform-origin": `${values.focal.x}% ${values.focal.y}%`,
      transform: values.zoom > 100 ? `scale(${values.zoom / 100})` : "none"
    }
  };
};

const wordsRules = (config: SplitConfig, panel: SplitWordsPanel, index: number, device: HeroDevice, stacked: boolean, order: number): Rules => {
  const v = { ...wordsValues(panel, device) };
  const row = rowValues(config, device);
  const key = `[data-panel="${panel.id}"]`;
  const fraction = stacked ? 1 : splitPanelFraction(row.ratio, config.panels.length, index);
  const own = (valueKey: string) => device === "desktop" || cascadeSource(panel.responsive, device, valueKey as keyof typeof v) === "own";
  const sized = (valueKey: "headingSize" | "descriptionSize" | "paddingX" | "paddingY") =>
    sizedValue(v[valueKey], device, own(valueKey), valueKey, fraction);
  // Phone-native defaults where the merchant hasn't chosen for phones: big,
  // full-width, stacked buttons that are easy to hit with a thumb.
  if (device === "mobile") {
    if (!own("buttonsFullWidth")) v.buttonsFullWidth = true;
    if (!own("buttonsLayout")) v.buttonsLayout = "stacked";
  }
  const stackedButtons = v.buttonsLayout === "stacked";
  const buttonsAlign = panel.buttons.align === "auto" ? v.align : panel.buttons.align;

  return {
    [key]: {
      "padding-inline": sized("paddingX"),
      "padding-block": sized("paddingY"),
      "justify-content": verticalFlex[v.position],
      "align-items": alignFlex[v.align],
      order: String(order)
    },
    [`${key} .spl__content`]: {
      "max-width": `min(${px(v.contentMaxWidth)},100%)`,
      "text-align": alignText[v.align],
      "align-items": alignFlex[v.align],
      gap: px(v.contentGap)
    },
    [`${key} .spl__heading`]: { "font-size": sized("headingSize") },
    [`${key} .spl__desc`]: { "font-size": sized("descriptionSize"), display: v.showDescription ? "block" : "none" },
    [`${key} .spl__eyebrow`]: { display: v.showEyebrow ? "block" : "none" },
    [`${key} .spl__hl`]: { display: v.showHighlight ? (panel.content.highlightPlacement === "newline" ? "block" : "inline") : "none" },
    [`${key} .spl__buttons`]: {
      display: v.showPrimaryButton || v.showSecondaryButton ? "flex" : "none",
      "flex-direction": stackedButtons ? "column" : "row",
      "justify-content": stackedButtons ? "flex-start" : alignFlex[buttonsAlign],
      "align-items": stackedButtons ? (v.buttonsFullWidth ? "stretch" : alignFlex[buttonsAlign]) : "stretch",
      width: v.buttonsFullWidth ? "100%" : "auto"
    },
    [`${key} .spl__btn`]: {
      flex: v.buttonsFullWidth && !stackedButtons ? "1 1 0" : "0 1 auto",
      width: v.buttonsFullWidth && stackedButtons ? "100%" : "auto"
    },
    [`${key} .spl__btn--primary`]: { display: v.showPrimaryButton ? "inline-flex" : "none" },
    [`${key} .spl__btn--secondary`]: { display: v.showSecondaryButton ? "inline-flex" : "none" }
  };
};

const deviceRules = (config: SplitConfig, device: HeroDevice): Rules => {
  const row = rowValues(config, device);
  const stacked = row.arrangement === "stacked";
  const heightOwn = device === "desktop" || cascadeSource(config.row.responsive, device, "height") === "own";
  const columns = stacked
    ? "minmax(0,1fr)"
    : splitColumns(row.ratio, config.panels.length)
        .map((share) => `minmax(0,${share}fr)`)
        .join(" ");

  const rules: Rules = {
    ".spl__row": {
      "grid-template-columns": columns,
      gap: px(config.row.gap),
      "min-height": stacked ? "0" : heightExpression(row.height, device, heightOwn)
    }
  };

  config.panels.forEach((panel, index) => {
    // Stacked, the photo or the words come first as the merchant chose; side by
    // side, every panel keeps its place in the order they were written in.
    const order = !stacked ? 0 : (panel.kind === "photo") === (row.stackOrder === "photo_first") ? 0 : 1;
    Object.assign(
      rules,
      panel.kind === "photo"
        ? photoRules(panel, device, stacked, row.height, heightOwn, order)
        : wordsRules(config, panel, index, device, stacked, order)
    );
  });

  return rules;
};

const staticCss =
  ".spl-host{container-type:inline-size;container-name:spl;display:block;width:100%}" +
  ".spl-host *,.spl-host *::before,.spl-host *::after{box-sizing:border-box}" +
  ".spl{display:block;position:relative}" +
  ".spl__row{display:grid;width:100%;margin-inline:auto}" +
  ".spl__panel{position:relative;min-width:0;overflow:hidden;isolation:isolate}" +
  ".spl__img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none}" +
  ".spl__panel--words{display:flex;flex-direction:column}" +
  ".spl__content{display:flex;flex-direction:column;width:100%;min-width:0;overflow-wrap:anywhere}" +
  ".spl__eyebrow,.spl__heading,.spl__desc{margin:0}" +
  // `pre-line` keeps the line breaks a merchant types while still collapsing
  // runs of spaces and wrapping.
  ".spl__heading{text-wrap:balance;white-space:pre-line}" +
  ".spl__desc{text-wrap:pretty;white-space:pre-line;line-height:1.55}" +
  ".spl__buttons{display:flex;flex-wrap:wrap}" +
  sharedWordsCss("spl", "spl") +
  promoBaseCss("spl") +
  ".spl__promo{display:flex;flex-direction:column;gap:inherit;align-items:inherit}" +
  "@keyframes spl-kenburns{from{transform:scale(1)}to{transform:scale(1.1)}}" +
  "@media (prefers-reduced-motion:reduce){.spl__btn{transition:none}.spl__img--zoom{animation:none!important}}";

/** Scope names are generated by us, but anything reaching a selector is reduced to a safe class token. */
export const safeSplitScope = (value: string): string => `spl-${value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "main"}`;

export const buildSplitCss = (config: SplitConfig, scopeKey = "main"): string => {
  const scope = safeSplitScope(scopeKey);
  const { frame } = config.row;
  // Panels that touch look like one card: only its outside corners are rounded, with no notches in the middle.
  const outerRadius = config.panels[0]?.radius ?? 0;
  const joined = config.row.gap === 0 && config.panels.length > 1 && config.panels.every((panel) => panel.radius === outerRadius);
  const corners = (radius: number) => px(joined ? 0 : radius);
  const frameWidth = frame.width === "full" ? "none" : frame.width === "contained" ? "1280px" : px(frame.customWidth);
  const sectionPadding = (inline: string) => `.${scope} .spl{padding-inline:${inline}}`;

  let scoped =
    `.${scope} .spl{margin-top:${px(frame.marginTop)};margin-bottom:${px(frame.marginBottom)}}` +
    (frame.width === "contained"
      ? sectionPadding("32px") +
        `@container spl (width < ${heroBreakpoints.tabletBelow}px){${sectionPadding("24px")}}` +
        `@container spl (width < ${heroBreakpoints.mobileBelow}px){${sectionPadding("16px")}}`
      : "") +
    `.${scope} .spl__row{max-width:${frameWidth}${joined ? `;overflow:hidden;border-radius:${px(outerRadius)}` : ""}}`;

  for (const panel of config.panels) {
    const key = `.${scope} [data-panel="${panel.id}"]`;
    if (panel.kind === "photo") {
      scoped +=
        `${key}{background-color:${panel.fallbackColor};border-radius:${corners(panel.radius)}}` +
        `${key} .spl__img{object-fit:${panel.fit};filter:${heroPhotoFilterCss[panel.look.filter]}}` +
        (panel.look.kenBurns ? `${key} .spl__img--zoom{animation:spl-kenburns 22s ease-in-out infinite alternate}` : "");
      continue;
    }

    const { typography } = panel;
    scoped +=
      `${key}{background-color:${panel.background.color};border-radius:${corners(panel.radius)}}` +
      `${key} .spl__content{font-family:${heroFontStacks[typography.fontFamily]}}` +
      `${key} .spl__eyebrow{${eyebrowRule(typography.eyebrowSize, typography.eyebrowColor, typography.eyebrowUppercase, typography.eyebrowStyle)}}` +
      `${key} .spl__heading{${heroHeadingFont(typography.fontFamily, typography.headingWeight)}line-height:${typography.headingLineHeight};` +
      `letter-spacing:${typography.headingLetterSpacing / 1000}em;color:${typography.headingColor}` +
      `${typography.headingUppercase ? ";text-transform:uppercase" : ""}${typography.headingItalic ? ";font-style:italic" : ""}}` +
      `${key} .spl__hl{${highlightRule(typography.highlightStyle, typography.highlightColor)}}` +
      promoColorCss(scope, "spl", panel.promo, typography.headingColor, ` [data-panel="${panel.id}"]`) +
      `${key} .spl__desc{color:${typography.descriptionColor}}` +
      `${key} .spl__buttons{gap:${px(panel.buttons.gap)}}` +
      buttonCss(scope, "spl", "primary", panel.buttons.primary, `[data-panel="${panel.id}"]`) +
      buttonCss(scope, "spl", "secondary", panel.buttons.secondary, `[data-panel="${panel.id}"]`);
  }

  return (
    staticCss +
    scoped +
    responsiveRulesCss(scope, "spl", deviceRules(config, "desktop"), deviceRules(config, "tablet"), deviceRules(config, "mobile")) +
    hideForDevicesCss(scope, "spl", ".spl", config.visibility.devices)
  );
};
