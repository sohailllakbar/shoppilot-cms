"use client";

import { applyOverlayPreset, heroFontFamilies, heroFontLabels, blendHex, contrastRatio, overlayBackdropSample, type HeroEyebrowStyle, type HeroFontFamily, type HeroHighlightStyle, type HeroTextShadow, say } from "@shoppilot/shared";
import { Type } from "lucide-react";
import { ColorInput, CopyField, DeviceField, Disclosure, Field, Group, Notice, Segmented, SelectInput, Slider, Switch, TextArea, TextInput, useEditor } from "./ui";

/** A neutral mid-grey stands in for "whatever the photo is" when judging contrast. */
const unknownPhoto = "#808080";

export function useTextContrast() {
  const { config } = useEditor();
  const sample = overlayBackdropSample(config.overlay);
  const backdrop = sample ? blendHex(sample.color, sample.opacity, unknownPhoto) : unknownPhoto;
  return {
    heading: contrastRatio(config.typography.headingColor, backdrop),
    description: contrastRatio(config.typography.descriptionColor, backdrop),
    panel: config.panel.enabled
  };
}

const fontOptions: Array<{ value: HeroFontFamily; label: string }> = heroFontFamilies.map((value) => ({ value, label: heroFontLabels[value] }));

const highlightStyleOptions: Array<{ value: HeroHighlightStyle; label: string }> = [
  { value: "color", get label() { return say("Colour"); } },
  { value: "underline", label: "Underline" },
  { value: "marker", label: "Marker" },
  { value: "italic", label: "Italic" }
];

const eyebrowStyleOptions: Array<{ value: HeroEyebrowStyle; label: string }> = [
  { value: "plain", label: "Plain" },
  { value: "pill", label: "Pill" },
  { value: "outline", label: "Outline" }
];

const shadowOptions: Array<{ value: HeroTextShadow; label: string }> = [
  { value: "none", label: "None" },
  { value: "soft", label: "Soft" },
  { value: "strong", label: "Strong" }
];

const weightOptions = [
  { value: "300", label: "Light" },
  { value: "400", label: "Regular" },
  { value: "500", label: "Medium" },
  { value: "600", label: "Semibold" },
  { value: "700", label: "Bold" },
  { value: "800", label: "Extra bold" },
  { value: "900", label: "Black" }
];

