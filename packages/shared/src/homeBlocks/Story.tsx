import type { ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { hrefForLink } from "../heroCore/links";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { StorySettings } from "./blockSettings";
import { brandColour, buttonLook, headingFont, onBrandColour, pageColour, photoGround, softColour, textFont } from "./blockLook";
import { SectionHeading } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-story{display:grid;font-family:${textFont}}` +
  `.hb-story--light{background:${pageColour};color:#111827}.hb-story--soft{background:${softColour};color:#17181c}.hb-story--dark{background:#17181c;color:#fff}` +
  `.hb-story__photo{position:relative;overflow:hidden;aspect-ratio:4/5;background:${photoGround}}.hb-story__photo img{display:block;width:100%;height:100%;object-fit:cover}` +
  ".hb-story__words{padding:36px 20px 48px}" +
  ".hb-story .hb-story__text{margin:14px 0 0;font-size:16px;line-height:1.7;white-space:pre-line;text-wrap:pretty;color:inherit;opacity:.86}" +
  ".hb-story .hb-story__facts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:16px;margin:28px 0 0;padding:0;list-style:none}.hb-story .hb-story__facts li{margin:0;color:inherit;overflow-wrap:break-word}" +
  `.hb-story__big{display:block;${headingFont};font-size:24px;line-height:1.2}.hb-story__small{display:block;margin-top:4px;font-size:14px;line-height:20px;opacity:.8}` +
  `.hb-host .hb-story__btn{display:inline-flex;align-items:center;justify-content:center;min-height:52px;margin-top:30px;padding:10px 28px;border:1px solid currentColor;${buttonLook};color:inherit;line-height:20px;text-decoration:none;transition:background .2s,color .2s}` +
  ".hb-host .hb-story__btn:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  "@container hb (width >= 640px){.hb-story__photo{aspect-ratio:4/3}.hb-story__words{padding:48px 40px 60px}.hb-story .hb-story__facts{gap:24px}.hb-story__big{font-size:28px}}" +
  "@container hb (width >= 900px){.hb-story{grid-template-columns:1fr 1fr;align-items:stretch}.hb-story__photo{aspect-ratio:auto;min-height:clamp(480px,44cqi,740px)}.hb-story__photo img{position:absolute;inset:0}.hb-story__words{align-self:center;max-width:41rem;padding:64px clamp(44px,6.5cqi,112px)}.hb-story--right .hb-story__photo{order:2}.hb-story--right .hb-story__words{margin-left:auto}}" +
  `@media (hover:hover){.hb-host .hb-story__btn:hover{background:${brandColour};border-color:${brandColour};color:${onBrandColour}}.hb-story--dark .hb-story__btn:hover{background:#fff;border-color:#fff;color:#17181c}}`;

type StoryProps = StorySettings & {
  eyebrow?: string;
  title: string;
  text: string;
  image: string;
  buttonText: string;
  /** Editor only: the button leads nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

/** One photo and a few words of the shop's own, side by side on a large screen. */
export function Story({ eyebrow, title, text, image, buttonText, side, tone, link, facts, isPreview = false, renderLink = defaultRenderLink }: StoryProps) {
  if (!image && !text.trim()) return null;
  const source = image ? responsiveImage(image, [480, 768, 1080, 1440], 1080) : null;
  const href = hrefForLink(link);
  const shownFacts = facts.filter((fact) => fact.big.trim());
  const button = { className: "hb-story__btn", children: buttonText.trim() };

  return (
    <section className="hb-host" aria-label={title}>
      <style>{css}</style>
      <div className={`hb-story hb-story--${tone} hb-story--${side}`}>
        <div className="hb-story__photo">{source ? <img src={source.src} srcSet={source.srcSet} sizes="(min-width: 900px) 50vw, 100vw" alt="" loading="lazy" decoding="async" /> : null}</div>
        <div className="hb-story__words">
          <SectionHeading eyebrow={eyebrow} title={title} align="left" />
          {text.trim() ? <p className="hb-story__text">{text.trim()}</p> : null}
          {shownFacts.length ? (
            <ul className="hb-story__facts">
              {shownFacts.map((fact, index) => (
                <li key={index}>
                  <span className="hb-story__big">{fact.big.trim()}</span>
                  <span className="hb-story__small">{fact.small.trim()}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {!button.children ? null : isPreview ? <a {...button} href="#" tabIndex={-1} onClick={(event) => event.preventDefault()} /> : href ? renderLink({ ...button, href }) : null}
        </div>
      </div>
    </section>
  );
}
