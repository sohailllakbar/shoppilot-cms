import { contrastRatio, withAlpha } from "./colors";
import { buttonCss, highlightRule, hideForDevicesCss, px, responsiveRulesCss, sharedWordsCss, type Rules } from "../heroCore/css";
import { imageForDevice } from "./images";
import {
  heroBreakpoints,
  heroFontStacks,
  heroHeadingFont,
  heroPhotoFilterCss,
  heroPresetHeights,
  heroScreenMinHeight,
  heroTextShadowCss
} from "./options";
import { overlayBackground } from "./overlay";
import { resolveDeviceValues, valueSource } from "./responsive";
import type { HeroDevice, HeroDeviceValues, HeroPosition, TextOverImageConfig } from "./types";

/**
 * Config → stylesheet.
 *
 * The hero is styled with *container* queries on its own wrapper, not viewport
 * media queries. That is what lets the admin show a true 390px phone layout
 * inside a desktop browser window using the very same stylesheet the storefront
 * ships: the layout reacts to the width of the box it is in.
 *
 * Every value that reaches this file has already been through
 * `normalizeConfig` (numbers clamped, colours reduced to hex, strings to
 * enums), and colours are re-emitted via `withAlpha` — so no merchant-supplied
 * text is ever interpolated into CSS verbatim.
 */

const positionFlex: Record<HeroPosition, { justify: string; align: string }> = {
  top_left: { justify: "flex-start", align: "flex-start" },
  top_center: { justify: "center", align: "flex-start" },
  top_right: { justify: "flex-end", align: "flex-start" },
  center_left: { justify: "flex-start", align: "center" },
  center: { justify: "center", align: "center" },
  center_right: { justify: "flex-end", align: "center" },
  bottom_left: { justify: "flex-start", align: "flex-end" },
  bottom_center: { justify: "center", align: "flex-end" },
  bottom_right: { justify: "flex-end", align: "flex-end" }
};

const alignFlex = { left: "flex-start", center: "center", right: "flex-end" } as const;
const alignText = { left: "start", center: "center", right: "end" } as const;

/**
 * Inherited sizes are *capped to the container*. A desktop heading of 64px
 * inherited onto a 390px phone would overflow, so tablet/mobile fall back to
 * `min(value, a share of the container width)` until the merchant sets a
 * deliberate value for that device — at which point their number is used
 * exactly as written. This is what lets a brand-new hero look right on a phone
 * with zero overrides, without ever overriding an explicit choice.
 */
const fitCaps: Record<Exclude<HeroDevice, "desktop">, Record<string, { share: number; floor: number }>> = {
  tablet: {
    headingSize: { share: 8.4, floor: 28 },
    descriptionSize: { share: 2.6, floor: 15 },
    paddingX: { share: 5.5, floor: 0 },
    paddingY: { share: 7, floor: 0 }
  },
  mobile: {
    headingSize: { share: 9.6, floor: 24 },
    descriptionSize: { share: 4.4, floor: 14 },
    paddingX: { share: 6, floor: 0 },
    paddingY: { share: 10, floor: 0 }
  }
};

const heightCaps = { tablet: 90, mobile: 140 } as const;

const sized = (config: TextOverImageConfig, device: HeroDevice, values: HeroDeviceValues, key: "headingSize" | "descriptionSize" | "paddingX" | "paddingY") => {
  const value = values[key];
  if (device === "desktop" || valueSource(config, device, key) === "own") return px(value);
  const cap = fitCaps[device][key];
  if (!cap) return px(value);
  const limit = cap.floor > 0 ? `max(${px(cap.floor)},${cap.share}cqw)` : `${cap.share}cqw`;
  return `min(${px(value)},${limit})`;
};

