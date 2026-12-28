import { t } from "../words";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import { brandColour, buttonLook, headingFont, onBrandColour, softColour, textFont } from "../homeBlocks/blockLook";

/**
 * The home page's Promotional Banner section, as markup.
 *
 * The storefront and the admin preview render this one component, so what the
 * merchant sees is what visitors get. It reacts to the width of its own
 * container (like the heroes), so the admin can show a true phone inside a
 * desktop window. Images use <picture>, so a phone downloads only the phone
 * image; text sits in the normal flow, so long copy grows the banner instead of
 * being clipped.
 */

export type PromoBannerLayout = "overlay" | "split" | "centered" | "minimal";

export type PromoBannerProps = {
  layout?: PromoBannerLayout;
  imageOnly?: boolean;
  sectionWidth?: "full" | "wide" | "contained";
  height?: "compact" | "standard" | "tall";
  textPosition?: "left" | "center" | "right";
  overlay?: "none" | "light" | "medium" | "dark";
  textColor?: "light" | "dark";
  buttonStyle?: "solid" | "outline" | "minimal";
  focalPoint?: "center" | "top" | "bottom" | "left" | "right";
  newTab?: boolean;
  image?: string;
  mobileImage?: string;
  imageAlt?: string;
  eyebrow?: string;
  headline?: string;
  description?: string;
  primaryText?: string;
  primaryLink?: string;
  secondaryText?: string;
  secondaryLink?: string;
  /** Editor only: shows that device's image and makes links inert. */
  previewDevice?: "desktop" | "tablet" | "mobile";
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
  scopeKey?: string;
};

const peak = { none: 0, light: 0.35, medium: 0.55, dark: 0.72 } as const;
const position = { center: "center center", top: "center top", bottom: "center bottom", left: "left center", right: "right center" } as const;
const wrap = {
  full: "max-width:none;padding-inline:0",
  wide: "max-width:1600px;padding-inline:12px",
  contained: "max-width:1280px;padding-inline:16px"
} as const;
const heights = { compact: [230, 280], standard: [330, 430], tall: [430, 540] } as const;

const safeScope = (value: string) => `pb-${value.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "main"}`;

const shade = (strength: keyof typeof peak, light: boolean, side: "left" | "center" | "right") => {
  const alpha = peak[strength];
  if (!alpha) return "";
  const c = light ? "0,0,0" : "255,255,255";
  const a = (n: number) => (alpha * n).toFixed(2);
  if (side === "center") return `linear-gradient(0deg,rgba(${c},${a(1)}),rgba(${c},${a(0.8)}))`;
  return `linear-gradient(${side === "left" ? 90 : 270}deg,rgba(${c},${a(1)}) 0%,rgba(${c},${a(0.75)}) 55%,rgba(${c},${a(0.45)}) 100%)`;
};

