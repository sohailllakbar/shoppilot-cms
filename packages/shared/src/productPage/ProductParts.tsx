import type { CSSProperties, ReactNode } from "react";
import { headingFont, lineColour, pageColour, quietText, softColour, textFont } from "../homeBlocks/blockLook";
import { SectionHeading } from "../homeBlocks/SectionHeading";
import type { ProductPart } from "./factPlaces";

const pointsCss =
  `.hb-points{margin:0;border-block:1px solid ${lineColour};font-family:${textFont};font-size:14px;line-height:20px}` +
  ".hb-points .hb-points__row{display:grid;grid-template-columns:minmax(6.5rem,2fr) 5fr;gap:12px;align-items:baseline;padding:9px 0}" +
  `.hb-points .hb-points__row+.hb-points__row{border-top:1px solid ${lineColour}}` +
  `.hb-points dt{margin:0;color:${quietText};font-weight:400}.hb-points dd{margin:0;color:#111827;font-weight:500;overflow-wrap:anywhere}`;

/** Three or four strong points beside the price: what it is made of, who it is for. */
export function ProductPoints({ points, helpers = {} }: { points: Array<{ key: string; label: string; text: string }>; /** Something to press after an answer. */ helpers?: Record<string, ReactNode> }) {
  if (!points.length) return null;
  return (
    <>
      <style>{pointsCss}</style>
      <dl className="hb-points">
        {points.map(({ key, label, text }) => (
          <div key={key} className="hb-points__row">
            <dt>{label}</dt>
            <dd>
              {text}
              {helpers[key]}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

// Two classes in every rule: the admin colours all lists and paragraphs around its previews.
const partCss =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-part{padding:44px 16px;background:${pageColour};color:#111827;font-family:${textFont}}.hb-part--soft{background:${softColour}}` +
  ".hb-part__in{display:grid;gap:22px;max-width:1336px;margin-inline:auto}" +
  ".hb-part .hb-part__lines{display:grid;margin:0;padding:0;list-style:none}.hb-part .hb-part__lines li{margin:0;color:inherit;overflow-wrap:break-word}" +
  `.hb-part .hb-part__name{margin:0;${headingFont};font-size:20px;line-height:1.3;color:inherit}` +
  `.hb-part .hb-part__text{margin:0;font-size:16px;line-height:1.6;text-wrap:pretty;color:inherit}.hb-part .hb-part__name+.hb-part__text{margin-top:5px;font-size:15px;color:${quietText}}` +
  // Ingredients
  ".hb-part--pairs li{padding:18px 0;border-top:1px solid rgba(17,24,39,.14)}" +
  // How to use
  ".hb-part--steps .hb-part__lines{gap:20px}.hb-part--steps li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:14px;align-items:start}" +
  `.hb-part .hb-part__number{display:grid;place-items:center;width:44px;height:44px;border:1px solid rgba(17,24,39,.3);border-radius:999px;${headingFont};font-size:18px;line-height:1}.hb-part--steps .hb-part__text{padding-top:9px}` +
  // How it smells
  ".hb-part--trail li{position:relative;padding-block:0 24px;padding-inline:30px 0;border-inline-start:1px solid rgba(17,24,39,.3);margin-inline-start:6px!important}.hb-part--trail li:last-child{padding-bottom:0;border-color:transparent}" +
  ".hb-part--trail li:before{content:'';position:absolute;top:5px;inset-inline-start:-6.5px;width:12px;height:12px;border-radius:999px;background:currentColor}" +
  `.hb-part .hb-part__when{margin:0 0 3px;font-size:14px;line-height:20px;color:${quietText}}.hb-part--trail .hb-part__name{font-size:22px}` +
  // In the box
  ".hb-part--list .hb-part__lines{gap:12px 40px}.hb-part--list li{display:flex;gap:12px;align-items:flex-start}.hb-part--list svg{flex:none;width:22px;height:22px;margin-top:2px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}" +
  "@container hb (width >= 640px){.hb-part{padding:56px 24px}.hb-part--pairs .hb-part__lines,.hb-part--list .hb-part__lines{grid-template-columns:1fr 1fr;column-gap:48px}" +
  ".hb-part--trail .hb-part__lines{grid-template-columns:repeat(var(--n),minmax(0,1fr))}.hb-part--trail li,.hb-part--trail li:last-child{margin-inline-start:0!important;padding-block:26px 0;padding-inline:0 24px;border-inline-start:0;border-top:1px solid rgba(17,24,39,.3)}.hb-part--trail li:last-child{border-color:transparent}.hb-part--trail li:before{top:-6.5px;inset-inline-start:0}}" +
  "@container hb (width >= 900px){.hb-part{padding:76px 32px}.hb-part__in{grid-template-columns:minmax(0,1fr) minmax(0,2.2fr);gap:64px}.hb-part--steps .hb-part__lines{grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:32px}.hb-part--steps li{grid-template-columns:minmax(0,1fr);align-content:start}.hb-part--steps .hb-part__text{padding-top:0}}";

/** Below the photos: one answer of the owner, large enough to read while scrolling. */
export function ProductPartBand({ part, isSoft }: { part: ProductPart; isSoft: boolean }) {
  const List = part.kind === "steps" || part.kind === "trail" ? "ol" : "ul";
  const count = part.lines.length;
  return (
    <section className="hb-host" aria-label={part.title}>
      <style>{partCss}</style>
      <div className={`hb-part hb-part--${part.kind}${isSoft ? " hb-part--soft" : ""}`}>
        <div className="hb-part__in">
          <SectionHeading title={part.title} align="left" />
          <List className="hb-part__lines" style={{ "--n": part.kind === "trail" || count <= 4 ? count : 3 } as CSSProperties}>
            {part.lines.map((line, index) => (
              <li key={index}>
                {part.kind === "steps" ? <span aria-hidden="true" className="hb-part__number">{index + 1}</span> : null}
                {part.kind === "list" ? <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500" /></svg> : null}
                {part.kind === "trail" ? (
                  <>
                    <p className="hb-part__when">{line.title}</p>
                    <p className="hb-part__name">{line.text}</p>
                  </>
                ) : part.kind === "pairs" ? (
                  <div>
                    <p className="hb-part__name">{line.title}</p>
                    {line.text ? <p className="hb-part__text">{line.text}</p> : null}
                  </div>
                ) : (
                  <p className="hb-part__text">{line.text}</p>
                )}
              </li>
            ))}
          </List>
        </div>
      </div>
    </section>
  );
}
