import { hideForDevicesCss, px, responsiveRulesCss, type Rules } from "../heroCore/css";
import { heroBreakpoints } from "../heroCore/options";
import type { HeroDevice } from "../heroCore/types";
import { bannerShapeRatio } from "./options";
import type { BannerConfig } from "./types";

/**
 * Config → stylesheet. Like every hero, the banner reacts to the width of its
 * own container, so the admin can show a true 390px phone inside a desktop
 * window with the same stylesheet the storefront ships.
 */

export const safeBannerScope = (value: string): string => `ban-${value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "main"}`;

const deviceRules = (config: BannerConfig, device: HeroDevice): Rules => {
  const { shape } = config.sizing[device];
  const natural = shape === "natural";
  return {
    ".ban__frame": { "aspect-ratio": natural ? "auto" : bannerShapeRatio[shape] },
    ".ban__img": {
      height: natural ? "auto" : "100%",
      "object-fit": natural ? "contain" : "cover",
      "object-position": `${config.focal.x}% ${config.focal.y}%`
    }
  };
};

const staticCss =
  ".ban-host{container-type:inline-size;container-name:ban;display:block;width:100%}" +
  ".ban-host *,.ban-host *::before,.ban-host *::after{box-sizing:border-box}" +
  ".ban{display:block;position:relative}" +
  ".ban__frame{position:relative;display:block;overflow:hidden;width:100%;margin-inline:auto;isolation:isolate;text-decoration:none;color:inherit}" +
  ".ban__frame picture{display:block;width:100%;height:100%}" +
  ".ban__img{display:block;width:100%;max-width:none}" +
  "a.ban__frame:focus-visible{outline:3px solid #111827;outline-offset:3px}" +
  "@media (prefers-reduced-motion:reduce){.ban__img{transition:none!important;transform:none!important}}";

export const buildBannerCss = (config: BannerConfig, scopeKey = "main"): string => {
  const scope = safeBannerScope(scopeKey);
  const { frame } = config;
  const contained = frame.width === "contained";

  const sectionPadding = (inline: string) => `.${scope} .ban{padding-inline:${inline}}`;

  const staticScoped =
    `.${scope} .ban{margin-top:${px(frame.marginTop)};margin-bottom:${px(frame.marginBottom)}}` +
    (contained
      ? sectionPadding("32px") +
        `@container ban (width < ${heroBreakpoints.tabletBelow}px){${sectionPadding("24px")}}` +
        `@container ban (width < ${heroBreakpoints.mobileBelow}px){${sectionPadding("16px")}}`
      : "") +
    `.${scope} .ban__frame{max-width:${contained ? "1280px" : "none"};border-radius:${px(frame.radius)}}` +
    (config.hover === "zoom"
      ? `.${scope} .ban__img{transition:transform .6s cubic-bezier(.22,.8,.3,1)}@media (hover:hover){.${scope} a.ban__frame:hover .ban__img{transform:scale(1.035)}}`
      : "");

  return (
    staticCss +
    staticScoped +
    responsiveRulesCss(scope, "ban", deviceRules(config, "desktop"), deviceRules(config, "tablet"), deviceRules(config, "mobile")) +
    hideForDevicesCss(scope, "ban", ".ban", config.visibility.devices)
  );
};
