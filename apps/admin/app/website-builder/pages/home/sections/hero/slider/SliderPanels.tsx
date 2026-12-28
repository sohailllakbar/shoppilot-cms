"use client";

import {
  SLIDER_MAX_SLIDES,
  createDefaultSliderConfig,
  createSliderSlide,
  nextSlideId,
  setSlideImage,
  sliderIndicatorLabels,
  sliderIndicators,
  sliderRecommendedSize,
  sliderShapeLabels,
  sliderShapes,
  sliderTransitionLabels,
  sliderTransitions,
  type HeroDevice,
  type HeroImage,
  type SliderConfig,
  type SliderShape,
  type SliderSlide
} from "@shoppilot/shared";
import { ArrowDown, ArrowUp, Copy, GalleryHorizontal, GripVertical, Layers, LayoutTemplate, Plus, RotateCcw, Settings2, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Disclosure, Group, Notice, SelectInput, Slider, SwitchRow, TextInput, buttonClass, inputClass } from "../../../../../hero-kit/controls";
import { PlainFieldView } from "../../../../../hero-kit/fields";
import { getIn, stableStringify } from "../../../../../hero-kit/history";
import { ImagePicker } from "../../../../../hero-kit/ImagePicker";
import { LinkPicker } from "../../../../../hero-kit/LinkPicker";
import { useSlider } from "./useSliderEditor";
import { ask } from "../../../../../../components/AskWindow";
import { resetDesignQuestion } from "../../../../../hero-kit/questions";

const defaults = createDefaultSliderConfig();

export function Field({ label, path, help, htmlFor, children }: { label: string; path?: string; help?: string; htmlFor?: string; children: ReactNode }) {
  const editor = useSlider();
  const modified = path ? stableStringify(getIn(editor.config, path)) !== stableStringify(getIn(defaults, path)) : false;
  return (
    <PlainFieldView label={label} htmlFor={htmlFor} help={help} modified={modified} onReset={path ? () => editor.reset(path) : undefined}>
      {children}
    </PlainFieldView>
  );
}

