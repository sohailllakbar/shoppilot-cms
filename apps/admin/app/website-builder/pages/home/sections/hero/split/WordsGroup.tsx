"use client";

import { contrastRatio, heroEyebrowStyles, heroFontFamilies, heroFontLabels, heroHighlightStyles, wordsPanels, type HeroEyebrowStyle, type HeroFontFamily, type HeroHighlightStyle, type SplitVerticalPosition, type SplitWordsPanel, say } from "@shoppilot/shared";
import { AlignCenter, AlignLeft, AlignRight, Type } from "lucide-react";
import { ColorInput, Disclosure, Group, Notice, Segmented, SelectInput, Slider, Switch, TextArea, TextInput } from "../../../../../hero-kit/controls";
import { PromoGroup } from "./PromoGroup";
import { Field, ShowOnDevice, WordsCopyField, WordsField, useSplit } from "./fields";

const fontOptions: Array<{ value: HeroFontFamily; label: string }> = heroFontFamilies.map((value) => ({ value, label: heroFontLabels[value] }));

const highlightLabels: Record<HeroHighlightStyle, string> = { get color() { return say("Colour"); }, underline: "Underline", marker: "Marker", italic: "Italic" };
const eyebrowLabels: Record<HeroEyebrowStyle, string> = { plain: "Plain text", pill: "Filled pill", outline: "Outlined pill" };

const weightOptions = [
  { value: "300", label: "Light" },
  { value: "400", label: "Regular" },
  { value: "500", label: "Medium" },
  { value: "600", label: "Semibold" },
  { value: "700", label: "Bold" },
  { value: "800", label: "Extra bold" },
  { value: "900", label: "Black" }
];

const positionOptions: Array<{ value: SplitVerticalPosition; label: string; title: string }> = [
  { value: "top", label: "Top", title: "Text starts at the top of its panel" },
  { value: "middle", label: "Middle", get title() { return say("Text is centred vertically"); } },
  { value: "bottom", label: "Bottom", title: "Text sits at the bottom of its panel" }
];

