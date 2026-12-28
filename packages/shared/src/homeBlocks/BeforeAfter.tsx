import { t } from "../words";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { responsiveImage } from "../heroCore/images";
import type { BeforeAfterSettings } from "./blockSettings";
import { pageColour, photoGround, quietText, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-ba{padding:44px 16px;background:${pageColour};color:#111827;font-family:${textFont}}` +
  ".hb-ba__in{display:grid;gap:24px;max-width:1180px;margin-inline:auto}" +
  // A finger may still scroll the page up and down on it.
  `.hb-ba__frame{position:relative;overflow:hidden;aspect-ratio:var(--hb-ratio);width:100%;margin:0;border-radius:var(--radius-photo,0px);background:${photoGround};cursor:ew-resize;touch-action:pan-y;user-select:none;-webkit-user-select:none}` +
  ".hb-ba__frame img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}" +
  ".hb-ba__frame .hb-ba__before{clip-path:inset(0 calc(100% - var(--x)) 0 0)}" +
  ".hb-ba__name{position:absolute;bottom:14px;padding:5px 11px;border-radius:var(--radius-control,2px);background:rgba(255,255,255,.94);color:#111827;font-size:13px;line-height:18px;transition:opacity .2s;pointer-events:none}" +
  ".hb-ba__bar{position:absolute;inset:0 auto 0 var(--x);width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.2);pointer-events:none}" +
  ".hb-ba__knob{position:absolute;top:50%;left:50%;display:grid;place-items:center;width:46px;height:46px;border-radius:999px;background:#fff;color:#111827;transform:translate(-50%,-50%);box-shadow:0 1px 6px rgba(0,0,0,.25)}" +
  ".hb-ba__knob svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}" +
  ".hb-ba__range{position:absolute;inset:auto 0 0;width:100%;height:1px;margin:0;opacity:0;pointer-events:none}.hb-ba__range:focus-visible~.hb-ba__bar .hb-ba__knob{outline:3px solid #111827;outline-offset:3px}" +
  `.hb-ba .hb-ba__note{margin:12px 0 0;font-size:13px;line-height:20px;color:${quietText}}` +
  "@container hb (width >= 640px){.hb-ba{padding:56px 24px}.hb-ba__in{gap:32px}.hb-ba--tall .hb-ba__photo{width:min(100%,520px);margin-inline:auto}}" +
  "@container hb (width >= 900px){.hb-ba{padding:80px 32px}.hb-ba--tall .hb-ba__in{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);align-items:center;gap:72px}.hb-ba--tall .hb-ba__photo{width:100%;max-width:580px;margin:0}.hb-ba--tall .hb-head{margin-inline:auto 0;text-align:start;max-width:27rem}}";

type BeforeAfterProps = BeforeAfterSettings & { heading: SectionHeadingProps };

/** Two photos on top of each other. Pull the line, tap the photo, or use the arrow keys. */
export function BeforeAfter({ heading, before, after, beforeLabel, afterLabel, note, ratio }: BeforeAfterProps) {
  const [at, setAt] = useState(50);
  if (!before || !after) return null;

  const move = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAt(Math.round(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)) * 10) / 10);
  };
  const photo = (url: string, name: string, className?: string) => {
    const { src, srcSet } = responsiveImage(url, [480, 768, 1080, 1440], 768);
    return <img src={src} srcSet={srcSet} sizes={ratio < 1.2 ? "(min-width: 900px) 580px, 95vw" : "(min-width: 1180px) 1180px, 95vw"} alt={name} className={className} loading="lazy" decoding="async" draggable={false} />;
  };
  const [first, second] = [t(beforeLabel.trim() || "Before"), t(afterLabel.trim() || "After")];

  return (
    <section className="hb-host" aria-label={heading.title}>
      <style>{css}</style>
      <div className={`hb-ba${ratio < 1.2 ? " hb-ba--tall" : ""}`}>
        <div className="hb-ba__in">
          <SectionHeading {...heading} />
          <div className="hb-ba__photo">
            <figure
              className="hb-ba__frame"
              style={{ "--x": `${at}%`, "--hb-ratio": ratio } as CSSProperties}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                move(event);
              }}
              onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
              }}
            >
              {photo(after, second)}
              {photo(before, first, "hb-ba__before")}
              <span aria-hidden="true" className="hb-ba__name" style={{ left: 14, opacity: at < 22 ? 0 : 1 }}>{first}</span>
              <span aria-hidden="true" className="hb-ba__name" style={{ right: 14, opacity: at > 78 ? 0 : 1 }}>{second}</span>
              <input type="range" dir="ltr" className="hb-ba__range" min={0} max={100} step={5} value={at} aria-label={t("Compare {first} and {second}", { first, second })} aria-valuetext={`${Math.round(at)}% ${first}`} onChange={(event) => setAt(Number(event.target.value))} />
              <span aria-hidden="true" className="hb-ba__bar"><span className="hb-ba__knob"><svg viewBox="0 0 24 24"><path d="m9 7-5 5 5 5M15 7l5 5-5 5" /></svg></span></span>
            </figure>
            {note.trim() ? <p className="hb-ba__note">{note.trim()}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
