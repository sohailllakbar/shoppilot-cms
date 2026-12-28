import { t } from "../words";
import { useState, type CSSProperties } from "react";
import { promiseIcons, type PromiseLineSettings } from "./blockSettings";
import { lineColour, pageColour, softColour, textFont } from "./blockLook";

const seconds = { slow: 0.55, normal: 0.36, fast: 0.22 } as const;

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-line{position:relative;overflow:hidden;padding-block:17px;font-family:${textFont};font-size:14px;line-height:22px}` +
  `.hb-line--light{--hb-back:${pageColour};color:#111827;border-block:1px solid ${lineColour}}.hb-line--soft{--hb-back:${softColour};color:#17181c}.hb-line--dark{--hb-back:#17181c;color:#fff}.hb-line{background:var(--hb-back)}` +
  ".hb-line__track{display:flex;width:max-content;animation:hb-line var(--hb-time) linear infinite}" +
  ".hb-line .hb-line__group{display:flex;flex-shrink:0;min-width:100cqi;justify-content:space-around;margin:0;padding:0;list-style:none}" +
  ".hb-line .hb-line__item{display:flex;align-items:center;gap:10px;margin:0;padding-inline:26px;white-space:nowrap;color:inherit}" +
  ".hb-line__item svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}" +
  ".hb-line--still .hb-line__track,.hb-line:hover .hb-line__track{animation-play-state:paused}" +
  // Something that moves by itself needs a way to stop it.
  ".hb-line__stop{position:absolute;inset:0 0 0 auto;display:grid;place-items:center;width:44px;border:0;padding:0;background:var(--hb-back);color:inherit;cursor:pointer}" +
  ".hb-line__stop svg{width:14px;height:14px;fill:currentColor}.hb-line__stop:focus-visible{outline:2px solid currentColor;outline-offset:-6px}" +
  "@keyframes hb-line{to{transform:translateX(var(--hb-way,-50%))}}[dir=rtl] .hb-line{--hb-way:50%}" +
  "@media (prefers-reduced-motion:reduce){.hb-line__track{animation:none;width:auto}.hb-line .hb-line__group{width:100%;min-width:0;flex-wrap:wrap;justify-content:center;row-gap:8px}.hb-line .hb-line__group[aria-hidden],.hb-line__stop{display:none}}";

/** A quiet line of promises that moves by: "Free delivery · Easy returns · Made in Lahore". */
export function PromiseLine({ items, tone, speed }: PromiseLineSettings) {
  const [isStill, setIsStill] = useState(false);
  const shown = items.filter((item) => item.text.trim());
  if (!shown.length) return null;

  // The more there is to read, the longer one round takes, so the pace stays the same.
  const letters = shown.reduce((sum, item) => sum + item.text.length + 10, 0);
  const time = Math.max(14, Math.round(Math.max(letters, 110) * seconds[speed]));
  const group = (isCopy: boolean) => (
    <ul className="hb-line__group" aria-hidden={isCopy || undefined}>
      {shown.map((item, index) => (
        <li key={index} className="hb-line__item">
          {item.icon === "none" ? null : <svg aria-hidden="true" viewBox="0 0 24 24"><path d={promiseIcons[item.icon].path} /></svg>}
          {item.text.trim()}
        </li>
      ))}
    </ul>
  );

  return (
    <section className="hb-host" aria-label={t("Good to know")}>
      <style>{css}</style>
      <div className={`hb-line hb-line--${tone}${isStill ? " hb-line--still" : ""}`} style={{ "--hb-time": `${time}s` } as CSSProperties}>
        <div className="hb-line__track">
          {group(false)}
          {group(true)}
        </div>
        <button type="button" className="hb-line__stop" aria-label={isStill ? t("Let the line move") : t("Stop the moving line")} onClick={() => setIsStill(!isStill)}>
          <svg aria-hidden="true" viewBox="0 0 14 14"><path d={isStill ? "M3 1.5v11l9-5.5z" : "M3 2h3v10H3zM8 2h3v10H8z"} /></svg>
        </button>
      </div>
    </section>
  );
}