/** One words panel: what it says, where the text sits, and how it is set. */
export function WordsGroup({ panel, number }: { panel: SplitWordsPanel; number: number }) {
  const { config, device, updatePanelById } = useSplit();
  const path = `panels.${config.panels.indexOf(panel)}`;
  const title = wordsPanels(config).length > 1 ? `Text ${number}` : "Text";
  const { content, typography } = panel;
  const idPrefix = `split-${panel.id}`;
  const hasHighlight = Boolean(content.highlight || panel.copy.tablet.highlight || panel.copy.mobile.highlight);
  const deviceName = device === "tablet" ? "tablet" : "mobile";

  const headingContrast = contrastRatio(typography.headingColor, panel.background.color);
  const descriptionContrast = contrastRatio(typography.descriptionColor, panel.background.color);
  const weak = (headingContrast !== null && headingContrast < 3) || (descriptionContrast !== null && descriptionContrast < 4.5);

  const setWords = (change: (candidate: SplitWordsPanel) => void, key: string) =>
    updatePanelById(
      panel.id,
      (candidate) => {
        if (candidate.kind === "words") change(candidate);
      },
      `${panel.id}.${key}`
    );

  return (
    <Group title={title} icon={Type} summary={content.heading || "Add your heading"} defaultOpen>
      {device !== "desktop" ? (
        <Notice tone="warn">
          You are writing the words for <strong>{deviceName}</strong> only. Leave a box empty to use the {device === "mobile" ? "tablet or desktop" : "desktop"} words. Press Enter for a new line.
        </Notice>
      ) : null}

      <Field label="Small label above the heading" path={`${path}.content.eyebrow`}>
        <TextInput value={content.eyebrow} onChange={(value) => setWords((candidate) => (candidate.content.eyebrow = value), "eyebrow")} maxLength={60} placeholder="New collection" />
      </Field>
      <WordsField panel={panel} label="Show the small label" valueKey="showEyebrow">
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Small label" />}
      </WordsField>

      <WordsCopyField panel={panel} label="Main heading" copyKey="heading" htmlFor={`${idPrefix}-heading`} help={device === "desktop" ? "Press Enter to start a new line." : undefined}>
        {(value, setValue, inherited) => <TextArea id={`${idPrefix}-heading`} value={value} onChange={setValue} rows={2} maxLength={140} placeholder={inherited || "Your headline"} />}
      </WordsCopyField>

      <WordsCopyField panel={panel} label="Highlighted words (optional)" copyKey="highlight" help={say("Shown in an accent colour right after the heading.")}>
        {(value, setValue, inherited) => <TextInput value={value} onChange={setValue} maxLength={60} placeholder={inherited || "Spring 2026"} />}
      </WordsCopyField>
      {hasHighlight ? (
        <>
          <Field label="Highlight appears" path={`${path}.content.highlightPlacement`}>
            <Segmented
              label="Highlight placement"
              value={content.highlightPlacement}
              onChange={(value) => setWords((candidate) => (candidate.content.highlightPlacement = value), "highlightPlacement")}
              options={[
                { value: "newline", label: "On its own line" },
                { value: "inline", label: "After the heading" }
              ]}
            />
          </Field>
          <WordsField panel={panel} label="Show the highlighted words" valueKey="showHighlight">
            {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Highlighted words" />}
          </WordsField>
        </>
      ) : null}

      <WordsCopyField panel={panel} label="Supporting text" copyKey="description" htmlFor={`${idPrefix}-description`} help={device === "desktop" ? "Press Enter twice for a new paragraph." : undefined}>
        {(value, setValue, inherited) => <TextArea id={`${idPrefix}-description`} value={value} onChange={setValue} rows={3} maxLength={400} placeholder={inherited || "A sentence or two about this collection"} />}
      </WordsCopyField>
      <WordsField panel={panel} label="Show the supporting text" valueKey="showDescription">
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Supporting text" />}
      </WordsField>

      {weak ? <Notice tone="warn">{say("The text may be hard to read on this panel colour. Try a different text colour here, or change the panel colour in Look.")}</Notice> : null}

      <Disclosure label="Where the text sits" defaultOpen>
        <WordsField panel={panel} label="Vertical position" valueKey="position" help="Where the text block sits inside its panel.">
          {(value, setValue) => <Segmented label="Vertical position" value={value} onChange={setValue} options={positionOptions} />}
        </WordsField>
        <WordsField panel={panel} label="Text alignment" valueKey="align">
          {(value, setValue) => (
            <Segmented
              label="Text alignment"
              value={value}
              onChange={setValue}
              options={[
                { value: "left", label: "Left", icon: AlignLeft },
                { value: "center", label: say("Centre"), icon: AlignCenter },
                { value: "right", label: "Right", icon: AlignRight }
              ]}
            />
          )}
        </WordsField>
      </Disclosure>

      <Disclosure label="Spacing & width">
        <WordsField panel={panel} label="Side padding" valueKey="paddingX" help="Space between the text and the panel's left and right edges.">
          {(value, setValue) => <Slider label="Side padding" value={value} min={0} max={240} unit="px" onChange={setValue} />}
        </WordsField>
        <WordsField panel={panel} label="Top & bottom padding" valueKey="paddingY">
          {(value, setValue) => <Slider label="Top and bottom padding" value={value} min={0} max={320} unit="px" onChange={setValue} />}
        </WordsField>
        <WordsField panel={panel} label="Text block width" valueKey="contentMaxWidth" help="The widest the text is allowed to get.">
          {(value, setValue) => <Slider label="Text block width" value={value} min={240} max={1400} step={10} unit="px" onChange={setValue} />}
        </WordsField>
        <WordsField panel={panel} label="Space between text and buttons" valueKey="contentGap">
          {(value, setValue) => <Slider label="Space between text and buttons" value={value} min={0} max={80} unit="px" onChange={setValue} />}
        </WordsField>
      </Disclosure>

      <Disclosure label="Customize typography">
        <Field label="Font" path={`${path}.typography.fontFamily`} help="“Website font” uses your store's own typeface.">
          <SelectInput value={typography.fontFamily} options={fontOptions} onChange={(value) => setWords((candidate) => (candidate.typography.fontFamily = value), "fontFamily")} />
        </Field>

        <WordsField panel={panel} label="Heading size" valueKey="headingSize">
          {(value, setValue) => <Slider label="Heading size" value={value} min={20} max={140} unit="px" onChange={setValue} />}
        </WordsField>
        <Field label="Heading weight" path={`${path}.typography.headingWeight`}>
          <SelectInput value={String(typography.headingWeight)} options={weightOptions} onChange={(value) => setWords((candidate) => (candidate.typography.headingWeight = Number(value)), "headingWeight")} />
        </Field>
        <Field label="Heading line spacing" path={`${path}.typography.headingLineHeight`}>
          <Slider label="Heading line spacing" value={typography.headingLineHeight} min={0.9} max={1.6} step={0.05} onChange={(value) => setWords((candidate) => (candidate.typography.headingLineHeight = value), "headingLineHeight")} />
        </Field>
        <Field label="Heading letter spacing" path={`${path}.typography.headingLetterSpacing`} help="Negative values pull letters together; most headlines look best slightly tight.">
          <Slider
            label="Heading letter spacing"
            value={typography.headingLetterSpacing / 10}
            min={-6}
            max={20}
            step={0.5}
            unit="%"
            onChange={(value) => setWords((candidate) => (candidate.typography.headingLetterSpacing = Math.round(value * 10)), "headingLetterSpacing")}
          />
        </Field>
        <Field label="Heading in capitals" path={`${path}.typography.headingUppercase`}>
          <Switch label="Heading in capitals" checked={typography.headingUppercase} onChange={(value) => setWords((candidate) => (candidate.typography.headingUppercase = value), "headingUppercase")} />
        </Field>
        <Field label="Heading in italics" path={`${path}.typography.headingItalic`}>
          <Switch label="Heading in italics" checked={typography.headingItalic} onChange={(value) => setWords((candidate) => (candidate.typography.headingItalic = value), "headingItalic")} />
        </Field>
        <Field label="Highlight style" path={`${path}.typography.highlightStyle`}>
          <SelectInput value={typography.highlightStyle} options={heroHighlightStyles.map((value) => ({ value, label: highlightLabels[value] }))} onChange={(value) => setWords((candidate) => (candidate.typography.highlightStyle = value), "highlightStyle")} />
        </Field>
        <Field label={say("Heading colour")} path={`${path}.typography.headingColor`}>
          <ColorInput label={say("Heading colour")} value={typography.headingColor} onChange={(value) => setWords((candidate) => (candidate.typography.headingColor = value), "headingColor")} />
        </Field>
        <Field label={say("Highlight colour")} path={`${path}.typography.highlightColor`}>
          <ColorInput label={say("Highlight colour")} value={typography.highlightColor} onChange={(value) => setWords((candidate) => (candidate.typography.highlightColor = value), "highlightColor")} />
        </Field>

        <WordsField panel={panel} label="Supporting text size" valueKey="descriptionSize">
          {(value, setValue) => <Slider label="Supporting text size" value={value} min={12} max={40} unit="px" onChange={setValue} />}
        </WordsField>
        <Field label={say("Supporting text colour")} path={`${path}.typography.descriptionColor`}>
          <ColorInput label={say("Supporting text colour")} value={typography.descriptionColor} onChange={(value) => setWords((candidate) => (candidate.typography.descriptionColor = value), "descriptionColor")} />
        </Field>

        <Field label="Small label size" path={`${path}.typography.eyebrowSize`}>
          <Slider label="Small label size" value={typography.eyebrowSize} min={10} max={24} unit="px" onChange={(value) => setWords((candidate) => (candidate.typography.eyebrowSize = value), "eyebrowSize")} />
        </Field>
        <Field label={say("Small label colour")} path={`${path}.typography.eyebrowColor`}>
          <ColorInput label={say("Small label colour")} value={typography.eyebrowColor} onChange={(value) => setWords((candidate) => (candidate.typography.eyebrowColor = value), "eyebrowColor")} />
        </Field>
        <Field label="Small label style" path={`${path}.typography.eyebrowStyle`}>
          <SelectInput value={typography.eyebrowStyle} options={heroEyebrowStyles.map((value) => ({ value, label: eyebrowLabels[value] }))} onChange={(value) => setWords((candidate) => (candidate.typography.eyebrowStyle = value), "eyebrowStyle")} />
        </Field>
        <Field label="Small label in capitals" path={`${path}.typography.eyebrowUppercase`}>
          <Switch label="Small label in capitals" checked={typography.eyebrowUppercase} onChange={(value) => setWords((candidate) => (candidate.typography.eyebrowUppercase = value), "eyebrowUppercase")} />
        </Field>
      </Disclosure>

      <PromoGroup panel={panel} path={path} />
    </Group>
  );
}
