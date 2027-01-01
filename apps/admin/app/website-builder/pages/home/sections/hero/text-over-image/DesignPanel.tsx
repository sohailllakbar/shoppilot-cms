"use client";

import {
  applyOverlayPreset,
  overlayBackground,
  overlayPresetLabels,
  type HeroOverlay,
  type HeroOverlayPreset, say
} from "@shoppilot/shared";
import { Layers, Plus, X } from "lucide-react";
import { ColorInput, Disclosure, Field, Group, Notice, PositionGrid, Segmented, Slider, SwitchRow, useEditor } from "./ui";

const presetOrder: Array<Exclude<HeroOverlayPreset, "custom">> = ["none", "light", "balanced", "strong", "left_gradient", "bottom_gradient"];

/** A stand-in photo, so each preset tile shows what the overlay does to a picture. */
const samplePhoto = "linear-gradient(135deg,#c8d3df 0%,#8497ad 45%,#44546b 100%)";

// Where the overlay is darkest, and the gradient angle that produces it (the
// first colour stop sits on that side).
const sides: Array<{ label: string; angle: number; col: number; row: number }> = [
  { label: "Top left", angle: 135, col: 1, row: 1 },
  { label: "Top", angle: 180, col: 2, row: 1 },
  { label: "Top right", angle: 225, col: 3, row: 1 },
  { label: "Left", angle: 90, col: 1, row: 2 },
  { label: "Right", angle: 270, col: 3, row: 2 },
  { label: "Bottom left", angle: 45, col: 1, row: 3 },
  { label: "Bottom", angle: 0, col: 2, row: 3 },
  { label: "Bottom right", angle: 315, col: 3, row: 3 }
];