const frameHeightRules = (config: TextOverImageConfig, device: HeroDevice, values: HeroDeviceValues): Record<string, string> => {
  const { preset, custom } = values.height;

  if (preset === "image") {
    const image = imageForDevice(config, device);
    const ratio = image && image.width > 0 && image.height > 0 ? image.height / image.width : 9 / 16;
    return {
      "min-height": "0",
      "max-height": "calc(var(--toi-vh,100svh) * 1.2)",
      "--toi-ratio": `${Math.round(ratio * 10000) / 100}%`
    };
  }

  const base = { "max-height": "none", "--toi-ratio": "0%" };

  if (preset === "screen") {
    return { ...base, "min-height": `max(${px(heroScreenMinHeight[device])},calc(var(--toi-vh,100svh) - var(--toi-offset,0px)))` };
  }

  if (preset === "custom") {
    if (device !== "desktop" && valueSource(config, device, "height") !== "own") {
      return { ...base, "min-height": `min(${px(custom)},${heightCaps[device]}cqw)` };
    }
    return { ...base, "min-height": px(custom) };
  }

  // Untouched on a phone or tablet, a preset height grows to a portrait-ish
  // proportion of the width, so the hero fills the first screen like a native
  // fashion app instead of a thin desktop strip. An explicit height wins.
  const preset_px = px(heroPresetHeights[device][preset]);
  if (device !== "desktop" && valueSource(config, device, "height") !== "own") {
    return { ...base, "min-height": `max(${preset_px},${device === "mobile" ? 118 : 62}cqw)` };
  }
  return { ...base, "min-height": preset_px };
};

const buttonsAlignment = (config: TextOverImageConfig, values: HeroDeviceValues) =>
  config.buttons.align === "auto" ? values.textAlign : config.buttons.align;

const deviceRules = (config: TextOverImageConfig, device: HeroDevice): Rules => {
  const v = { ...resolveDeviceValues(config, device) };
  if (device === "mobile") {
    // Phone-native defaults, only where the merchant has not decided for phones:
    // words sit low on the photo (thumb zone) and the two buttons stack full width.
    if (valueSource(config, device, "contentPosition") !== "own") {
      v.contentPosition = v.contentPosition.replace(/^(top|center)(?=_|$)/, "bottom").replace(/^bottom$/, "bottom_center") as typeof v.contentPosition;
      if (v.contentPosition === "center") v.contentPosition = "bottom_center";
    }
    if (valueSource(config, device, "buttonsFullWidth") !== "own") v.buttonsFullWidth = true;
    if (valueSource(config, device, "buttonsLayout") !== "own") v.buttonsLayout = "stacked";
  }
  const flex = positionFlex[v.contentPosition];
  const textAlign = v.textAlign;
  const buttonsAlign = buttonsAlignment(config, v);
  const stacked = v.buttonsLayout === "stacked";

  return {
    ".toi__frame": frameHeightRules(config, device, v),
    ".toi__ratio": { "padding-bottom": v.height.preset === "image" ? "var(--toi-ratio)" : "0" },
    ".toi__inner": {
      // On a very wide screen the words line up with the store's logo instead of sitting far out at the edge.
      "padding-inline": device === "desktop"
        ? `max(${sized(config, device, v, "paddingX")},calc((100% - 1360px) / 2))`
        : sized(config, device, v, "paddingX"),
      "padding-block": sized(config, device, v, "paddingY"),
      "justify-content": flex.justify,
      "align-items": flex.align
    },
    ".toi__content": {
      "max-width": `min(${px(v.contentMaxWidth)},100%)`,
      "text-align": alignText[textAlign],
      "align-items": alignFlex[textAlign],
      gap: px(v.contentGap)
    },
    ".toi__heading": { "font-size": sized(config, device, v, "headingSize") },
    ".toi__desc": { "font-size": sized(config, device, v, "descriptionSize"), display: v.showDescription ? "block" : "none" },
    ".toi__eyebrow": { display: v.showEyebrow ? "block" : "none" },
    ".toi__hl": { display: v.showHighlight ? (config.content.highlightPlacement === "newline" ? "block" : "inline") : "none" },
    ".toi__buttons": {
      display: v.showPrimaryButton || v.showSecondaryButton ? "flex" : "none",
      "flex-direction": stacked ? "column" : "row",
      "justify-content": stacked ? "flex-start" : alignFlex[buttonsAlign],
      "align-items": stacked ? (v.buttonsFullWidth ? "stretch" : alignFlex[buttonsAlign]) : "stretch",
      width: v.buttonsFullWidth ? "100%" : "auto"
    },
    ".toi__btn": { flex: v.buttonsFullWidth && !stacked ? "1 1 0" : "0 1 auto", width: v.buttonsFullWidth && stacked ? "100%" : "auto" },
    ".toi__btn--primary": { display: v.showPrimaryButton ? "inline-flex" : "none" },
    ".toi__btn--secondary": { display: v.showSecondaryButton ? "inline-flex" : "none" },
    ".toi__img": {
      "object-position": `${v.imageFocal.x}% ${v.imageFocal.y}%`,
      "transform-origin": `${v.imageFocal.x}% ${v.imageFocal.y}%`,
      transform: v.imageZoom > 100 ? `scale(${v.imageZoom / 100})` : "none"
    }
  };
};

