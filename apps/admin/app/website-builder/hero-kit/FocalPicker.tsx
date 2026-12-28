"use client";

import { heroPositionFocal, type HeroFocalPoint, type HeroImage, type HeroPosition } from "@shoppilot/shared";
import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { PositionGrid, Slider } from "./controls";

/** Click or drag on the photo to choose what the hero keeps in view. */
export function FocalPicker({ image, value, onChange }: { image: HeroImage | null; value: HeroFocalPoint; onChange: (value: HeroFocalPoint) => void }) {
  const surface = useRef<HTMLDivElement>(null);

  const moveTo = (event: PointerEvent<HTMLDivElement>) => {
    const rect = surface.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    onChange({
      x: Math.round(Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100))),
      y: Math.round(Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100)))
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!delta) return;
    event.preventDefault();
    onChange({ x: Math.min(100, Math.max(0, value.x + (delta[0] ?? 0))), y: Math.min(100, Math.max(0, value.y + (delta[1] ?? 0))) });
  };

  if (!image) {
    return <p className="rounded-md border border-dashed border-zinc-700 px-3 py-6 text-center text-[11px] text-zinc-500">Add a photo to choose its focus area.</p>;
  }

  return (
    <div
      ref={surface}
      role="application"
      tabIndex={0}
      aria-label={`Photo focus area, ${value.x}% across, ${value.y}% down. Use the arrow keys to move it.`}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        moveTo(event);
      }}
      onPointerMove={(event) => event.buttons === 1 && moveTo(event)}
      className="relative cursor-crosshair touch-none overflow-hidden rounded-md border border-zinc-700 bg-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.url} alt="" draggable={false} className="block max-h-44 w-full select-none object-contain" />
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_33%,rgba(255,255,255,0.25)_33.5%,transparent_34%,transparent_66%,rgba(255,255,255,0.25)_66.5%,transparent_67%),linear-gradient(to_bottom,transparent_33%,rgba(255,255,255,0.25)_33.5%,transparent_34%,transparent_66%,rgba(255,255,255,0.25)_66.5%,transparent_67%)]" />
      <span
        className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 own-colours rounded-full border-2 border-white bg-emerald-500/60 shadow-[0_0_0_2px_rgba(0,0,0,0.5)]"
        style={{ left: `${value.x}%`, top: `${value.y}%` }}
      />
    </div>
  );
}

export const nearestPosition = (focal: HeroFocalPoint): HeroPosition | null => {
  const entry = (Object.entries(heroPositionFocal) as Array<[HeroPosition, HeroFocalPoint]>).find(([, point]) => point.x === focal.x && point.y === focal.y);
  return entry ? entry[0] : null;
};

/** The focus-area picker with its quick positions and left/right + up/down sliders. */
export function FocalControls({ image, value, onChange }: { image: HeroImage | null; value: HeroFocalPoint; onChange: (value: HeroFocalPoint) => void }) {
  return (
    <div className="space-y-2.5">
      <FocalPicker image={image} value={value} onChange={onChange} />
      <div className="flex items-start gap-3 max-lg:flex-col">
        <PositionGrid label="Quick focus positions" highlight="image" value={nearestPosition(value)} onChange={(position) => onChange({ ...heroPositionFocal[position] })} />
        <div className="min-w-0 flex-1 space-y-2 max-lg:w-full">
          <div>
            <p className="mb-1 text-[11px] text-zinc-500">Left ↔ right</p>
            <Slider label="Focus left to right" value={value.x} min={0} max={100} unit="%" onChange={(x) => onChange({ ...value, x })} />
          </div>
          <div>
            <p className="mb-1 text-[11px] text-zinc-500">Top ↕ bottom</p>
            <Slider label="Focus top to bottom" value={value.y} min={0} max={100} unit="%" onChange={(y) => onChange({ ...value, y })} />
          </div>
        </div>
      </div>
    </div>
  );
}
