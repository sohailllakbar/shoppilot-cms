"use client";

import { createDefaultConfig, type HeroAnimationType, type HeroHeadingTag, say } from "@shoppilot/shared";
import { RotateCcw, Settings2 } from "lucide-react";
import { Disclosure, Field, Group, Notice, Segmented, SelectInput, Slider, SwitchRow, TextInput, buttonClass, inputClass, useEditor } from "./ui";
import { ask } from "../../../../../../components/AskWindow";
import { resetDesignQuestion } from "../../../../../hero-kit/questions";

const animationOptions: Array<{ value: HeroAnimationType; label: string }> = [
  { value: "none", label: "None" },
  { value: "fade", label: "Fade in" },
  { value: "slide_up", label: "Slide up" },
  { value: "zoom", label: "Subtle zoom" }
];

const headingTagOptions: Array<{ value: HeroHeadingTag; label: string }> = [
  { value: "h1", label: "Page title (H1)" },
  { value: "h2", label: "Section heading (H2)" },
  { value: "h3", label: "Sub-heading (H3)" }
];

export function AdvancedPanel({ onReplay }: { onReplay: () => void }) {
  const editor = useEditor();
  const { config, set, update } = editor;
  const { visibility, schedule, animation, advanced } = config;

  /** Back to the built-in look — but the merchant's own words, photos and links stay. */
  const resetDesign = async () => {
    if (!(await ask(resetDesignQuestion("The look goes", "Your text, photos and button links stay.")))) return;
    update((draft) => {
      const fresh = createDefaultConfig();
      draft.typography = fresh.typography;
      draft.frame = fresh.frame;
      draft.overlay = fresh.overlay;
      draft.panel = fresh.panel;
      draft.animation = fresh.animation;
      draft.background.fit = fresh.background.fit;
      draft.background.filter = fresh.background.filter;
      draft.background.kenBurns = fresh.background.kenBurns;
      draft.background.fallbackColor = fresh.background.fallbackColor;
      draft.buttons.gap = fresh.buttons.gap;
      draft.buttons.align = fresh.buttons.align;
      for (const which of ["primary", "secondary"] as const) {
        draft.buttons[which] = { ...fresh.buttons[which], label: draft.buttons[which].label, link: draft.buttons[which].link };
      }
      draft.responsive = {
        base: {
          ...fresh.responsive.base,
          showEyebrow: draft.responsive.base.showEyebrow,
          showDescription: draft.responsive.base.showDescription,
          showPrimaryButton: draft.responsive.base.showPrimaryButton,
          showSecondaryButton: draft.responsive.base.showSecondaryButton
        },
        tablet: {},
        mobile: {}
      };
    });
  };

  return (
    <Group title="Advanced Settings" icon={Settings2} summary="Visibility, schedule, motion, accessibility">
      <Disclosure label="Visibility & schedule" defaultOpen>
        <SwitchRow label="Show this hero on the website" help="Turn off to hide it without deleting anything." checked={visibility.enabled} onChange={(value) => set("visibility.enabled", value)} />
        {visibility.enabled ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">Show on</p>
            {(["desktop", "tablet", "mobile"] as const).map((device) => (
              <SwitchRow key={device} label={device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Mobile"} checked={visibility.devices[device]} onChange={(value) => set(`visibility.devices.${device}`, value)} />
            ))}
            {!visibility.devices.desktop && !visibility.devices.tablet && !visibility.devices.mobile ? <Notice tone="error">Choose at least one device.</Notice> : null}
          </div>
        ) : null}

        <SwitchRow label="Always show" help="Turn off to show the hero only between two dates." checked={schedule.alwaysShow} onChange={(value) => set("schedule.alwaysShow", value)} />
        {!schedule.alwaysShow ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="From" htmlFor="toi-start">
              <input id="toi-start" type="date" value={schedule.startDate ?? ""} onChange={(event) => set("schedule.startDate", event.target.value || null)} className={inputClass} />
            </Field>
            <Field label="Until" htmlFor="toi-end">
              <input id="toi-end" type="date" value={schedule.endDate ?? ""} min={schedule.startDate ?? undefined} onChange={(event) => set("schedule.endDate", event.target.value || null)} className={inputClass} />
            </Field>
            {schedule.startDate && schedule.endDate && schedule.endDate < schedule.startDate ? (
              <div className="col-span-2">
                <Notice tone="error">The end date can't be before the start date.</Notice>
              </div>
            ) : null}
            <p className="col-span-2 text-[11px] leading-4 text-zinc-500">Dates use your store's timezone, from the start of the first day to the end of the last.</p>
          </div>
        ) : null}
      </Disclosure>

      <Disclosure label="Animation">
        <Field label="Entrance" path="animation.type" help="Plays once when the page loads. Skipped for visitors who prefer reduced motion.">
          <Segmented label="Entrance animation" columns={2} value={animation.type} options={animationOptions} onChange={(value) => set("animation.type", value)} />
        </Field>
        {animation.type !== "none" ? (
          <>
            <Field label="Duration" path="animation.duration">
              <Slider label="Animation duration" value={animation.duration} min={100} max={3000} step={50} unit="ms" onChange={(value) => set("animation.duration", value)} />
            </Field>
            <Field label="Delay" path="animation.delay">
              <Slider label="Animation delay" value={animation.delay} min={0} max={2000} step={50} unit="ms" onChange={(value) => set("animation.delay", value)} />
            </Field>
            <SwitchRow label="Arrive one by one" help="Label, heading, text and buttons appear in sequence." checked={animation.stagger} onChange={(value) => set("animation.stagger", value)} />
            <button type="button" className={buttonClass} onClick={onReplay}>
              <RotateCcw className="h-3.5 w-3.5" /> Replay in preview
            </button>
          </>
        ) : null}
      </Disclosure>

      <Disclosure label="Accessibility">
        <Field label="Heading level" path="advanced.headingTag" help="Use “Page title” for the main heading of the page — a page should only have one.">
          <SelectInput value={advanced.headingTag} options={headingTagOptions} onChange={(value) => set("advanced.headingTag", value)} />
        </Field>
        <Field label="Section label for screen readers (optional)" path="advanced.ariaLabel">
          <TextInput value={advanced.ariaLabel} onChange={(value) => set("advanced.ariaLabel", value)} maxLength={120} placeholder="Featured collection" />
        </Field>
      </Disclosure>

      <Disclosure label="Developer options">
        <Field label="Section ID" path="advanced.anchorId" help="Lets a button link to this hero with “Section on this page”. Letters, numbers, - and _.">
          <TextInput value={advanced.anchorId} onChange={(value) => set("advanced.anchorId", value.replace(/[^A-Za-z0-9_-]/g, ""))} maxLength={64} placeholder="hero" />
        </Field>
        <Field label="Extra CSS class" path="advanced.className" help="For your developer — adds a class name to the hero for custom styling.">
          <TextInput value={advanced.className} onChange={(value) => set("advanced.className", value.replace(/[^A-Za-z0-9_\- ]/g, ""))} maxLength={120} placeholder="my-hero" />
        </Field>
      </Disclosure>

      <div className="border-t border-zinc-800 pt-3">
        <button type="button" className={`${buttonClass} w-full text-red-300 hover:text-red-200`} onClick={resetDesign}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset design to defaults
        </button>
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">{say("Restores colours, sizes, layout and overlay. Your text, photos and button links stay. You can undo this.")}</p>
      </div>
    </Group>
  );
}
