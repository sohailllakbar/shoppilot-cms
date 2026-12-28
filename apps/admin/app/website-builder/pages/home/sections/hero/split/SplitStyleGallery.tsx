"use client";

import { cloneSplitConfig, photoPanels, recommendSplitStyles, splitStylePresets, type SplitConfig, type SplitPhotoPanel } from "@shoppilot/shared";
import { SplitHero } from "@shoppilot/shared/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { analyzePhotoMood } from "../../../../../hero-kit/analyzeImage";

const STAGE_WIDTH = 1200;
const STAGE_HEIGHT = 520;

/** One style, drawn small: the real split component with the style applied to the merchant's own words and photo. */
function Thumb({ config, scopeKey }: { config: SplitConfig; scopeKey: string }) {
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
        <SplitHero config={config} previewDevice="desktop" viewportHeight={STAGE_HEIGHT} headerOffset={0} scopeKey={scopeKey} />
      </div>
    </div>
  );
}

/** A grid of every style as a picture, so choosing one is a matter of looking. */
export function SplitStyleGallery({ config, onPick }: { config: SplitConfig; onPick: (id: string) => void }) {
  const thumbs = useMemo(
    () =>
      splitStylePresets.map((preset) => {
        const styled = cloneSplitConfig(config);
        preset.apply(styled);
        // Still pictures: nothing hidden, no slow zoom, no countdown ticking, and a fixed height.
        styled.visibility = { enabled: true, devices: { desktop: true, tablet: true, mobile: true } };
        styled.row.frame = { ...styled.row.frame, width: "full", marginTop: 0, marginBottom: 0 };
        styled.row.responsive.base.height = { preset: "custom", custom: STAGE_HEIGHT };
        for (const panel of styled.panels) {
          if (panel.kind === "photo") (panel as SplitPhotoPanel).look.kenBurns = false;
          else panel.promo.countdown.enabled = false;
        }
        return { preset, styled };
      }),
    [config]
  );

  // Look at the photo once and mark the styles that suit it. Ignorable, never automatic.
  const photoUrl = photoPanels(config)[0]?.images.desktop?.url ?? null;
  const [picks, setPicks] = useState<Array<{ id: string; reason: string }>>([]);
  useEffect(() => {
    setPicks([]);
    if (!photoUrl) return undefined;
    let cancelled = false;
    void analyzePhotoMood(photoUrl).then((mood) => {
      if (!cancelled && mood) setPicks(recommendSplitStyles(mood));
    });
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);
  const ordered = useMemo(() => {
    const rank = (id: string) => {
      const index = picks.findIndex((pick) => pick.id === id);
      return index < 0 ? 99 : index;
    };
    return [...thumbs].sort((a, b) => rank(a.preset.id) - rank(b.preset.id));
  }, [thumbs, picks]);

  return (
    <div className="grid grid-cols-2 gap-2">
      {ordered.map(({ preset, styled }) => (
        <button
          key={preset.id}
          type="button"
          onClick={() => onPick(preset.id)}
          title={preset.description}
          className="group rounded-md border border-zinc-700 bg-zinc-900 p-1.5 text-left transition hover:border-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Thumb config={styled} scopeKey={`gallery-${preset.id}`} />
          <span className="mt-1 block truncate text-[11px] font-medium text-zinc-300 group-hover:text-strong">{preset.label}</span>
          {picks.find((pick) => pick.id === preset.id) ? (
            <span className="block truncate text-[10px] font-semibold text-emerald-300" title={picks.find((pick) => pick.id === preset.id)?.reason}>
              ✦ Suits your photo
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