const keyframes =
  "@keyframes toi-fade{from{opacity:0}to{opacity:1}}" +
  "@keyframes toi-slide-up{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}" +
  "@keyframes toi-zoom{from{transform:scale(1.08)}to{transform:scale(1)}}" +
  "@keyframes toi-kenburns{from{transform:scale(1)}to{transform:scale(1.1)}}";

const staticCss =
  ".toi-host{container-type:inline-size;container-name:toi;display:block;width:100%}" +
  ".toi-host *,.toi-host *::before,.toi-host *::after{box-sizing:border-box}" +
  ".toi{display:block;position:relative}" +
  ".toi__frame{position:relative;display:grid;overflow:hidden;width:100%;margin-inline:auto;isolation:isolate}" +
  ".toi__media{position:absolute;inset:0;z-index:0;overflow:hidden}" +
  ".toi__media picture{display:block;width:100%;height:100%}" +
  ".toi__img{display:block;width:100%;height:100%;max-width:none}" +
  ".toi__video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .8s ease}" +
  ".toi__video[data-ready=true]{opacity:1}" +
  ".toi__vbtn{position:absolute;right:16px;bottom:16px;z-index:3;display:grid;place-items:center;width:40px;height:40px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(0,0,0,.5);color:#fff;cursor:pointer;backdrop-filter:blur(6px)}" +
  ".toi__vbtn svg{width:16px;height:16px}.toi__vbtn:focus-visible{outline:3px solid #fff;outline-offset:2px}" +
  ".toi__overlay{position:absolute;inset:0;z-index:1;pointer-events:none}" +
  ".toi__ratio{grid-area:1/1;width:100%;pointer-events:none}" +
  ".toi__inner{grid-area:1/1;position:relative;z-index:2;display:flex;min-width:0}" +
  // The owner chose the place of the words for this photo, so it stays there in a language that is read from the right.
  "[dir=rtl] .toi__inner{direction:ltr}[dir=rtl] .toi__content{direction:rtl}" +
  ".toi__content{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere}" +
  ".toi__eyebrow,.toi__heading,.toi__desc{margin:0}" +
  // `pre-line` keeps the line breaks a merchant types (Enter in the heading or
  // supporting-text box) while still collapsing runs of spaces and wrapping.
  ".toi__heading{text-wrap:balance;white-space:pre-line}" +
  ".toi__desc{text-wrap:pretty;white-space:pre-line;line-height:1.55}" +
  ".toi__buttons{display:flex;flex-wrap:wrap}" +
  ".toi__badge{display:inline-block;width:fit-content;max-width:100%;padding:.4em .9em;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;line-height:1.2;border:1.5px solid transparent}" +
  ".toi__badge--corner{position:absolute;z-index:3;top:18px}.toi__badge--top_left{left:18px}.toi__badge--top_right{right:18px}" +
  ".toi__herolink{position:absolute;inset:0;z-index:1}" +
  ".toi--linked .toi__inner{pointer-events:none}.toi--linked .toi__btn{pointer-events:auto}" +
  ".toi__countdown{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px}" +
  ".toi__countdown-label{font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}" +
  ".toi__countdown-units{display:inline-flex;gap:8px}" +
  ".toi__countdown-unit{display:inline-flex;flex-direction:column;align-items:center;min-width:3.2em;line-height:1.1}" +
  ".toi__countdown-unit strong{font-size:1.6rem;font-weight:800;font-variant-numeric:tabular-nums}" +
  ".toi__countdown-unit small{font-size:10px;letter-spacing:.14em;text-transform:uppercase;opacity:.8}" +
  ".toi__countdown--boxes .toi__countdown-unit{padding:.55em .5em;border-radius:8px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22)}" +
  ".toi__countdown--inline .toi__countdown-unit{flex-direction:row;align-items:baseline;gap:3px;min-width:0}" +
  ".toi__countdown--inline .toi__countdown-unit+.toi__countdown-unit::before{content:':';margin-inline-end:5px;opacity:.6}" +
  ".toi__countdown--inline .toi__countdown-unit small{display:none}" +
  ".toi__trust{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0;padding:0;list-style:none;font-size:13px;font-weight:600}" +
  ".toi__trust li::before{content:'\\2713';margin-inline-end:6px;font-weight:800}" +
  // The button shell, its focus ring and the "which words show at this width"
  // switch are the same for every hero style (see heroCore/css).
  sharedWordsCss("toi", "toi") +
  "@media (prefers-reduced-motion:reduce){.toi__content,.toi__content>*,.toi__media,.toi__media picture{animation:none!important}.toi__btn{transition:none}}" +
  keyframes;

