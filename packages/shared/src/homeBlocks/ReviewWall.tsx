import { t } from "../words";
import { useState, type CSSProperties, type ReactNode } from "react";
import { responsiveImage } from "../heroCore/images";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import { photoRows } from "./photoRows";
import { pageColour, softColour, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

/** What shoppers wrote, on the home page. The store and the admin's preview draw this one component. */
export type ReviewWallLook = {
  layout?: "cards" | "editorial" | "compact";
  motion?: "showcase" | "marquee" | "float" | "static";
  tone?: "warm" | "light" | "dark";
  speed?: "slow" | "normal" | "fast";
  limit?: number;
};

export type ReviewWallItem = { id: string; name: string; rating: number; title?: string; text: string; product?: { name: string; href: string; photo?: string } | null };

type ReviewWallProps = {
  heading: SectionHeadingProps;
  items: ReviewWallItem[];
  look?: ReviewWallLook;
  buttonText?: string;
  buttonLink?: string;
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

const tones = {
  light: { page: pageColour, ink: "#111827", card: softColour },
  warm: { page: "#f7efe4", ink: "#17120f", card: "#fff" },
  dark: { page: "#17181c", ink: "#fff", card: "#24262b" }
} as const;
/** Seconds for one card to pass its own width, so a long row is not faster than a short one. */
const pace = { slow: 11, normal: 8, fast: 5 } as const;

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-reviews{overflow-x:clip;padding-block:48px;background:var(--hb-page);color:var(--hb-ink);font-family:${textFont}}` +
  ".hb-reviews__wrap{max-width:1400px;margin-inline:auto;padding-inline:16px}" +
  // A phone always gets one row to swipe: nobody can read words that move under a finger.
  ".hb-reviews__row{display:flex;gap:12px;margin:24px 0 0;padding:0 16px 4px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:16px;scrollbar-width:none;list-style:none}" +
  ".hb-reviews__row::-webkit-scrollbar{display:none}" +
  ".hb-reviews__lane,.hb-reviews__set{display:contents;list-style:none}" +
  ".hb-reviews__item{flex:0 0 84%;display:flex;min-width:0;scroll-snap-align:start}" +
  ".hb-reviews__item:only-child{flex-basis:100%}" +
  ".hb-review{display:flex;flex-direction:column;width:100%;margin:0;padding:20px;background:var(--hb-card);border-radius:var(--radius-box,4px);color:inherit;text-align:start}" +
  ".hb-review__stars{display:flex;gap:2px;font-size:15px;line-height:1;color:#c26a05}.hb-review__stars i{font-style:normal;color:currentColor;opacity:.25}.hb-review__stars i.is-on{opacity:1}" +
  ".hb-reviews--dark .hb-review__stars{color:#fbbf24}" +
  ".hb-host .hb-review__title{margin:12px 0 0;font-size:15px;font-weight:600;line-height:1.4;color:inherit}" +
  ".hb-host .hb-review__text{margin:10px 0 0;font-size:15px;line-height:1.6;color:inherit;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:7;overflow:hidden;overflow-wrap:break-word}" +
  ".hb-review__by{display:flex;align-items:center;gap:12px;margin-top:auto;padding-top:18px;font-size:14px;line-height:1.4}" +
  ".hb-review__by img{width:44px;height:52px;flex:none;object-fit:cover;background:rgba(0,0,0,.06);border-radius:var(--radius-photo,0)}" +
  ".hb-review__name{display:block;font-weight:600}" +
  ".hb-host .hb-review__product{display:block;padding-block:3px;color:inherit;opacity:.8;font-size:13px;text-decoration:none}.hb-host a.hb-review__product:hover{text-decoration:underline;text-underline-offset:3px}" +
  ".hb-reviews--compact .hb-review{padding:16px}.hb-reviews--compact .hb-review__text{font-size:14px;-webkit-line-clamp:4;margin-top:8px}.hb-reviews--compact .hb-review__by{padding-top:12px}" +
  ".hb-reviews--editorial .hb-review{background:none;border-top:1px solid color-mix(in srgb,currentColor 22%,transparent);border-radius:0;padding:20px 0 0}.hb-reviews--editorial .hb-review__text{font-size:17px;line-height:1.55}" +
  ".hb-reviews__set--copy{display:none}" +
  ".hb-reviews__foot{display:flex;justify-content:center;align-items:center;gap:24px;margin-top:28px}.hb-reviews--left .hb-reviews__foot{justify-content:flex-start}" +
  ".hb-host .hb-reviews__more{display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:500;color:inherit;text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px}" +
  ".hb-reviews__pause{display:none}" +
  ".hb-host a:focus-visible,.hb-reviews__pause:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  "@container hb (width >= 640px){" +
  ".hb-reviews{padding-block:64px}.hb-reviews__wrap{padding-inline:24px}" +
  ".hb-reviews__row{margin-top:32px;gap:16px}" +
  ".hb-reviews__row--grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px 20px;overflow:visible;max-width:1400px;margin-inline:auto;padding-inline:24px}" +
  ".hb-reviews__row--grid .hb-reviews__item{grid-column:span var(--m)}" +
  ".hb-reviews__row--grid .hb-reviews__item:only-child{max-width:720px;margin-inline:auto}" +
  ".hb-review{padding:28px}.hb-reviews--compact .hb-review{padding:20px}" +
  ".hb-reviews__row--moving{padding-inline:24px}.hb-reviews__row--moving .hb-reviews__item{flex-basis:340px}" +
  "}" +
  "@container hb (width >= 1024px){.hb-reviews{padding-block:80px}.hb-reviews__wrap{padding-inline:32px}.hb-reviews__row{margin-top:40px}.hb-reviews__row--grid{padding-inline:32px}.hb-reviews__row--grid .hb-reviews__item{grid-column:span var(--l)}.hb-reviews__row--moving .hb-reviews__item{flex-basis:380px}.hb-reviews--compact .hb-reviews__row--moving .hb-reviews__item{flex-basis:300px}}" +
  "@media (prefers-reduced-motion:no-preference){" +
  "@container hb (width >= 640px){" +
  ".hb-reviews__row--moving{display:block;padding:0;overflow:visible}" +
  ".hb-reviews__lane{display:flex;width:max-content;animation:hb-pass var(--hb-lap) linear infinite}.hb-reviews__lane+.hb-reviews__lane{margin-top:16px;animation-direction:reverse}" +
  ".hb-reviews__set{display:flex;gap:16px;margin:0;padding:0 16px 0 0}" +
  ".hb-reviews__row--moving:hover .hb-reviews__lane,.hb-reviews__row--moving:focus-within .hb-reviews__lane,.hb-reviews--paused .hb-reviews__lane{animation-play-state:paused}" +
  ".hb-reviews__pause{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer;opacity:.8}.hb-reviews__pause:hover{opacity:1;text-decoration:underline;text-underline-offset:5px}" +
  "}" +
  "}" +
  "@keyframes hb-pass{to{transform:translateX(var(--hb-way,-50%))}}[dir=rtl] .hb-reviews{--hb-way:50%}";

function Card({ item, isPreview, renderLink }: { item: ReviewWallItem; isPreview: boolean; renderLink: (props: HeroLinkRenderProps) => ReactNode }) {
  const rating = Math.max(1, Math.min(5, Math.round(item.rating || 5)));
  const product = item.product;
  return (
    <article className="hb-review">
      <div className="hb-review__stars" role="img" aria-label={t("{rating} out of 5 stars", { rating })}>
        {[1, 2, 3, 4, 5].map((star) => (
          <i key={star} className={star <= rating ? "is-on" : undefined}>
            ★
          </i>
        ))}
      </div>
      {item.title && item.title !== item.text ? <p className="hb-review__title">{item.title}</p> : null}
      <p className="hb-review__text">{item.text}</p>
      <div className="hb-review__by">
        {product?.photo ? <img {...responsiveImage(product.photo, [96, 160], 96)} sizes="44px" alt="" loading="lazy" decoding="async" /> : null}
        <div>
          <span className="hb-review__name">{item.name}</span>
          {!product ? null : isPreview ? <span className="hb-review__product">{product.name}</span> : renderLink({ href: product.href, className: "hb-review__product", children: product.name })}
        </div>
      </div>
    </article>
  );
}

export function ReviewWall({ heading, items, look = {}, buttonText, buttonLink, isPreview = false, renderLink = defaultRenderLink }: ReviewWallProps) {
  const [isPaused, setIsPaused] = useState(false);
  const layout = look.layout ?? "editorial";
  const shown = items.slice(0, Math.max(1, Math.min(8, look.limit || (layout === "compact" ? 4 : 6))));
  if (!shown.length) return null;

  const motion = look.motion ?? "showcase";
  // Two or three reviews going round and round look like a trick.
  const lanes = shown.length < 4 ? 0 : motion === "showcase" ? 2 : motion === "marquee" ? 1 : 0;
  const tone = tones[look.tone ?? "warm"] ?? tones.warm;
  const cards = (list: ReviewWallItem[], key = "") =>
    list.map((item, index) => (
      <li key={`${key}${item.id}-${index}`} className="hb-reviews__item">
        <Card item={item} isPreview={isPreview} renderLink={renderLink} />
      </li>
    ));
  const inRow = { m: photoRows(shown.length, 2), l: photoRows(shown.length, 3) };

  // One lap must be wider than the widest screen, or the row would show a gap before it starts again.
  const lane = (list: ReviewWallItem[], key: string) => {
    const lap = Array.from({ length: Math.ceil(8 / list.length) }, () => list).flat();
    return (
      <div key={key} className="hb-reviews__lane" style={{ "--hb-lap": `${lap.length * (pace[look.speed ?? "normal"] ?? pace.normal)}s` } as CSSProperties}>
        <ul className="hb-reviews__set">{cards(list)}</ul>
        <ul className="hb-reviews__set hb-reviews__set--copy" aria-hidden="true" inert>
          {cards([...lap.slice(list.length), ...lap], "copy-")}
        </ul>
      </div>
    );
  };
  const half = Math.ceil(shown.length / 2);

  return (
    <section className="hb-host" style={{ "--hb-page": tone.page, "--hb-ink": tone.ink, "--hb-card": tone.card } as CSSProperties}>
      <style>{css}</style>
      <div className={`hb-reviews hb-reviews--${layout} hb-reviews--${look.tone ?? "warm"}${heading.align === "left" ? " hb-reviews--left" : ""}${isPaused ? " hb-reviews--paused" : ""}`}>
        <div className="hb-reviews__wrap">
          <SectionHeading {...heading} />
        </div>
        {lanes ? (
          <div className="hb-reviews__row hb-reviews__row--moving">{lanes === 2 ? [lane(shown.slice(0, half), "first"), lane(shown.slice(half), "second")] : lane(shown, "only")}</div>
        ) : (
          <ul className="hb-reviews__row hb-reviews__row--grid">
            {shown.map((item, index) => (
              <li key={item.id} className={`hb-reviews__item${motion === "static" ? "" : " rise"}`} style={{ "--m": 12 / inRow.m[index]!, "--l": 12 / inRow.l[index]! } as CSSProperties}>
                <Card item={item} isPreview={isPreview} renderLink={renderLink} />
              </li>
            ))}
          </ul>
        )}
        {lanes || (buttonText && buttonLink) ? (
          <div className="hb-reviews__wrap hb-reviews__foot">
            {buttonText && buttonLink ? isPreview ? <span className="hb-reviews__more">{buttonText}</span> : renderLink({ href: buttonLink, className: "hb-reviews__more", children: buttonText }) : null}
            {lanes ? (
              <button type="button" className="hb-reviews__pause" onClick={() => setIsPaused((paused) => !paused)}>
                {isPaused ? t("Let the reviews move") : t("Stop the reviews")}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
