"use client";

import { cloneConfig, heroStylePresets, type TextOverImageConfig, say } from "@shoppilot/shared";
import { TextOverImageHero } from "@shoppilot/shared/react";
import { useEffect, useMemo, useRef, useState } from "react";

const STAGE_WIDTH = 1200;
const STAGE_HEIGHT = 675;

/** One style, drawn small: the real hero component with the style applied to the merchant's own words and photo. */
function Thumb({ config, scopeKey }: { config: TextOverImageConfig; scopeKey: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.15);

  useEffect(() => {
    const element = box.current;
    if (!element) return undefined;
    const measure = () => setScale(element.clientWidth / STAGE_WIDTH);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="relative w-full overflow-hidden rounded bg-zinc-950" style={{ aspectRatio: `${STAGE_WIDTH} / ${STAGE_HEIGHT}` }} aria-hidden="true" inert>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: STAGE_WIDTH, height: STAGE_HEIGHT, transform: `scale(${scale})`, overflow: "hidden" }}>
        <TextOverImageHero config={config} previewDevice="desktop" viewportHeight={STAGE_HEIGHT} headerOffset={0} scopeKey={scopeKey} />
      </div>
    </div>
  );
}

/** A grid of every style as a picture, so choosing one is a matter of looking. */
export function StyleGallery({ config, onPick }: { config: TextOverImageConfig; onPick: (id: string) => void }) {
  const thumbs = useMemo(
    () =>
      heroStylePresets.map((preset) => {
        const styled = preset.apply(cloneConfig(config));
        // Still pictures: no entrance animation, no slow zoom, nothing hidden, no countdown ticking.
        styled.animation = { ...styled.animation, type: "none" };
        styled.background.kenBurns = false;
        styled.visibility = { enabled: true, devices: { desktop: true, tablet: true, mobile: true } };
        styled.responsive.base.height = { preset: "custom", custom: STAGE_HEIGHT };
        return { preset, styled };
      }),
    [config]
  );

  return (
    <div className="grid grid-cols-2 gap-2">
      {thumbs.map(({ preset, styled }) => (
        <button
          key={preset.id}
          type="button"
          onClick={() => onPick(preset.id)}
          title={say(preset.description)}
          className="group rounded-md border border-zinc-700 bg-zinc-900 p-1.5 text-left transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Thumb config={styled} scopeKey={`gallery-${preset.id}`} />
          <span className="mt-1 block truncate text-[11px] font-medium text-zinc-300 group-hover:text-strong">{say(preset.name)}</span>
        </button>
      ))}
    </div>
  );
}