function ShowOnDevice({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  const { device } = useEditor();
  return (
    <div className="flex items-center justify-between rounded-md bg-zinc-900/60 px-2.5 py-1.5">
      <span className="text-[11px] text-zinc-400">Show on {device}</span>
      <Switch checked={checked} onChange={onChange} label={`${label} on ${device}`} />
    </div>
  );
}

export function ContentPanel() {
  const editor = useEditor();
  const { config, set, device } = editor;
  const contrast = useTextContrast();
  const weak = !contrast.panel && ((contrast.heading !== null && contrast.heading < 3) || (contrast.description !== null && contrast.description < 4.5));
  const headingLength = config.content.heading.trim().length;
  const hasPhoto = Boolean(config.background.images.desktop || config.background.images.tablet || config.background.images.mobile);
  const fixReadability = () =>
    editor.update((draft) => {
      const lightText = (contrastRatio(draft.typography.headingColor, "#000000") ?? 0) > (contrastRatio(draft.typography.headingColor, "#ffffff") ?? 0);
      draft.overlay = lightText ? applyOverlayPreset("balanced") : { ...applyOverlayPreset("light"), preset: "custom", color: "#ffffff", opacity: 55 };
      if (draft.typography.textShadow === "none" && lightText) draft.typography.textShadow = "soft";
    });
  const hasHighlight = Boolean(config.content.highlight || config.copy.tablet.highlight || config.copy.mobile.highlight);
  const deviceName = device === "tablet" ? "tablet" : "mobile";

  return (
    <Group title="Content" icon={Type} summary={config.content.heading || "Add your heading"} defaultOpen>
      {device !== "desktop" ? (
        <Notice tone="warn">
          You are writing the words for <strong>{deviceName}</strong> only. Leave a box empty to use the {device === "mobile" ? "tablet or desktop" : "desktop"} words. Press Enter for a new line.
        </Notice>
      ) : null}

      <Field label="Small label above the heading" path="content.eyebrow">
        <TextInput value={config.content.eyebrow} onChange={(value) => set("content.eyebrow", value)} maxLength={60} placeholder="New collection" />
      </Field>
      <DeviceField label="Show the small label" valueKey="showEyebrow">
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Small label" />}
      </DeviceField>

      <CopyField label="Main heading" copyKey="heading" htmlFor="toi-heading" help={device === "desktop" ? "Press Enter to start a new line." : undefined}>
        {(value, setValue, inherited) => (
          <TextArea id="toi-heading" value={value} onChange={setValue} rows={2} maxLength={140} placeholder={inherited || "Your headline"} />
        )}
      </CopyField>

      <CopyField label="Highlighted words (optional)" copyKey="highlight" help={say("Shown in an accent colour right after the heading.")}>
        {(value, setValue, inherited) => <TextInput value={value} onChange={setValue} maxLength={60} placeholder={inherited || "Spring 2026"} />}
      </CopyField>
      {hasHighlight ? (
        <>
          <Field label="Highlight appears" path="content.highlightPlacement">
            <Segmented
              label="Highlight placement"
              value={config.content.highlightPlacement}
              onChange={(value) => set("content.highlightPlacement", value)}
              options={[
                { value: "newline", label: "On its own line" },
                { value: "inline", label: "After the heading" }
              ]}
            />
          </Field>
          <DeviceField label="Show the highlighted words" valueKey="showHighlight">
            {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Highlighted words" />}
          </DeviceField>
        </>
      ) : null}

      <CopyField label="Supporting text" copyKey="description" htmlFor="toi-description" help={device === "desktop" ? "Press Enter twice for a new paragraph." : undefined}>
        {(value, setValue, inherited) => (
          <TextArea id="toi-description" value={value} onChange={setValue} rows={3} maxLength={400} placeholder={inherited || "A sentence or two about this collection"} />
        )}
      </CopyField>
      <DeviceField label="Show the supporting text" valueKey="showDescription">
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Supporting text" />}
      </DeviceField>

      {weak ? (
        <div className="space-y-1.5">
          <Notice tone="warn">The text may be hard to read over a photo. One click adds a gentle tint behind it and a soft shadow.</Notice>
          <button
            type="button"
            onClick={fixReadability}
            className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Fix readability for me
          </button>
        </div>
      ) : null}
      {headingLength > 70 ? (
        <Notice tone="info">Your heading is {headingLength} characters. Short headlines (under about 60) read faster, especially on a phone.</Notice>
      ) : null}
      {hasPhoto && !config.background.altText.trim() ? (
        <Notice tone="info">Add a short description of the photo in the Background section. It helps screen readers and search engines.</Notice>
      ) : null}

      <Disclosure label="Spacing & width">
        <DeviceField label="Text block width" valueKey="contentMaxWidth" help="The widest the text is allowed to get.">
          {(value, setValue) => <Slider label="Text block width" value={value} min={240} max={1400} step={10} unit="px" onChange={setValue} />}
        </DeviceField>
        <DeviceField label="Space between text and buttons" valueKey="contentGap">
          {(value, setValue) => <Slider label="Space between text and buttons" value={value} min={0} max={80} unit="px" onChange={setValue} />}
        </DeviceField>
      </Disclosure>

      <Disclosure label="Customize typography">
        <Field label="Font" path="typography.fontFamily" help="“Website font” uses your store's own typeface.">
          <SelectInput value={config.typography.fontFamily} options={fontOptions} onChange={(value) => set("typography.fontFamily", value)} />
        </Field>

        <Field label="Heading in capitals" path="typography.headingUppercase">
          <Switch label="Heading in capitals" checked={config.typography.headingUppercase} onChange={(value) => set("typography.headingUppercase", value)} />
        </Field>
        <Field label="Heading in italics" path="typography.headingItalic">
          <Switch label="Heading in italics" checked={config.typography.headingItalic} onChange={(value) => set("typography.headingItalic", value)} />
        </Field>
        <Field label="Highlight style" path="typography.highlightStyle" help={say("How the highlighted phrase stands out. Underline and marker keep the heading colour.")}>
          <Segmented label="Highlight style" value={config.typography.highlightStyle} options={highlightStyleOptions} onChange={(value) => set("typography.highlightStyle", value)} />
        </Field>
        <Field label="Small label style" path="typography.eyebrowStyle">
          <Segmented label="Small label style" value={config.typography.eyebrowStyle} options={eyebrowStyleOptions} onChange={(value) => set("typography.eyebrowStyle", value)} />
        </Field>

        <DeviceField label="Heading size" valueKey="headingSize">
          {(value, setValue) => <Slider label="Heading size" value={value} min={20} max={140} unit="px" onChange={setValue} />}
        </DeviceField>
        <Field label="Heading weight" path="typography.headingWeight">
          <SelectInput value={String(config.typography.headingWeight)} options={weightOptions} onChange={(value) => set("typography.headingWeight", Number(value))} />
        </Field>
        <Field label="Heading line spacing" path="typography.headingLineHeight">
          <Slider label="Heading line spacing" value={config.typography.headingLineHeight} min={0.9} max={1.6} step={0.05} onChange={(value) => set("typography.headingLineHeight", value)} />
        </Field>
        <Field label="Heading letter spacing" path="typography.headingLetterSpacing" help="Negative values pull letters together; most headlines look best slightly tight.">
          <Slider
            label="Heading letter spacing"
            value={config.typography.headingLetterSpacing / 10}
            min={-6}
            max={20}
            step={0.5}
            unit="%"
            onChange={(value) => set("typography.headingLetterSpacing", Math.round(value * 10))}
          />
        </Field>
        <Field label={say("Heading colour")} path="typography.headingColor">
          <ColorInput label={say("Heading colour")} value={config.typography.headingColor} onChange={(value) => set("typography.headingColor", value)} />
        </Field>
        <Field label={say("Highlight colour")} path="typography.highlightColor">
          <ColorInput label={say("Highlight colour")} value={config.typography.highlightColor} onChange={(value) => set("typography.highlightColor", value)} />
        </Field>

        <DeviceField label="Supporting text size" valueKey="descriptionSize">
          {(value, setValue) => <Slider label="Supporting text size" value={value} min={12} max={40} unit="px" onChange={setValue} />}
        </DeviceField>
        <Field label={say("Supporting text colour")} path="typography.descriptionColor">
          <ColorInput label={say("Supporting text colour")} value={config.typography.descriptionColor} onChange={(value) => set("typography.descriptionColor", value)} />
        </Field>

        <Field label="Small label size" path="typography.eyebrowSize">
          <Slider label="Small label size" value={config.typography.eyebrowSize} min={10} max={24} unit="px" onChange={(value) => set("typography.eyebrowSize", value)} />
        </Field>
        <Field label={say("Small label colour")} path="typography.eyebrowColor">
          <ColorInput label={say("Small label colour")} value={config.typography.eyebrowColor} onChange={(value) => set("typography.eyebrowColor", value)} />
        </Field>
        <Field label="Small label in capitals" path="typography.eyebrowUppercase">
          <Switch label="Small label in capitals" checked={config.typography.eyebrowUppercase} onChange={(value) => set("typography.eyebrowUppercase", value)} />
        </Field>

        <Field label="Text shadow" path="typography.textShadow" help="A subtle shadow helps text stay readable on busy photos.">
          <Segmented label="Text shadow" value={config.typography.textShadow} options={shadowOptions} onChange={(value) => set("typography.textShadow", value)} />
        </Field>
      </Disclosure>
    </Group>
  );
}