const animationCss = (scope: string, config: TextOverImageConfig): string => {
  const { type, duration, delay, stagger } = config.animation;
  const kenBurns = config.background.kenBurns ? `.${scope} .toi__media picture{animation:toi-kenburns 22s ease-in-out infinite alternate;transform-origin:center}` : "";
  if (type === "none") return kenBurns;
  const timing = `${duration}ms cubic-bezier(.22,.8,.3,1) ${delay}ms both`;
  if (stagger) {
    const name = type === "slide_up" ? "toi-slide-up" : "toi-fade";
    const items = Array.from({ length: 8 }, (_, index) => `.${scope} .toi__content>*:nth-child(${index + 1}){animation:${name} ${duration}ms cubic-bezier(.22,.8,.3,1) ${delay + index * 110}ms both}`).join("");
    const zoom = type === "zoom" ? `.${scope} .toi__media{animation:toi-zoom ${Math.max(duration, 900)}ms cubic-bezier(.22,.8,.3,1) ${delay}ms both}` : "";
    return items + zoom + kenBurns;
  }
  if (type === "fade") return `.${scope} .toi__content{animation:toi-fade ${timing}}` + kenBurns;
  if (type === "slide_up") return `.${scope} .toi__content{animation:toi-slide-up ${timing}}` + kenBurns;
  return `.${scope} .toi__media{animation:toi-zoom ${Math.max(duration, 900)}ms cubic-bezier(.22,.8,.3,1) ${delay}ms both}.${scope} .toi__content{animation:toi-fade ${timing}}` + kenBurns;
};


/** Scope names are generated by us, but anything reaching a selector is reduced to a safe class token. */
export const safeScope = (value: string): string => `toi-${value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "main"}`;

