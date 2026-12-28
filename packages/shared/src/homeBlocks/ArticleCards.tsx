import type { CSSProperties, ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { ArticleCardItem } from "../journal";
import { t } from "../words";
import { buttonLook, headingFont, pageColour, photoGround, quietText, softColour, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-art{max-width:1400px;margin:0 auto;padding:48px 16px;background:${pageColour};color:#111827;font-family:${textFont}}` +
  ".hb-art--bare{padding-block:0}" +
  // On a phone the articles of a row stand side by side, and the next one looks in at the edge.
  ".hb-art .hb-art__list{display:grid;grid-auto-flow:column;grid-auto-columns:var(--art-s);gap:16px;margin:24px -16px 0;padding:0 16px 4px;list-style:none;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:16px;scrollbar-width:none}" +
  ".hb-art__list::-webkit-scrollbar{display:none}.hb-art__one{min-width:0;scroll-snap-align:start}" +
  ".hb-art--grid .hb-art__list{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:minmax(0,1fr);gap:36px;overflow:visible}" +
  ".hb-art--bare .hb-art__list{margin-top:0}" +
  ".hb-host .hb-art__card{display:block;color:inherit;text-decoration:none;outline:none}" +
  `.hb-art__photo{position:relative;display:grid;place-items:center;overflow:hidden;aspect-ratio:4/3;border-radius:var(--radius-photo,0px);background:${photoGround}}` +
  ".hb-art__photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .9s cubic-bezier(.2,.6,.2,1)}" +
  `.hb-art__photo--none{background:${softColour};${headingFont};font-size:56px;line-height:1;color:${quietText};opacity:.8}` +
  ".hb-host .hb-art__card:focus-visible .hb-art__photo{outline:2px solid #111827;outline-offset:3px}" +
  `.hb-art .hb-art__small{display:flex;flex-wrap:wrap;gap:2px 10px;margin:14px 0 0;font-size:13px;line-height:1.5;color:${quietText}}` +
  ".hb-art__small span+span::before{content:'';display:inline-block;width:3px;height:3px;margin-inline-end:10px;border-radius:50%;background:currentColor;vertical-align:middle}" +
  `.hb-art .hb-art__title{display:block;margin:6px 0 0;${headingFont};font-size:19px;line-height:1.3;color:inherit;overflow-wrap:break-word}` +
  `.hb-art .hb-art__text{display:-webkit-box;margin:8px 0 0;overflow:hidden;font-size:15px;line-height:1.6;text-wrap:pretty;color:${quietText};-webkit-box-orient:vertical;-webkit-line-clamp:3}` +
  ".hb-art__more{margin-top:32px;text-align:center}" +
  `.hb-host .hb-art__all{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border:1px solid currentColor;${buttonLook};color:inherit;line-height:20px;text-decoration:none}` +
  ".hb-host .hb-art__all:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  "@container hb (width >= 640px){.hb-art{padding:64px 24px}.hb-art--bare{padding-block:0}.hb-art .hb-art__list,.hb-art--grid .hb-art__list{grid-auto-flow:row;grid-auto-columns:auto;grid-template-columns:repeat(var(--art-m),minmax(0,1fr));gap:40px 24px;margin:32px 0 0;padding:0;overflow:visible}.hb-art--bare .hb-art__list{margin-top:0}}" +
  "@container hb (width >= 1024px){.hb-art{padding:80px 32px}.hb-art--bare{padding-block:0}.hb-art .hb-art__list,.hb-art--grid .hb-art__list{grid-template-columns:repeat(var(--art-l),minmax(0,1fr));gap:56px 32px;margin-top:40px}.hb-art--bare .hb-art__list{margin-top:0}.hb-art .hb-art__title{font-size:22px}}" +
  "@media (hover:hover){.hb-art__card:hover .hb-art__photo img{transform:scale(1.03)}.hb-art__card:hover .hb-art__title{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}}" +
  "@media (prefers-reduced-motion:reduce){.hb-art__photo img{transition:none}.hb-art__card:hover .hb-art__photo img{transform:none}}";

type ArticleCardsProps = {
  /** Left out where the page itself already has the title. */
  heading?: SectionHeadingProps;
  items: ArticleCardItem[];
  /** "row" slides sideways on a phone, for a part of another page. "grid" is the journal itself. */
  look?: "row" | "grid";
  /** Where all articles are. Left out when they are all here already. */
  allHref?: string;
  /** Editor only: the links lead nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

/** Articles of the journal, each with its photo. The store and the admin's preview draw this one. */
export function ArticleCards({ heading, items, look = "row", allHref, isPreview = false, renderLink = defaultRenderLink }: ArticleCardsProps) {
  if (!items.length) return null;
  const isGrid = look === "grid";
  // Four stand well in one line, and one or two would be lost in three columns.
  const across = isGrid ? 3 : items.length === 4 ? 4 : Math.min(3, items.length);
  const sizes = { "--art-s": items.length === 1 ? "100%" : "min(80%,330px)", "--art-m": isGrid ? 2 : Math.min(2, items.length), "--art-l": across } as CSSProperties;
  const link = (props: HeroLinkRenderProps) => (isPreview ? <a href={props.href} className={props.className} tabIndex={-1} onClick={(event) => event.preventDefault()}>{props.children}</a> : renderLink(props));
  const Title = heading ? "h3" : "h2";

  return (
    <section className="hb-host" aria-label={heading?.title} style={sizes}>
      <style>{css}</style>
      <div className={`hb-art${isGrid ? " hb-art--grid" : ""}${heading ? "" : " hb-art--bare"}`}>
        {heading ? <SectionHeading {...heading} /> : null}
        <ul className="hb-art__list">
          {items.map((item) => {
            const photo = item.photo ? responsiveImage(item.photo, [320, 480, 640, 800, 1000, 1400], 640) : null;
            return (
              <li key={item.id} className="hb-art__one rise">
                {link({
                  href: item.href,
                  className: "hb-art__card",
                  children: (
                    <>
                      <span className={`hb-art__photo${photo ? "" : " hb-art__photo--none"}`} aria-hidden={photo ? undefined : true}>
                        {photo ? <img src={photo.src} srcSet={photo.srcSet} sizes={`auto, (min-width: 1024px) ${Math.round(100 / across)}vw, (min-width: 640px) 50vw, ${isGrid || items.length === 1 ? 100 : 80}vw`} alt="" loading="lazy" decoding="async" /> : [...item.title][0]}
                      </span>
                      {item.topic || item.day ? <p className="hb-art__small">{[item.topic, item.day].filter(Boolean).map((small) => <span key={small}>{small}</span>)}</p> : null}
                      <Title className="hb-art__title">{item.title}</Title>
                      {item.text ? <p className="hb-art__text">{item.text}</p> : null}
                    </>
                  )
                })}
              </li>
            );
          })}
        </ul>
        {allHref ? <div className="hb-art__more">{link({ href: allHref, className: "hb-art__all", children: t("All articles") })}</div> : null}
      </div>
    </section>
  );
}