const css = (p: Required<Pick<PromoBannerProps, "layout" | "sectionWidth" | "height" | "textPosition" | "overlay" | "textColor" | "focalPoint">>, scope: string) => {
  const [h1, h2] = heights[p.height];
  const side = p.layout === "centered" || p.layout === "minimal" ? "center" : p.textPosition;
  const justify = side === "left" ? "flex-start" : side === "right" ? "flex-end" : "center";
  const overlayLight = p.textColor === "light";
  // Minimal has no photo, only a pale panel, so its buttons are always dark.
  const lightText = p.layout !== "minimal" && overlayLight;
  const bg = shade(p.overlay, overlayLight, side);
  const s = `.${scope}`;
  return (
    `.pb-host{container-type:inline-size;container-name:pb;display:block;background:#fff;font-family:${textFont}}` +
    ".pb-host *,.pb-host *::before,.pb-host *::after{box-sizing:border-box}" +
    ".pb{padding-block:40px}.pb__wrap{margin-inline:auto;width:100%}" +
    ".pb__box{position:relative;isolation:isolate;overflow:hidden;background:#e2e8f0;display:flex}" +
    ".pb__pic{position:absolute;inset:0;display:block;z-index:-2}.pb__pic img{display:block;width:100%;height:100%;object-fit:cover}" +
    ".pb__shade{position:absolute;inset:0;z-index:-1}" +
    ".pb__content{position:relative;display:flex;align-items:center;width:100%;padding:24px}" +
    ".pb__text{max-width:42rem}" +
    // The words stay at the side of the photo that the owner chose.
    "[dir=rtl] .pb__content{direction:ltr}[dir=rtl] .pb__text{direction:rtl}" +
    ".pb-host .pb__eyebrow,.pb-host .pb__title,.pb-host .pb__desc{color:inherit}" +
    ".pb__eyebrow{margin:0;font-size:12px;line-height:1.4;font-weight:600;letter-spacing:.08em;text-transform:uppercase;opacity:.9}" +
    `.pb__title{margin:10px 0 0;${headingFont};line-height:1.12;font-size:30px}` +
    ".pb__desc{margin:16px 0 0;max-width:36rem;font-size:15px;line-height:1.65;opacity:.92}" +
    ".pb__actions{display:grid;gap:12px;margin-top:28px}" +
    `.pb__btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:12px 28px;${buttonLook};line-height:1.3;text-decoration:none;border:1px solid transparent;transition:background .2s,color .2s,transform .2s}` +
    ".pb__btn:focus-visible,.pb__cover:focus-visible{outline:3px solid currentColor;outline-offset:3px}" +
    ".pb__btn--min{min-height:44px;padding:12px 2px;border-radius:0;border-width:0 0 1px;border-color:currentColor}" +
    ".pb__cover{position:absolute;inset:0;z-index:2}.pb__whole{position:relative;overflow:hidden}.pb__whole img{display:block;width:100%;height:auto}" +
    `.pb__panel{display:grid;overflow:hidden;background:${softColour}}` +
    ".pb__panel-text{display:flex;align-items:center;padding:28px 24px;min-height:260px}" +
    ".pb__panel-pic{position:relative;min-height:260px;background:#e2e8f0;order:-1;aspect-ratio:4/3}" +
    ".pb__panel-pic picture{position:absolute;inset:0;display:block}.pb__panel-pic img{width:100%;height:100%;object-fit:cover;display:block}" +
    `${s} .pb__wrap{${wrap[p.sectionWidth]}}` +
    `${s} .pb__box{min-height:${h1}px}` +
    `${s} .pb__pic img,${s} .pb__panel-pic img{object-position:${position[p.focalPoint]}}` +
    `${s} .pb__content{justify-content:${justify}}` +
    `${s} .pb__text{text-align:${side === "left" ? "start" : side === "right" ? "end" : "center"}}` +
    `${s} .pb__actions{justify-items:${side === "left" ? "start" : side === "right" ? "end" : "center"}}` +
    `${s} .pb__actions>.pb__btn{width:100%;max-width:340px}` +
    (bg ? `${s} .pb__shade{background:${bg}}` : "") +
    `${s} .pb__box{color:${p.layout === "minimal" ? "#17120f" : overlayLight ? "#fff" : "#0f172a"}}` +
    (p.layout === "minimal" ? `${s} .pb__box{background:${softColour}}` : "") +
    `${s} .pb__btn--solid{background:${lightText ? "#fff" : brandColour};color:${lightText ? "#0f172a" : onBrandColour}}` +
    `${s} .pb__btn--outline{border-color:currentColor;color:inherit}` +
    `${s} .pb__btn--solid:hover{opacity:.9}${s} .pb__btn--outline:hover{background:${lightText ? "#fff" : brandColour};color:${lightText ? "#0f172a" : onBrandColour}}` +
    `${s} .pb__panel .pb__btn--solid{background:${brandColour};color:${onBrandColour}}${s} .pb__panel .pb__btn--outline:hover{background:${brandColour};color:${onBrandColour}}` +
    `@container pb (width >= 640px){.pb{padding-block:56px}${s} .pb__box{min-height:${h2}px}.pb__content{padding:40px}.pb__title{font-size:44px}.pb__desc{font-size:16px}.pb__actions{display:flex;flex-wrap:wrap;gap:12px}${s} .pb__actions{justify-content:${justify}}${s} .pb__actions>.pb__btn{width:auto;max-width:none}.pb__panel-text{padding:40px}${s} .pb__wrap{${p.sectionWidth === "wide" ? "padding-inline:20px" : p.sectionWidth === "contained" ? "padding-inline:24px" : ""}}}` +
    `@container pb (width >= 768px){.pb__panel{grid-template-columns:1fr 1fr}.pb__panel-pic{order:0;aspect-ratio:auto;min-height:320px}.pb__panel-text{min-height:320px}}` +
    `@container pb (width >= 1024px){.pb{padding-block:64px}.pb__content{padding:64px}.pb__title{font-size:56px}.pb__panel-text{padding:56px}${s} .pb__wrap{${p.sectionWidth === "wide" || p.sectionWidth === "contained" ? "padding-inline:32px" : ""}}}` +
    "@media (prefers-reduced-motion:reduce){.pb__btn{transition:none}}"
  );
};