export const buildHeroCss = (config: TextOverImageConfig, scopeKey = "main"): string => {
  const scope = safeScope(scopeKey);
  const { typography, background, frame, overlay, panel, buttons } = config;

  const desktop = deviceRules(config, "desktop");
  const tablet = deviceRules(config, "tablet");
  const mobile = deviceRules(config, "mobile");

  const frameWidth =
    frame.width === "full" ? "none" : frame.width === "contained" ? "1280px" : px(frame.customWidth);
  const containedPadding = frame.width === "contained";

  const sectionPadding = (inline: string) => `.${scope} .toi{padding-inline:${inline}}`;

  const overlayValue = overlayBackground(overlay);

  const hideRules = hideForDevicesCss(scope, "toi", ".toi", config.visibility.devices);

  const staticScoped =
    `.${scope} .toi{margin-top:${px(frame.marginTop)};margin-bottom:${px(frame.marginBottom)}}` +
    (containedPadding
      ? sectionPadding("32px") +
        `@container toi (width < ${heroBreakpoints.tabletBelow}px){${sectionPadding("24px")}}` +
        `@container toi (width < ${heroBreakpoints.mobileBelow}px){${sectionPadding("16px")}}`
      : "") +
    `.${scope} .toi__frame{max-width:${frameWidth};border-radius:${px(frame.radius)};background-color:${background.fallbackColor}}` +
    `.${scope} .toi__img{object-fit:${background.fit === "original" ? "none" : background.fit};filter:${heroPhotoFilterCss[background.filter]}}` +
    (overlayValue ? `.${scope} .toi__overlay{background:${overlayValue}}` : "") +
    `.${scope} .toi__content{font-family:${heroFontStacks[typography.fontFamily]};text-shadow:${heroTextShadowCss[typography.textShadow]};` +
    `${frame.contentOffsetX || frame.contentOffsetY ? `translate:${px(frame.contentOffsetX)} ${px(frame.contentOffsetY)};` : ""}` +
    `${panel.enabled ? `background:${withAlpha(panel.color, panel.opacity)};padding:${px(panel.padding)};border-radius:${px(panel.radius)};` : ""}}` +
    `.${scope} .toi__eyebrow{font-size:${px(typography.eyebrowSize)};font-weight:700;letter-spacing:0.2em;line-height:1.3;` +
    `color:${typography.eyebrowColor};text-transform:${typography.eyebrowUppercase ? "uppercase" : "none"}` +
    (typography.eyebrowStyle === "plain"
      ? ""
      : `;width:fit-content;max-width:100%;padding:0.55em 1.1em;border-radius:999px;` +
        (typography.eyebrowStyle === "pill"
          ? `background:${withAlpha(typography.eyebrowColor, 18)};`
          : `border:1px solid ${typography.eyebrowColor};`)) +
    `}` +
    `.${scope} .toi__heading{${heroHeadingFont(typography.fontFamily, typography.headingWeight)}line-height:${typography.headingLineHeight};` +
    `letter-spacing:${typography.headingLetterSpacing / 1000}em;color:${typography.headingColor}` +
    `${typography.headingUppercase ? ";text-transform:uppercase" : ""}${typography.headingItalic ? ";font-style:italic" : ""}}` +
    `.${scope} .toi__hl{${highlightRule(typography.highlightStyle, typography.highlightColor)}}` +
    `.${scope} .toi__desc{color:${typography.descriptionColor}}` +
    `.${scope} .toi__buttons{gap:${px(buttons.gap)}}` +
    `.${scope} .toi__badge{background:${config.promo.badge.style === "solid" ? config.promo.badge.background : "transparent"};color:${config.promo.badge.style === "solid" ? config.promo.badge.color : config.promo.badge.background};border-color:${config.promo.badge.background}}` +
    `.${scope} .toi__countdown,.${scope} .toi__trust{color:${typography.headingColor}}` +
    buttonCss(scope, "toi", "primary", buttons.primary) +
    buttonCss(scope, "toi", "secondary", buttons.secondary) +
    animationCss(scope, config);

  return staticCss + staticScoped + responsiveRulesCss(scope, "toi", desktop, tablet, mobile) + phoneScrimCss(scope, config, overlayValue) + hideRules;
};

const isLightColor = (color: string): boolean => {
  const onBlack = contrastRatio(color, "#000000");
  const onWhite = contrastRatio(color, "#ffffff");
  return onBlack !== null && onWhite !== null && onBlack > onWhite;
};

/**
 * On a phone the words sit low on the photo, but the desktop overlay is
 * usually a left-to-right fade that does nothing for text at the bottom. When
 * the look is "light words on a dark photo" (a dark overlay, light heading, no
 * text panel) and the words are on the bottom row, a soft bottom-up scrim is
 * layered under them so the supporting text stays crisp on bright clothes.
 * Anything the merchant switched off or styled differently is left alone.
 */
const phoneScrimCss = (scope: string, config: TextOverImageConfig, overlayValue: string | null): string => {
  if (!overlayValue || config.panel.enabled) return "";
  const { overlay, typography } = config;
  const overlayDark = overlay.type === "solid" ? !isLightColor(overlay.color) : overlay.stops.every((stop) => !isLightColor(stop.color));
  if (!overlayDark || !isLightColor(typography.headingColor)) return "";
  const phone = deviceRules(config, "mobile");
  const justify = phone[".toi__inner"]?.["align-items"];
  if (justify !== "flex-end") return "";
  const scrim = "linear-gradient(0deg,rgba(0,0,0,.74) 0%,rgba(0,0,0,.5) 34%,rgba(0,0,0,0) 68%)";
  return `@container toi (width < ${heroBreakpoints.mobileBelow}px){.${scope} .toi__overlay{background:${scrim},${overlayValue}}}`;
};