const deviceName = (device: HeroDevice) => (device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Phone");

/** One slide's editing form: its pictures, link and description. */
export function SlideEditor({ slide, index, onBusyChange }: { slide: SliderSlide; index: number; onBusyChange: (busy: boolean) => void }) {
  const { update } = useSlider();
  const change = (apply: (draft: SliderSlide) => void) => update((draft) => {
      const target = draft.slides.find((candidate) => candidate.id === slide.id);
      if (target) apply(target);
    });
  const setImage = (slot: HeroDevice) => (image: HeroImage | null) => update((draft) => setSlideImage(draft, slide.id, slot, image));

  return (
    <div className="space-y-3 rounded-md border border-zinc-800 bg-zinc-900/40 p-3">
      <ImagePicker
        label={`Slide ${index + 1} banner (desktop)`}
        value={slide.images.desktop}
        onChange={setImage("desktop")}
        onBusyChange={onBusyChange}
        recommendedWidth={1400}
        helper={`The finished design. About ${sliderRecommendedSize.desktop.width} × ${sliderRecommendedSize.desktop.height}px.`}
      />
      <Disclosure label="Different banners for tablet & phone" defaultOpen={Boolean(slide.images.tablet || slide.images.mobile)}>
        <ImagePicker label="Tablet banner" value={slide.images.tablet} onChange={setImage("tablet")} onBusyChange={onBusyChange} optional fallbackName="desktop banner" recommendedWidth={900} />
        <ImagePicker
          label="Phone banner"
          value={slide.images.mobile}
          onChange={setImage("mobile")}
          onBusyChange={onBusyChange}
          optional
          fallbackName="desktop banner"
          recommendedWidth={700}
          helper={`A taller design (for example ${sliderRecommendedSize.mobile.width} × ${sliderRecommendedSize.mobile.height}px) reads best on a phone.`}
        />
      </Disclosure>
      <PlainFieldView label="Where this slide goes (optional)">
        <LinkPicker link={slide.link} onChange={(link) => change((draft) => void (draft.link = link))} />
      </PlainFieldView>
      {slide.link.type !== "none" ? <SwitchRow label="Open in a new tab" checked={slide.newTab} onChange={(value) => change((draft) => void (draft.newTab = value))} /> : null}
      <Disclosure label="Only show between dates (optional)" defaultOpen={Boolean(slide.startDate || slide.endDate)}>
        <p className="text-[11px] leading-4 text-zinc-500">Great for a sale: add the slide now and it appears and disappears on its own. Dates use your store's timezone. Leave one empty for “no start” or “no end”.</p>
        <div className="grid grid-cols-2 gap-2">
          <PlainFieldView label="From" htmlFor={`${slide.id}-start`}>
            <input id={`${slide.id}-start`} type="date" value={slide.startDate ?? ""} onChange={(event) => change((draft) => void (draft.startDate = event.target.value || null))} className={inputClass} />
          </PlainFieldView>
          <PlainFieldView label="Until" htmlFor={`${slide.id}-end`}>
            <input id={`${slide.id}-end`} type="date" value={slide.endDate ?? ""} min={slide.startDate ?? undefined} onChange={(event) => change((draft) => void (draft.endDate = event.target.value || null))} className={inputClass} />
          </PlainFieldView>
        </div>
        {slide.startDate && slide.endDate && slide.endDate < slide.startDate ? <Notice tone="error">The end date can't be before the start date.</Notice> : null}
      </Disclosure>
      <PlainFieldView label="Describe the slide" help="Say what it shows, including the words written on it. Read aloud for screen readers.">
        <TextInput value={slide.altText} onChange={(value) => change((draft) => void (draft.altText = value))} maxLength={300} placeholder="Winter sale: up to 40% off all coats" />
      </PlainFieldView>
    </div>
  );
}

/** The slides: add, reorder, turn on/off, duplicate, remove — and edit the open one. */
export function SlidesGroup({ onBusyChange, selected, onSelect }: { onBusyChange: (busy: boolean) => void; selected: string; onSelect: (id: string) => void }) {
  const { config, update } = useSlider();
  const { slides } = config;
  const full = slides.length >= SLIDER_MAX_SLIDES;
  // Drag to reorder (the up/down buttons stay for keyboard and touch users).
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const add = () => {
    const id = nextSlideId(config);
    update((draft) => void draft.slides.push(createSliderSlide(id)));
    onSelect(id);
  };
  const move = (from: number, to: number) =>
    update((draft) => {
      if (to < 0 || to >= draft.slides.length) return;
      const [item] = draft.slides.splice(from, 1);
      if (item) draft.slides.splice(to, 0, item);
    });
  const duplicate = (slide: SliderSlide, from: number) => {
    if (full) return;
    const id = nextSlideId(config);
    update((draft) => void draft.slides.splice(from + 1, 0, { ...JSON.parse(JSON.stringify(slide)), id }));
    onSelect(id);
  };
  const remove = async (slide: SliderSlide) => {
    if (slides.length <= 1) return;
    if (!(await ask({ title: "Remove this slide?", text: "You can take this back with Undo.", yes: "Remove" }))) return;
    update((draft) => void (draft.slides = draft.slides.filter((candidate) => candidate.id !== slide.id)));
    if (selected === slide.id) onSelect(slides.find((candidate) => candidate.id !== slide.id)?.id ?? "");
  };

  return (
    <Group title="Slides" icon={GalleryHorizontal} summary={`${slides.filter((slide) => slide.active && slide.images.desktop).length} showing`} defaultOpen>
      <ul className="space-y-2">
        {slides.map((slide, index) => {
          const open = slide.id === selected;
          return (
            <li
              key={slide.id}
              onDragOver={(event) => {
                if (dragFrom === null) return;
                event.preventDefault();
                if (dragOver !== index) setDragOver(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragFrom !== null && dragFrom !== index) move(dragFrom, index);
                setDragFrom(null);
                setDragOver(null);
              }}
              className={`rounded-lg border ${open ? "border-emerald-500/50" : "border-zinc-800"} ${dragOver === index && dragFrom !== null && dragFrom !== index ? "ring-2 ring-emerald-400/70" : ""} ${dragFrom === index ? "opacity-50" : ""} bg-zinc-950`}
            >
              <div className="flex items-center gap-2 p-2 max-lg:flex-wrap">
                <span
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", slide.id);
                    setDragFrom(index);
                  }}
                  onDragEnd={() => {
                    setDragFrom(null);
                    setDragOver(null);
                  }}
                  title="Drag to reorder"
                  aria-hidden="true"
                  className="-ml-1 hidden shrink-0 cursor-grab touch-none rounded p-1 text-zinc-500 hover:text-zinc-200 active:cursor-grabbing sm:block"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <button type="button" onClick={() => onSelect(open ? "" : slide.id)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-2 text-left max-lg:basis-full">
                  {slide.images.desktop ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={slide.images.desktop.url} alt="" className="h-9 w-16 shrink-0 rounded object-cover" />
                  ) : (
                    <span className="grid h-9 w-16 shrink-0 place-items-center rounded bg-zinc-800 text-[10px] text-zinc-500">No image</span>
                  )}
                  <span className="min-w-0 truncate text-xs font-medium text-zinc-200">Slide {index + 1}{slide.altText ? ` · ${slide.altText}` : ""}</span>
                  {slide.startDate || slide.endDate ? <span className="shrink-0 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">Scheduled</span> : null}
                </button>
                <div className="flex shrink-0 items-center max-lg:w-full max-lg:justify-end">
                  <button type="button" className="inline-flex items-center justify-center rounded p-1.5 text-zinc-400 hover:text-strong disabled:opacity-30" aria-label={`Move slide ${index + 1} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex items-center justify-center rounded p-1.5 text-zinc-400 hover:text-strong disabled:opacity-30" aria-label={`Move slide ${index + 1} down`} disabled={index === slides.length - 1} onClick={() => move(index, index + 1)}>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex items-center justify-center rounded p-1.5 text-zinc-400 hover:text-strong disabled:opacity-30" aria-label={`Duplicate slide ${index + 1}`} disabled={full} onClick={() => duplicate(slide, index)}>
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" className="inline-flex items-center justify-center rounded p-1.5 text-zinc-400 hover:text-red-300 disabled:opacity-30" aria-label={`Remove slide ${index + 1}`} disabled={slides.length <= 1} onClick={() => remove(slide)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="border-t border-zinc-800 px-3 py-1.5">
                <SwitchRow label="Show this slide" checked={slide.active} onChange={(value) => update((draft) => {
                    const target = draft.slides[index];
                    if (target) target.active = value;
                  })} />
              </div>
              {open ? (
                <div className="border-t border-zinc-800 p-2">
                  <SlideEditor slide={slide} index={index} onBusyChange={onBusyChange} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <button type="button" className={`${buttonClass} w-full`} onClick={add} disabled={full}>
        <Plus className="h-3.5 w-3.5" /> {full ? `Limit of ${SLIDER_MAX_SLIDES} slides reached` : "Add a slide"}
      </button>
    </Group>
  );
}

/** How the slider moves and what controls visitors get. */
export function MotionGroup() {
  const { config, set } = useSlider();
  const { autoplay, controls } = config;
  return (
    <Group title="Animation & controls" icon={Layers} summary={`${sliderTransitionLabels[config.transition].split(" (")[0]} · ${autoplay.enabled ? `${autoplay.seconds}s` : "manual"}`}>
      <Field label="Animation" path="transition" help="Fade and zoom give a calm, premium feel. Slide lets visitors swipe like a gallery.">
        <SelectInput value={config.transition} options={sliderTransitions.map((value) => ({ value, label: sliderTransitionLabels[value] }))} onChange={(value) => set("transition", value)} />
      </Field>
      <Field label="Change speed" path="speed">
        <Slider label="Change speed" value={config.speed} min={0.2} max={2} step={0.1} unit="s" onChange={(value) => set("speed", value)} />
      </Field>
      <SwitchRow label="Change slides automatically" help="Pauses when a visitor hovers, touches or tabs away, and never runs for people who prefer reduced motion." checked={autoplay.enabled} onChange={(value) => set("autoplay.enabled", value)} />
      {autoplay.enabled ? (
        <Field label="Time on each slide" path="autoplay.seconds">
          <Slider label="Seconds per slide" value={autoplay.seconds} min={2} max={20} unit="s" onChange={(value) => set("autoplay.seconds", value)} />
        </Field>
      ) : null}
      <SwitchRow label="Arrows" help="Hidden on phones, where visitors swipe." checked={controls.arrows} onChange={(value) => set("controls.arrows", value)} />
      <SwitchRow label="Position indicator" checked={controls.dots} onChange={(value) => set("controls.dots", value)} />
      {controls.dots ? (
        <Field label="Indicator style" path="controls.indicator">
          <SelectInput value={controls.indicator} options={sliderIndicators.map((value) => ({ value, label: sliderIndicatorLabels[value] }))} onChange={(value) => set("controls.indicator", value)} />
        </Field>
      ) : null}
    </Group>
  );
}

/** The shape every slide is shown in, and the frame around the slider. */
export function ShapeGroup() {
  const { config, device, set } = useSlider();
  const options = sliderShapes.map((value) => ({ value, label: sliderShapeLabels[value] }));
  return (
    <Group title="Size & frame" icon={LayoutTemplate} summary="Shape, corners, spacing">
      {(["desktop", "tablet", "mobile"] as const).map((slot) => (
        <Field key={slot} label={`Shape on ${deviceName(slot).toLowerCase()}`} path={`sizing.${slot}.shape`} help={slot === device ? "This is the device you are previewing." : undefined}>
          <SelectInput value={config.sizing[slot].shape} options={options} onChange={(value: SliderShape) => set(`sizing.${slot}.shape`, value)} />
        </Field>
      ))}
      <Notice tone="info">Every slide uses the same shape so the page never jumps. It is chosen for you when you add the first banner; you can change it here.</Notice>
      <Field label="Keep this part in view" help="If a banner doesn't exactly match the shape, this point stays visible.">
        <div className="grid grid-cols-2 gap-3">
          <Slider label="Horizontal" value={config.focal.x} min={0} max={100} unit="%" onChange={(value) => set("focal.x", value)} />
          <Slider label="Vertical" value={config.focal.y} min={0} max={100} unit="%" onChange={(value) => set("focal.y", value)} />
        </div>
      </Field>
      <Field label="Width" path="frame.width">
        <SelectInput value={config.frame.width} options={[{ value: "full", label: "Edge to edge" }, { value: "contained", label: "Inside the page margins" }]} onChange={(value) => set("frame.width", value)} />
      </Field>
      <Field label="Rounded corners" path="frame.radius">
        <Slider label="Corner radius" value={config.frame.radius} min={0} max={48} unit="px" onChange={(value) => set("frame.radius", value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Space above" path="frame.marginTop">
          <Slider label="Space above" value={config.frame.marginTop} min={0} max={120} unit="px" onChange={(value) => set("frame.marginTop", value)} />
        </Field>
        <Field label="Space below" path="frame.marginBottom">
          <Slider label="Space below" value={config.frame.marginBottom} min={0} max={120} unit="px" onChange={(value) => set("frame.marginBottom", value)} />
        </Field>
      </div>
    </Group>
  );
}

export function AdvancedGroup() {
  const { config, set, update } = useSlider();
  const { visibility, schedule, advanced } = config;

  const resetDesign = async () => {
    if (!(await ask(resetDesignQuestion("The movement, size and frame go", "Your slides stay.")))) return;
    update((draft: SliderConfig) => {
      const fresh = createDefaultSliderConfig();
      draft.transition = fresh.transition;
      draft.speed = fresh.speed;
      draft.autoplay = fresh.autoplay;
      draft.controls = fresh.controls;
      draft.sizing = fresh.sizing;
      draft.focal = fresh.focal;
      draft.frame = fresh.frame;
    });
  };

  return (
    <Group title="Advanced Settings" icon={Settings2} summary="Visibility, schedule, accessibility">
      <Disclosure label="Visibility & schedule" defaultOpen>
        <SwitchRow label="Show this slider on the website" help="Turn off to hide it without deleting anything." checked={visibility.enabled} onChange={(value) => set("visibility.enabled", value)} />
        {visibility.enabled ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">Show on</p>
            {(["desktop", "tablet", "mobile"] as const).map((slot) => (
              <SwitchRow key={slot} label={deviceName(slot)} checked={visibility.devices[slot]} onChange={(value) => set(`visibility.devices.${slot}`, value)} />
            ))}
            {!visibility.devices.desktop && !visibility.devices.tablet && !visibility.devices.mobile ? <Notice tone="error">Choose at least one device.</Notice> : null}
          </div>
        ) : null}
        <SwitchRow label="Always show" help="Turn off to show the slider only between two dates." checked={schedule.alwaysShow} onChange={(value) => set("schedule.alwaysShow", value)} />
        {!schedule.alwaysShow ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="From" htmlFor="slider-start">
              <input id="slider-start" type="date" value={schedule.startDate ?? ""} onChange={(event) => set("schedule.startDate", event.target.value || null)} className={inputClass} />
            </Field>
            <Field label="Until" htmlFor="slider-end">
              <input id="slider-end" type="date" value={schedule.endDate ?? ""} min={schedule.startDate ?? undefined} onChange={(event) => set("schedule.endDate", event.target.value || null)} className={inputClass} />
            </Field>
            {schedule.startDate && schedule.endDate && schedule.endDate < schedule.startDate ? (
              <div className="col-span-2"><Notice tone="error">The end date can't be before the start date.</Notice></div>
            ) : null}
            <p className="col-span-2 text-[11px] leading-4 text-zinc-500">Dates use your store's timezone, from the start of the first day to the end of the last.</p>
          </div>
        ) : null}
      </Disclosure>
      <Disclosure label="Accessibility">
        <Field label="Label for screen readers (optional)" path="advanced.ariaLabel">
          <TextInput value={advanced.ariaLabel} onChange={(value) => set("advanced.ariaLabel", value)} maxLength={120} placeholder="Featured promotions" />
        </Field>
      </Disclosure>
      <Disclosure label="Developer options">
        <Field label="Section ID" path="advanced.anchorId" help="Lets a button link to this slider with “Section on this page”.">
          <TextInput value={advanced.anchorId} onChange={(value) => set("advanced.anchorId", value.replace(/[^A-Za-z0-9_-]/g, ""))} maxLength={64} placeholder="slider" />
        </Field>
        <Field label="Extra CSS class" path="advanced.className">
          <TextInput value={advanced.className} onChange={(value) => set("advanced.className", value.replace(/[^A-Za-z0-9_\- ]/g, ""))} maxLength={120} placeholder="my-slider" />
        </Field>
      </Disclosure>
      <div className="border-t border-zinc-800 pt-3">
        <button type="button" className={`${buttonClass} w-full text-red-300 hover:text-red-200`} onClick={resetDesign}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset animation, size & frame
        </button>
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">Your slides stay. You can undo this.</p>
      </div>
    </Group>
  );
}
