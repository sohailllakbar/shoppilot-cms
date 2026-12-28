import type { ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { TextBlockSettings } from "./blockSettings";
import { brandColour, buttonLook, onBrandColour, pageColour, photoGround, softColour, textFont } from "./blockLook";
import { SectionHeading } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-text{padding:48px 20px;font-family:${textFont}}` +
  `.hb-text--light{background:${pageColour};color:#111827}.hb-text--soft{background:${softColour};color:#17181c}.hb-text--dark{background:#17181c;color:#fff}` +
  ".hb-text__wrap{max-width:44rem;margin-inline:auto}.hb-text--center{text-align:center}" +
  `.hb-text__photo{aspect-ratio:16/9;margin:0 0 28px;overflow:hidden;border-radius:var(--radius-photo,0);background:${photoGround}}.hb-text__photo img{display:block;width:100%;height:100%;object-fit:cover}` +
  ".hb-text .hb-text__words{margin:16px 0 0;font-size:16px;line-height:1.75;white-space:pre-line;text-wrap:pretty;overflow-wrap:break-word;color:inherit;opacity:.86}" +
  `.hb-host .hb-text__btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;margin-top:28px;padding:10px 28px;border:1px solid currentColor;${buttonLook};color:inherit;line-height:20px;text-decoration:none;transition:background .2s,color .2s}` +
  ".hb-host .hb-text__btn:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  "@container hb (width >= 640px){.hb-text{padding:64px 32px}.hb-text .hb-text__words{font-size:17px}}" +
  "@container hb (width >= 1024px){.hb-text{padding-block:80px}}" +
  `@media (hover:hover){.hb-host .hb-text__btn:hover{background:${brandColour};border-color:${brandColour};color:${onBrandColour}}.hb-text--dark .hb-text__btn:hover{background:#fff;border-color:#fff;color:#17181c}}`;

type TextBlockProps = TextBlockSettings & {
  eyebrow?: string;
  /** Without one, the words stand alone. */
  title?: string;
  text: string;
  image?: string;
  buttonText?: string;
  buttonLink?: string;
  /** Editor only: the button leads nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

/** The shop's own words in one calm column, for everything that has no part of its own. */
export function TextBlock({ eyebrow, title = "", text, image = "", buttonText = "", buttonLink = "", align, tone, isPreview = false, renderLink = defaultRenderLink }: TextBlockProps) {
  if (!title && !text.trim() && !image) return null;
  const source = image ? responsiveImage(image, [480, 768, 1080, 1440], 1080) : null;
  const button = { className: "hb-text__btn", children: buttonText.trim() };

  return (
    <section className="hb-host" aria-label={title || undefined}>
      <style>{css}</style>
      <div className={`hb-text hb-text--${tone} hb-text--${align}`}>
        <div className="hb-text__wrap">
          {source ? <div className="hb-text__photo"><img src={source.src} srcSet={source.srcSet} sizes="(min-width: 760px) 704px, 95vw" alt="" loading="lazy" decoding="async" /></div> : null}
          {title ? <SectionHeading eyebrow={eyebrow} title={title} align={align} /> : null}
          {text.trim() ? <p className="hb-text__words">{text.trim()}</p> : null}
          {!button.children ? null : isPreview ? <a {...button} href="#" tabIndex={-1} onClick={(event) => event.preventDefault()} /> : buttonLink ? renderLink({ ...button, href: buttonLink }) : null}
        </div>
      </div>
    </section>
  );
}
