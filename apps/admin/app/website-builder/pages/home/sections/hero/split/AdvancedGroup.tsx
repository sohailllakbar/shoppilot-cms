"use client";

import { createDefaultPhotoPanel, createDefaultSplitConfig, createDefaultWordsPanel, type HeroHeadingTag, type SplitPanel, say } from "@shoppilot/shared";
import { RotateCcw, Settings2 } from "lucide-react";
import { Disclosure, Group, Notice, SelectInput, SwitchRow, TextInput, buttonClass, inputClass } from "../../../../../hero-kit/controls";
import { Field, useSplit } from "./fields";
import { ask } from "../../../../../../components/AskWindow";
import { resetDesignQuestion } from "../../../../../hero-kit/questions";

const headingTagOptions: Array<{ value: HeroHeadingTag; label: string }> = [
  { value: "h1", label: "Page title (H1)" },
  { value: "h2", label: "Section heading (H2)" },
  { value: "h3", label: "Sub-heading (H3)" }
];

export function AdvancedGroup() {
  const { config, set, update } = useSplit();
  const { visibility, schedule, advanced } = config;

  /** Back to the built-in look — but the merchant's own words, photos and links stay. */
  const resetDesign = async () => {
    if (!(await ask(resetDesignQuestion("The look goes", "Your text, photos and button links stay.")))) return;
    update((draft) => {
      draft.row = createDefaultSplitConfig().row;
      draft.panels = draft.panels.map((panel): SplitPanel => {
        if (panel.kind === "photo") {
          return { ...createDefaultPhotoPanel(panel.id), images: panel.images, altText: panel.altText };
        }
        const fresh = createDefaultWordsPanel(panel.id);
        const shown = panel.responsive.base;
        return {
          ...fresh,
          content: panel.content,
          copy: panel.copy,
          buttons: {
            ...fresh.buttons,
            primary: { ...fresh.buttons.primary, label: panel.buttons.primary.label, link: panel.buttons.primary.link },
            secondary: { ...fresh.buttons.secondary, label: panel.buttons.secondary.label, link: panel.buttons.secondary.link }
          },
          responsive: {
            base: {
              ...fresh.responsive.base,
              showEyebrow: shown.showEyebrow,
              showHighlight: shown.showHighlight,
              showDescription: shown.showDescription,
              showPrimaryButton: shown.showPrimaryButton,
              showSecondaryButton: shown.showSecondaryButton
            },
            tablet: {},
            mobile: {}
          }
        };
      });
    });
  };

  return (
    <Group title="Advanced Settings" icon={Settings2} summary="Visibility, schedule, accessibility">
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
            <Field label="From" htmlFor="split-start">
              <input id="split-start" type="date" value={schedule.startDate ?? ""} onChange={(event) => set("schedule.startDate", event.target.value || null)} className={inputClass} />
            </Field>
            <Field label="Until" htmlFor="split-end">
              <input id="split-end" type="date" value={schedule.endDate ?? ""} min={schedule.startDate ?? undefined} onChange={(event) => set("schedule.endDate", event.target.value || null)} className={inputClass} />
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
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">{say("Restores colours, sizes, layout and spacing. Your text, photos and button links stay. You can undo this.")}</p>
      </div>
    </Group>
  );
}
