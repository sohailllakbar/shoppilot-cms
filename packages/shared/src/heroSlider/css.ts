import { hideForDevicesCss, px, responsiveRulesCss, type Rules } from "../heroCore/css";
import { heroBreakpoints } from "../heroCore/options";
import type { HeroDevice } from "../heroCore/types";
import { sliderShapeRatio } from "./options";
import type { SliderConfig } from "./types";

export const safeSliderScope = (value: string): string => `sld-${value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "main"}`;

const deviceRules = (config: SliderConfig, device: HeroDevice): Rules => ({
  ".sld__slide": { "aspect-ratio": sliderShapeRatio[config.sizing[device].shape] },
  ".sld__img": { "object-position": `${config.focal.x}% ${config.focal.y}%` }
});

const staticCss =
  ".sld-host{container-type:inline-size;container-name:sld;display:block;width:100%}" +
  ".sld-host *,.sld-host *::before,.sld-host *::after{box-sizing:border-box}" +
  ".sld{position:relative;display:block}" +
  ".sld__viewport{position:relative;overflow:hidden;width:100%;margin-inline:auto;isolation:isolate}" +
  ".sld__track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}" +
  ".sld__track::-webkit-scrollbar{display:none}" +
  ".sld__slide{position:relative;flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;display:block;color:inherit;text-decoration:none}" +
  ".sld__slide picture{display:block;width:100%;height:100%}" +
  ".sld__img{display:block;width:100%;height:100%;object-fit:cover;max-width:none}" +
  "a.sld__slide:focus-visible,.sld__btn:focus-visible,.sld__dot:focus-visible{outline:3px solid #111827;outline-offset:-3px;box-shadow:0 0 0 5px #fff}" +
  ".sld__btn{position:absolute;top:50%;transform:translateY(-50%);z-index:2;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:999px;background:rgba(255,255,255,.88);color:#111827;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.25);transition:background .2s,opacity .2s}" +
  ".sld__btn:hover{background:#fff}" +
  ".sld__btn--prev{inset-inline-start:14px}.sld__btn--next{inset-inline-end:14px}[dir=rtl] .sld__way{transform:scaleX(-1)}" +
  ".sld__btn svg{width:20px;height:20px}" +
  ".sld__bar{position:absolute;left:0;right:0;bottom:12px;z-index:2;display:flex;align-items:center;justify-content:center;gap:6px;pointer-events:none}" +
  ".sld__bar>*{pointer-events:auto}" +
  ".sld__dot{width:10px;height:10px;padding:0;border:0;border-radius:999px;background:rgba(255,255,255,.6);box-shadow:0 0 0 1px rgba(0,0,0,.25);cursor:pointer;transition:width .25s,background .25s}" +
  ".sld__dot[aria-current=true]{width:26px;background:#fff}" +
  ".sld__play{display:grid;place-items:center;width:28px;height:28px;margin-inline-start:6px;border:0;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;cursor:pointer}" +
  ".sld__play svg{width:14px;height:14px}" +
  `@container sld (width < ${heroBreakpoints.mobileBelow}px){.sld__btn{display:none}}` +
  ".sld__stack{position:relative;display:grid;touch-action:pan-y}" +
  ".sld__stack>.sld__slide{grid-area:1/1;opacity:0;visibility:hidden;scroll-snap-align:none}" +
  ".sld__stack>.sld__slide[data-on=true]{opacity:1;visibility:visible;z-index:1}" +
  ".sld__line{position:relative;width:34px;height:4px;padding:0;border:0;border-radius:4px;background:rgba(255,255,255,.45);box-shadow:0 0 0 1px rgba(0,0,0,.18);overflow:hidden;cursor:pointer}" +
  ".sld__line::after{content:'';position:absolute;inset:0;background:#fff;transform-origin:left;transform:scaleX(0)}[dir=rtl] .sld__line::after{transform-origin:right}" +
  ".sld__line[aria-current=true]::after{transform:scaleX(1)}" +
  ".sld__line[data-run=true][aria-current=true]::after{animation:sld-fill var(--sld-dur,6s) linear forwards}" +
  "@keyframes sld-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}" +
  ".sld__count{padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.04em}" +
  ".sld__sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@media (prefers-reduced-motion:reduce){.sld__track{scroll-behavior:auto!important}.sld__dot{transition:none}.sld__line::after{animation:none!important}.sld__stack>.sld__slide,.sld__img{transition:none!important;animation:none!important;transform:none!important}}";

export const buildSliderCss = (config: SliderConfig, scopeKey = "main"): string => {
  const scope = safeSliderScope(scopeKey);
  const { frame } = config;
  const contained = frame.width === "contained";
  const pad = (inline: string) => `.${scope} .sld{padding-inline:${inline}}`;

  const scoped =
    `.${scope} .sld{margin-top:${px(frame.marginTop)};margin-bottom:${px(frame.marginBottom)}}` +
    (contained ? pad("32px") + `@container sld (width < ${heroBreakpoints.tabletBelow}px){${pad("24px")}}` + `@container sld (width < ${heroBreakpoints.mobileBelow}px){${pad("16px")}}` : "") +
    `.${scope} .sld__viewport{max-width:${contained ? "1280px" : "none"};border-radius:${px(frame.radius)}}` +
    `.${scope}{--sld-dur:${config.autoplay.seconds}s}` +
    (config.transition === "slide"
      ? ""
      : `.${scope} .sld__stack>.sld__slide{transition:opacity ${config.speed}s ease,visibility 0s linear ${config.speed}s}` +
        `.${scope} .sld__stack>.sld__slide[data-on=true]{transition:opacity ${config.speed}s ease,visibility 0s}`) +
    (config.transition === "zoom"
      ? `.${scope} .sld__stack>.sld__slide .sld__img{transform:scale(1);transition:transform ${config.autoplay.seconds + config.speed + 1}s ease-out}` +
        `.${scope} .sld__stack>.sld__slide[data-on=true] .sld__img{transform:scale(1.08)}`
      : "");

  return (
    staticCss +
    scoped +
    responsiveRulesCss(scope, "sld", deviceRules(config, "desktop"), deviceRules(config, "tablet"), deviceRules(config, "mobile")) +
    hideForDevicesCss(scope, "sld", ".sld", config.visibility.devices)
  );
};
