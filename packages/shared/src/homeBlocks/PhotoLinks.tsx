import { t } from "../words";
import type { CSSProperties, ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import { photoRatio, photoRows } from "./photoRows";
import { headingFont, pageColour, photoGround, quietText, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

/**
 * Categories or collections as photos: "Shop by Category" and "Shop by Collection".
 *
 * The store and the admin's preview draw this one component. It follows the width of its own box,
 * so the admin can show a true phone inside a computer's window.
 */
export type PhotoLinksLook = {
  cardStyle?: "editorial" | "boutique" | "minimal";
  titleDisplayMode?: "hidden" | "always" | "hover";
  overlayStrength?: "light" | "medium" | "dark";
  showButton?: boolean;
  desktopColumns?: string;
  mobileColumns?: string;
  aspectRatio?: "4/5" | "3/4" | "1/1" | "4/3";
  borderRadius?: "small" | "medium" | "large";
  gridGap?: "compact" | "normal" | "spacious";
  sectionWidth?: "full" | "wide" | "contained";
  imageFit?: "cover" | "contain";
  imageFocalPoint?: "center" | "top" | "bottom" | "left" | "right";
};

export type PhotoLinksItem = { id: string; name: string; href: string; image?: string | null };

type PhotoLinksProps = {
  /** Left out where the page itself already has the title. */
  heading?: SectionHeadingProps;
  items: PhotoLinksItem[];
  look?: PhotoLinksLook;
  buttonText?: string;
  /** Editor only: the links lead nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

const ratios = { "4/5": 0.8, "3/4": 0.75, "1/1": 1, "4/3": 1.333 } as const;
const focus = { center: "center", top: "center top", bottom: "center bottom", left: "left center", right: "right center" } as const;

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-photos{background:${pageColour};color:#111827;padding-block:48px;font-family:${textFont}}` +
  ".hb-photos__wrap{margin-inline:auto;padding-inline:var(--hb-side,16px)}" +
  ".hb-photos__grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--hb-gap-s) var(--hb-gap-s);margin-top:24px}" +
  ".hb-photos__item{min-width:0;grid-column:span var(--s)}" +
  ".hb-host .hb-photo{position:relative;display:block;color:inherit;text-decoration:none;outline:none}" +
  `.hb-photo__frame{position:relative;display:block;overflow:hidden;background:${photoGround};border-radius:var(--hb-corner);aspect-ratio:var(--rs)}` +
  ".hb-host .hb-photo:focus-visible .hb-photo__frame{outline:2px solid #111827;outline-offset:3px}" +
  ".hb-photo__frame img{display:block;width:100%;height:100%;object-fit:var(--hb-fit);object-position:var(--hb-focus);transition:transform .9s cubic-bezier(.2,.6,.2,1)}" +
  ".hb-host .hb-photo__name{display:block;margin:0;" + headingFont + ";font-size:clamp(15px,13px + .75cqi,22px);line-height:1.25;color:inherit;overflow-wrap:break-word;text-wrap:balance}" +
  ".hb-photo__go{display:inline-block;font-size:13px;font-weight:500;line-height:1.4;background:linear-gradient(currentColor,currentColor) 0 100%/100% 1px no-repeat;padding-bottom:3px;transition:background-size .35s}" +
  ".hb-photo__on{position:absolute;inset:auto 0 0;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:56px 14px 14px;color:#fff;background:linear-gradient(0deg,rgba(0,0,0,var(--hb-shade)) 0%,rgba(0,0,0,calc(var(--hb-shade)*.9)) 38%,rgba(0,0,0,0) 100%)}" +
  ".hb-photo--empty .hb-photo__on{color:#111827;background:none}" +
  ".hb-photo__btn{display:inline-flex;align-items:center;min-height:34px;padding:6px 12px;border-radius:var(--radius-button,2px);background:#fff;color:#111827;font-size:12px;font-weight:600;line-height:1.3;transition:background .2s,color .2s}" +
  ".hb-photo__below{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 4px 0;text-align:center}" +
  `.hb-photo__below .hb-photo__go{color:${quietText}}` +
  "@container hb (width >= 640px){.hb-photos{padding-block:64px}.hb-photos__grid{gap:var(--hb-gap-m);margin-top:32px}.hb-photos__item{grid-column:span var(--m)}.hb-photo__frame{aspect-ratio:var(--rm)}.hb-photo__on{gap:10px;padding:72px 20px 20px}.hb-photo__btn{min-height:40px;padding:8px 18px;font-size:13px}.hb-photos__wrap{padding-inline:var(--hb-side-m,24px)}}" +
  "@container hb (width >= 1024px){.hb-photos{padding-block:80px}.hb-photos__grid{gap:var(--hb-gap-l);margin-top:40px}.hb-photos__item{grid-column:span var(--l)}.hb-photo__frame{aspect-ratio:var(--rl)}.hb-photo__on{padding:88px 28px 28px}.hb-photos__wrap{padding-inline:var(--hb-side-l,32px)}}" +
  // Only a mouse can rest on a card; a finger always sees the name.
  "@media (hover:hover){.hb-photo:hover .hb-photo__frame img{transform:scale(1.04)}.hb-photo:hover .hb-photo__go{background-size:0 1px}.hb-photo:hover .hb-photo__btn{background:#111827;color:#fff}.hb-photo--hover .hb-photo__on{opacity:0;transition:opacity .3s}.hb-photo--hover:hover .hb-photo__on,.hb-photo--hover:focus-visible .hb-photo__on{opacity:1}}" +
  "@media (prefers-reduced-motion:reduce){.hb-photo__frame img,.hb-photo__go,.hb-photo__btn,.hb-photo--hover .hb-photo__on{transition:none}.hb-photo:hover .hb-photo__frame img{transform:none}}";

export function PhotoLinks({ heading, items, look = {}, buttonText = t("Shop now"), isPreview = false, renderLink = defaultRenderLink }: PhotoLinksProps) {
  if (!items.length) return null;

  const style = look.cardStyle ?? "editorial";
  const isBelow = style === "boutique";
  const nameMode = isBelow ? "always" : (look.titleDisplayMode ?? "always");
  const hasButton = look.showButton !== false && Boolean(buttonText);
  const desktop = Math.min(4, Math.max(2, Number(look.desktopColumns) || 3));
  const phone = look.mobileColumns === "1" ? 1 : 2;
  const ratio = ratios[look.aspectRatio ?? "4/5"] ?? ratios["4/5"];
  const rows = { s: photoRows(items.length, phone), m: photoRows(items.length, Math.min(3, desktop)), l: photoRows(items.length, desktop) };
  const gaps = look.gridGap === "compact" ? ["8px", "12px", "12px"] : look.gridGap === "spacious" ? ["16px", "24px", "32px"] : ["12px", "16px", "20px"];

  const host = {
    "--hb-corner": look.borderRadius === "large" ? "16px" : look.borderRadius === "small" ? "var(--radius-photo,0px)" : "max(4px,var(--radius-photo,0px))",
    "--hb-fit": look.imageFit === "contain" ? "contain" : "cover",
    "--hb-focus": focus[look.imageFocalPoint ?? "center"] ?? focus.center,
    "--hb-shade": look.overlayStrength === "dark" ? 0.8 : look.overlayStrength === "light" ? 0.6 : 0.7,
    "--hb-gap-s": gaps[0],
    "--hb-gap-m": gaps[1],
    "--hb-gap-l": gaps[2],
    ...(look.sectionWidth === "full" ? { "--hb-side": "8px", "--hb-side-m": "16px", "--hb-side-l": "24px" } : {})
  } as CSSProperties;

  const card = (item: PhotoLinksItem, index: number) => {
    const row = { s: rows.s[index]!, m: rows.m[index]!, l: rows.l[index]! };
    const photo = item.image ? responsiveImage(item.image, [320, 480, 640, 800, 1000, 1400], 640) : null;
    const name = nameMode === "hidden" ? null : <h3 className="hb-photo__name">{item.name}</h3>;
    const go = !hasButton ? null : <span className={style === "editorial" ? "hb-photo__btn" : "hb-photo__go"}>{buttonText}</span>;
    const content = (
      <>
        <div className="hb-photo__frame">
          {photo ? <img src={photo.src} srcSet={photo.srcSet} sizes={`auto, (min-width: 1024px) ${Math.round(100 / row.l)}vw, (min-width: 640px) ${Math.round(100 / row.m)}vw, ${Math.round(100 / row.s)}vw`} alt="" loading="lazy" decoding="async" /> : null}
          {!isBelow && (name || go) ? (
            <div className="hb-photo__on">
              {name}
              {go}
            </div>
          ) : null}
        </div>
        {isBelow ? (
          <div className="hb-photo__below">
            {name}
            {go}
          </div>
        ) : null}
      </>
    );
    const className = `hb-photo${nameMode === "hover" ? " hb-photo--hover" : ""}${photo ? "" : " hb-photo--empty"}`;
    return (
      <div
        key={item.id}
        className="hb-photos__item rise"
        style={{ "--s": 12 / row.s, "--m": 12 / row.m, "--l": 12 / row.l, "--rs": photoRatio(ratio, row.s, phone), "--rm": photoRatio(ratio, row.m, Math.min(3, desktop)), "--rl": photoRatio(ratio, row.l, desktop) } as CSSProperties}
      >
        {isPreview ? (
          <a href={item.href} className={className} onClick={(event) => event.preventDefault()} tabIndex={-1}>
            {content}
          </a>
        ) : (
          renderLink({ href: item.href, className, "aria-label": name ? undefined : t("Shop {name}", { name: item.name }), children: content })
        )}
      </div>
    );
  };

  return (
    <section className="hb-host" style={host}>
      <style>{css}</style>
      <div className="hb-photos">
        <div className="hb-photos__wrap" style={{ maxWidth: look.sectionWidth === "contained" ? 1280 : look.sectionWidth === "wide" ? 1600 : undefined }}>
          {heading ? <SectionHeading {...heading} /> : null}
          <div className="hb-photos__grid">{items.map(card)}</div>
        </div>
      </div>
    </section>
  );
}