export function PromoBanner(props: PromoBannerProps) {
  const {
    layout: wantedLayout = "overlay",
    imageOnly = false,
    sectionWidth = "full",
    height = "standard",
    textPosition = "left",
    overlay = "medium",
    textColor = "light",
    buttonStyle = "solid",
    focalPoint = "center",
    newTab = false,
    image = "",
    mobileImage = "",
    imageAlt = "",
    eyebrow = "",
    headline = "",
    description = "",
    primaryText = "",
    primaryLink = "",
    secondaryText = "",
    secondaryLink = "",
    previewDevice,
    renderLink = defaultRenderLink,
    scopeKey = "main"
  } = props;
  // Whatever layout was saved with it: a picture with its own words is shown whole, and nothing is drawn over it.
  const layout = imageOnly ? "overlay" : wantedLayout;
  const scope = safeScope(scopeKey);
  const editor = previewDevice !== undefined;
  const stylesheet = useMemo(() => css({ layout, sectionWidth, height, textPosition, overlay, textColor, focalPoint }, scope).replace(/<\/(style)/gi, "<\\/$1"), [layout, sectionWidth, height, textPosition, overlay, textColor, focalPoint, scope]);

  const minimal = layout === "minimal";
  if (!image && !minimal) return null;

  const phoneImage = mobileImage || image;
  // The text already says what the banner is about, so its picture only needs a description when it carries the message alone.
  const alt = imageAlt || (imageOnly ? headline || t("Promotional banner") : "");
  const rel = newTab ? "noopener noreferrer" : undefined;
  const target = newTab ? "_blank" : undefined;
  const link = (href: string, className: string, children: ReactNode, label?: string) =>
    editor ? (
      <a href={href} className={className} onClick={(event) => event.preventDefault()} tabIndex={-1}>
        {children}
      </a>
    ) : (
      renderLink({ href, className, target, rel, "aria-label": label, children })
    );

  const button = (text: string, href: string, kind: "primary" | "secondary") => {
    if (!text || !href) return null;
    const variant = kind === "secondary" || buttonStyle === "outline" ? "outline" : buttonStyle === "minimal" ? "min" : "solid";
    return link(href, `pb__btn pb__btn--${variant}`, text);
  };

  const actions =
    (primaryText && primaryLink) || (secondaryText && secondaryLink) ? (
      <div className="pb__actions">
        {button(primaryText, primaryLink, "primary")}
        {button(secondaryText, secondaryLink, "secondary")}
      </div>
    ) : null;

  const text = (
    <div className="pb__text">
      {eyebrow ? <p className="pb__eyebrow">{eyebrow}</p> : null}
      {headline ? <h2 className="pb__title">{headline}</h2> : null}
      {description ? <p className="pb__desc">{description}</p> : null}
      {actions}
    </div>
  );

  const phone = responsiveImage(phoneImage, [480, 768], 768);
  const main = responsiveImage(editor && previewDevice === "mobile" ? phoneImage : image, [768, 1280, 1920, 2560], 1920);
  const pic = (className: string) => (
    <picture className={className || undefined}>
      {!editor && phoneImage !== image ? <source media="(max-width: 767px)" srcSet={phone.srcSet ?? phone.src} sizes="100vw" /> : null}
      {image ? <img src={main.src} srcSet={main.srcSet} sizes="100vw" alt={alt} loading="lazy" decoding="async" /> : null}
    </picture>
  );

  let body: ReactNode;
  if (imageOnly) {
    body = <div className="pb__whole">{primaryLink ? link(primaryLink, "pb__cover", null, alt) : null}{pic("")}</div>;
  } else if (layout === "split") {
    body = (
      <div className="pb__panel">
        <div className="pb__panel-text">{text}</div>
        <div className="pb__panel-pic">{pic("")}</div>
      </div>
    );
  } else {
    body = (
      <div className="pb__box">
        {!minimal && image ? pic("pb__pic") : null}
        {!minimal && overlay !== "none" ? <div className="pb__shade" aria-hidden="true" /> : null}
        <div className="pb__content">{text}</div>
      </div>
    );
  }

  return (
    <section className={`pb-host ${scope}`} aria-label={headline ? undefined : t("Promotion")}>
      <style>{stylesheet}</style>
      <div className="pb">
        <div className="pb__wrap">{body}</div>
      </div>
    </section>
  );
}
