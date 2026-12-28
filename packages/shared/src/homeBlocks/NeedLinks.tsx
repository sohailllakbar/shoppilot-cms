import type { ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { hrefForLink, isExternalHref } from "../heroCore/links";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { NeedLinksSettings } from "./blockSettings";
import { brandColour, lineColour, onBrandColour, pageColour, softColour, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-needs{--w:108px;--g:14px;padding-block:44px;background:${pageColour};color:#111827;font-family:${textFont}}` +
  ".hb-needs__head{padding-inline:16px}" +
  ".hb-needs .hb-needs__list{display:flex;gap:var(--g);margin:24px 0 0;padding:4px 16px;overflow-x:auto;scroll-snap-type:x proximity;scroll-padding-inline:16px;scrollbar-width:none;list-style:none}" +
  ".hb-needs__list::-webkit-scrollbar{display:none}" +
  // The outer margins centre a short row, and let a long one start at its first card.
  ".hb-needs .hb-needs__item{flex:0 0 var(--w);margin:0;scroll-snap-align:start}.hb-needs .hb-needs__item:first-child{margin-inline-start:auto}.hb-needs .hb-needs__item:last-child{margin-inline-end:auto}" +
  ".hb-host .hb-need{display:block;color:inherit;text-align:center;text-decoration:none;outline:none}" +
  `.hb-need__photo{display:grid;place-items:center;overflow:hidden;aspect-ratio:1;border-radius:999px;background:${softColour};font-size:28px;color:#6b7280}` +
  ".hb-need__photo img{width:100%;height:100%;object-fit:cover;transition:transform .7s cubic-bezier(.2,.6,.2,1)}" +
  ".hb-need__name{display:block;margin-top:12px;font-size:14px;line-height:20px;text-wrap:balance;overflow-wrap:break-word}" +
  ".hb-host .hb-need:focus-visible .hb-need__photo{outline:2px solid #111827;outline-offset:3px}" +
  ".hb-needs--tall{--w:150px}.hb-needs--tall .hb-need__photo{aspect-ratio:3/4;border-radius:var(--radius-photo,0px)}" +
  ".hb-needs--words .hb-needs__list{flex-wrap:wrap;justify-content:center;gap:10px;overflow:visible}.hb-needs--words .hb-needs__list .hb-needs__item{flex:none;margin:0}" +
  `.hb-needs--words .hb-need{display:inline-flex;align-items:center;min-height:48px;padding:10px 22px;border:1px solid ${lineColour};border-radius:var(--radius-button,2px);font-size:15px;line-height:22px;transition:background .2s,color .2s,border-color .2s}` +
  ".hb-needs--words .hb-need:focus-visible{outline:2px solid #111827;outline-offset:3px}" +
  "@container hb (width >= 640px){.hb-needs{--w:132px;--g:22px;padding-block:56px}.hb-needs__head{padding-inline:24px}.hb-needs .hb-needs__list{margin-top:32px;padding-inline:24px}.hb-needs--tall{--w:196px}}" +
  "@container hb (width >= 1024px){.hb-needs{--w:158px;--g:30px;padding-block:72px}.hb-need__name{font-size:15px}.hb-needs--tall{--w:250px;--g:20px}}" +
  `@media (hover:hover){.hb-need:hover .hb-need__photo img{transform:scale(1.05)}.hb-need:hover .hb-need__name{text-decoration:underline;text-underline-offset:4px}.hb-needs--words .hb-need:hover{border-color:${brandColour};background:${brandColour};color:${onBrandColour}}}` +
  "@media (prefers-reduced-motion:reduce){.hb-need__photo img{transition:none}.hb-need:hover .hb-need__photo img{transform:none}}";

type NeedLinksProps = NeedLinksSettings & {
  heading: SectionHeadingProps;
  /** Editor only: shows what has no link yet, and the links lead nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

/** "Dry skin", "For a wedding", "Under Rs 3,000": the shop by what somebody needs, not by department. */
export function NeedLinks({ heading, items, shape, isPreview = false, renderLink = defaultRenderLink }: NeedLinksProps) {
  const shown = items.flatMap((item) => {
    const href = hrefForLink(item.link) ?? (isPreview ? "#" : null);
    return item.label.trim() && href ? [{ ...item, href }] : [];
  });
  if (!shown.length) return null;

  return (
    <section className="hb-host" aria-label={heading.title}>
      <style>{css}</style>
      <div className={`hb-needs hb-needs--${shape}`}>
        <div className="hb-needs__head"><SectionHeading {...heading} /></div>
        <ul className="hb-needs__list">
          {shown.map((item, index) => {
            const source = item.image ? responsiveImage(item.image, [160, 320, 480, 640], 320) : null;
            const content =
              shape === "words" ? (
                item.label.trim()
              ) : (
                <>
                  <span className="hb-need__photo">
                    {source ? <img src={source.src} srcSet={source.srcSet} sizes={shape === "tall" ? "(min-width: 1024px) 250px, (min-width: 640px) 196px, 150px" : "(min-width: 1024px) 158px, (min-width: 640px) 132px, 108px"} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">{item.label.trim().charAt(0).toUpperCase()}</span>}
                  </span>
                  <span className="hb-need__name">{item.label.trim()}</span>
                </>
              );
            return (
              <li key={index} className="hb-needs__item">
                {isPreview ? (
                  <a href="#" className="hb-need" onClick={(event) => event.preventDefault()} tabIndex={-1}>{content}</a>
                ) : (
                  renderLink({ href: item.href, className: "hb-need", children: content, ...(isExternalHref(item.href) ? { rel: "noopener noreferrer" } : {}) })
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