function SideGrid({ angle, onChange }: { angle: number; onChange: (angle: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Darkest side" className="grid aspect-[16/9] w-full max-w-[180px] grid-cols-3 grid-rows-3 gap-1 rounded-md border border-zinc-700 bg-zinc-900 p-1">
      {sides.map((side) => {
        const active = Math.round(angle) === side.angle;
        return (
          <button
            key={side.label}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Darkest at ${side.label.toLowerCase()}`}
            title={`Darkest at ${side.label.toLowerCase()}`}
            onClick={() => onChange(side.angle)}
            style={{ gridColumn: side.col, gridRow: side.row }}
            className={`rounded transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "bg-emerald-500" : "bg-zinc-800 hover:bg-zinc-700"}`}
          />
        );
      })}
      <span style={{ gridColumn: 2, gridRow: 2 }} aria-hidden="true" className="rounded bg-[repeating-linear-gradient(45deg,rgb(var(--zinc-800)),rgb(var(--zinc-800))_3px,rgb(var(--zinc-900))_3px,rgb(var(--zinc-900))_6px)]" />
    </div>
  );
}

export function DesignPanel() {
  const editor = useEditor();
  const { config, update } = editor;
  const { overlay, panel } = config;

  const choosePreset = (preset: Exclude<HeroOverlayPreset, "custom">) =>
    update((draft) => {
      draft.overlay = applyOverlayPreset(preset);
    });

  /** Any hand edit turns the preset into "Custom" so the tile highlight stays honest. */
  const patchOverlay = (patch: Partial<HeroOverlay>, key: string) =>
    update((draft) => {
      draft.overlay = { ...draft.overlay, ...patch, preset: "custom", enabled: true };
    }, `overlay.${key}`);

  const patchStop = (index: number, patch: Partial<HeroOverlay["stops"][number]>, key: string) =>
    update((draft) => {
      draft.overlay.stops = draft.overlay.stops.map((stop, stopIndex) => (stopIndex === index ? { ...stop, ...patch } : stop));
      draft.overlay.preset = "custom";
      draft.overlay.enabled = true;
    }, `overlay.stop.${index}.${key}`);

  const summary = overlay.enabled ? overlayPresetLabels[overlay.preset] : "No overlay";

  return (
    <Group title="Design & Overlay" icon={Layers} summary={`Overlay: ${summary}`} defaultOpen>
      <div>
        <p className="mb-1.5 text-xs font-medium text-zinc-300">Photo overlay</p>
        <div role="radiogroup" aria-label="Overlay style" className="grid grid-cols-3 gap-2">
          {presetOrder.map((preset) => {
            const background = overlayBackground(applyOverlayPreset(preset));
            const active = overlay.preset === preset;
            return (
              <button
                key={preset}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => choosePreset(preset)}
                className={`group overflow-hidden rounded-md border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${active ? "border-emerald-500 ring-1 ring-emerald-500" : "border-zinc-700 hover:border-zinc-500"}`}
              >
                <span className="block h-12 w-full" style={{ backgroundImage: [background, samplePhoto].filter(Boolean).join(",") }} />
                <span className={`block truncate px-1.5 py-1 text-[11px] max-lg:whitespace-normal font-medium ${active ? "text-emerald-300" : "text-zinc-300"}`}>{overlayPresetLabels[preset]}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">
          Darkens the photo so the text stays easy to read. {overlay.preset === "custom" ? "You're using a custom overlay." : ""}
        </p>
      </div>

      <Disclosure label="Customize overlay" defaultOpen={overlay.preset === "custom"}>
        <SwitchRow label="Show overlay" checked={overlay.enabled} onChange={(enabled) => update((draft) => void (draft.overlay.enabled = enabled), "overlay.enabled")} />

        {overlay.enabled ? (
          <>
            <Field label="Style">
              <Segmented
                label="Overlay style"
                value={overlay.type}
                onChange={(type) => patchOverlay({ type }, "type")}
                options={[
                  { value: "solid", label: say("Solid colour") },
                  { value: "linear", label: "Gradient" },
                  { value: "radial", label: "Spotlight" }
                ]}
              />
            </Field>

            {overlay.type === "solid" ? (
              <Field label={say("Colour")}>
                <ColorInput label={say("Overlay colour")} value={overlay.color} onChange={(color) => patchOverlay({ color }, "color")} />
              </Field>
            ) : null}

            {overlay.type === "linear" ? (
              <Field label="Darkest side">
                <SideGrid angle={overlay.angle} onChange={(angle) => patchOverlay({ angle }, "angle")} />
                <div className="pt-2">
                  <Slider label="Exact gradient angle" value={overlay.angle} min={0} max={360} unit="°" onChange={(angle) => patchOverlay({ angle }, "angle")} />
                </div>
              </Field>
            ) : null}

            {overlay.type === "radial" ? (
              <Field label={say("Centre of the spotlight")}>
                <PositionGrid label={say("Spotlight centre")} highlight="image" value={overlay.radialPosition} onChange={(radialPosition) => patchOverlay({ radialPosition }, "radialPosition")} />
              </Field>
            ) : null}

            {overlay.type !== "solid" ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-zinc-300">{say("Colours")}</p>
                {overlay.stops.map((stop, index) => (
                  <div key={index} className="space-y-2 rounded-md border border-zinc-800 bg-zinc-950/50 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-zinc-400">{index === 0 ? "Start" : index === overlay.stops.length - 1 ? "End" : `Middle ${index}`}</span>
                      {overlay.stops.length > 2 ? (
                        <button
                          type="button"
                          aria-label={say`Remove colour ${index + 1}`}
                          onClick={() =>
                            update((draft) => {
                              draft.overlay.stops = draft.overlay.stops.filter((_, stopIndex) => stopIndex !== index);
                              draft.overlay.preset = "custom";
                            })
                          }
                          className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    <ColorInput label={say`Overlay colour ${index + 1}`} value={stop.color} onChange={(color) => patchStop(index, { color }, "color")} />
                    <div>
                      <p className="mb-1 text-[11px] text-zinc-500">Opacity</p>
                      <Slider label={say`Colour ${index + 1} opacity`} value={stop.opacity} min={0} max={100} unit="%" onChange={(opacity) => patchStop(index, { opacity }, "opacity")} />
                    </div>
                    <div>
                      <p className="mb-1 text-[11px] text-zinc-500">Position</p>
                      <Slider label={say`Colour ${index + 1} position`} value={stop.position} min={0} max={100} unit="%" onChange={(position) => patchStop(index, { position }, "position")} />
                    </div>
                  </div>
                ))}
                {overlay.stops.length < 4 ? (
                  <button
                    type="button"
                    onClick={() =>
                      update((draft) => {
                        const last = draft.overlay.stops[draft.overlay.stops.length - 1];
                        draft.overlay.stops = [...draft.overlay.stops, { color: last?.color ?? "#000000", opacity: 30, position: 100 }];
                        draft.overlay.preset = "custom";
                      })
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-dashed border-zinc-600 px-2.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-400 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <Plus className="h-3 w-3" /> {say("Add a colour")}
                  </button>
                ) : null}
              </div>
            ) : null}

            <Field label={overlay.type === "solid" ? "Strength" : "Overall strength"}>
              <Slider label="Overlay strength" value={overlay.opacity} min={0} max={100} unit="%" onChange={(opacity) => patchOverlay({ opacity }, "opacity")} />
            </Field>
          </>
        ) : null}
      </Disclosure>

      <Disclosure label="Text background" defaultOpen={panel.enabled}>
        <SwitchRow label="Put the text on a panel" help="A tinted box behind the text, for photos where the overlay isn't enough." checked={panel.enabled} onChange={(value) => editor.set("panel.enabled", value)} />
        {panel.enabled ? (
          <>
            <Field label={say("Panel colour")} path="panel.color">
              <ColorInput label={say("Panel colour")} value={panel.color} onChange={(value) => editor.set("panel.color", value)} />
            </Field>
            <Field label="Panel opacity" path="panel.opacity">
              <Slider label="Panel opacity" value={panel.opacity} min={0} max={100} unit="%" onChange={(value) => editor.set("panel.opacity", value)} />
            </Field>
            <Field label="Panel padding" path="panel.padding">
              <Slider label="Panel padding" value={panel.padding} min={0} max={96} unit="px" onChange={(value) => editor.set("panel.padding", value)} />
            </Field>
            <Field label="Panel corners" path="panel.radius">
              <Slider label="Panel corners" value={panel.radius} min={0} max={64} unit="px" onChange={(value) => editor.set("panel.radius", value)} />
            </Field>
          </>
        ) : null}
      </Disclosure>

      {!overlay.enabled && !panel.enabled ? (
        <Notice tone="info">{say("With no overlay, make sure your text colour stands out against the photo.")}</Notice>
      ) : null}
    </Group>
  );
}
