import { t } from "../words";
import { responsiveImage } from "../heroCore/images";
import { headingFont, pageColour, photoGround, quietText, textFont } from "../homeBlocks/blockLook";
import type { PhotoStoryRow } from "./extras";

// Two classes in every rule: the admin colours all headings and paragraphs around its previews.
const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-rows{display:grid;gap:44px;padding:44px 16px;background:${pageColour};color:#111827;font-family:${textFont}}` +
  ".hb-rows__row{display:grid;gap:20px;width:100%;max-width:1336px;margin-inline:auto}" +
  `.hb-rows__photo{overflow:hidden;aspect-ratio:4/5;border-radius:var(--radius-photo,0px);background:${photoGround}}.hb-rows__photo img{display:block;width:100%;height:100%;object-fit:cover}` +
  `.hb-rows .hb-rows__title{margin:0;${headingFont};font-size:clamp(24px,19px + 1.41cqi,36px);line-height:1.18;color:inherit;overflow-wrap:break-word}` +
  `.hb-rows .hb-rows__text{margin:0;font-size:16px;line-height:1.7;white-space:pre-line;text-wrap:pretty;color:${quietText}}.hb-rows .hb-rows__title+.hb-rows__text{margin-top:12px}` +
  "@container hb (width >= 640px){.hb-rows{gap:56px;padding:56px 24px}.hb-rows__row{grid-template-columns:1fr 1fr;align-items:center;gap:32px}.hb-rows__row:nth-child(even) .hb-rows__photo{order:2}" +
  // A photo without words has the whole width.
  ".hb-rows__row--photo{grid-template-columns:minmax(0,1fr)}.hb-rows__row--photo .hb-rows__photo{aspect-ratio:16/9}}" +
  "@container hb (width >= 900px){.hb-rows{gap:88px;padding:80px 32px}.hb-rows__row{gap:clamp(56px,7cqi,112px)}.hb-rows__photo{aspect-ratio:1}.hb-rows__words{max-width:30rem}.hb-rows__row:nth-child(even) .hb-rows__words{justify-self:end}}";

/** Photos with a few words beside them, one below the other: what makes this product special. */
export function PhotoStory({ rows }: { rows: PhotoStoryRow[] }) {
  const shown = rows.filter((row) => row.image);
  if (!shown.length) return null;
  return (
    <section className="hb-host" aria-label={t("More about this product")}>
      <style>{css}</style>
      <div className="hb-rows">
        {shown.map(({ image, title = "", text = "" }, index) => {
          const { src, srcSet } = responsiveImage(image, [480, 768, 1080, 1440], 768);
          const hasWords = Boolean(title.trim() || text.trim());
          return (
            <div key={index} className={`hb-rows__row${hasWords ? "" : " hb-rows__row--photo"}`}>
              <div className="hb-rows__photo"><img src={src} srcSet={srcSet} sizes={hasWords ? "(min-width: 1400px) 620px, (min-width: 640px) 48vw, 95vw" : "(min-width: 1400px) 1336px, 95vw"} alt={hasWords ? "" : t("This product, close up")} loading="lazy" decoding="async" /></div>
              {hasWords ? (
                <div className="hb-rows__words">
                  {title.trim() ? <h2 className="hb-rows__title">{title.trim()}</h2> : null}
                  {text.trim() ? <p className="hb-rows__text">{text.trim()}</p> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
