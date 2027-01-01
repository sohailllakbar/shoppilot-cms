"use client";

import { wordsPanels, type HeroButton, type HeroButtonHover, type HeroButtonIcon, type HeroButtonSize, type HeroButtonVariant, type SplitWordsPanel, say } from "@shoppilot/shared";
import { MousePointerClick } from "lucide-react";
import { ColorInput, Disclosure, Group, Segmented, SelectInput, Slider, SwitchRow, TextInput } from "../../../../../hero-kit/controls";
import { LinkPicker } from "../../../../../hero-kit/LinkPicker";
import { Field, ShowOnDevice, WordsCopyField, WordsField, useSplit } from "./fields";

const variantOptions: Array<{ value: HeroButtonVariant; label: string }> = [
  { value: "solid", label: "Filled" },
  { value: "outline", label: "Outline" },
  { value: "text", label: "Text link" }
];

const sizeOptions: Array<{ value: HeroButtonSize; label: string }> = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" }
];

const hoverOptions: Array<{ value: HeroButtonHover; label: string }> = [
  { value: "lift", label: "Lift" },
  { value: "darken", label: "Darken" },
  { value: "fill", label: "Fill" },
  { value: "none", label: "None" }
];

const iconOptions: Array<{ value: HeroButtonIcon; label: string }> = [
  { value: "none", label: "No icon" },
  { value: "arrow_right", label: "Arrow →" },
  { value: "arrow_up_right", label: "Arrow ↗" },
  { value: "bag", label: "Shopping bag" },
  { value: "cart", label: "Cart" },
  { value: "heart", label: "Heart" },
  { value: "play", label: "Play" },
  { value: "sparkle", label: "Sparkle" }
];

const radiusOptions = [
  { value: "0", label: "Square" },
  { value: "8", label: "Soft" },
  { value: "16", label: "Round" },
  { value: "999", label: "Pill" }
];

function ButtonEditor({ panel, which }: { panel: SplitWordsPanel; which: "primary" | "secondary" }) {
  const { device, updatePanelById } = useSplit();
  const button = panel.buttons[which];
  const showKey = which === "primary" ? "showPrimaryButton" : "showSecondaryButton";
  const title = which === "primary" ? "Main button" : "Second button";

  const patch = (change: Partial<HeroButton>, key: string) =>
    updatePanelById(
      panel.id,
      (candidate) => {
        if (candidate.kind === "words") candidate.buttons[which] = { ...candidate.buttons[which], ...change };
      },
      `${panel.id}.buttons.${which}.${key}`
    );

  return (
    <div className="space-y-3.5">
      <WordsField panel={panel} label={`Show the ${title.toLowerCase()}`} valueKey={showKey}>
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label={title} />}
      </WordsField>

      <WordsCopyField panel={panel} label="Button text" copyKey={which === "primary" ? "primaryLabel" : "secondaryLabel"} help="Short and action-led works best: “Shop now”, “See the edit”.">
        {(value, setValue, inherited) => (
          <TextInput value={value} onChange={setValue} maxLength={40} placeholder={inherited || "Shop now"} invalid={device === "desktop" && !button.label.trim() && panel.responsive.base[showKey]} />
        )}
      </WordsCopyField>

      <Field label="Where it goes">
        <LinkPicker link={button.link} required={panel.responsive.base[showKey]} onChange={(link) => patch({ link }, "link")} />
      </Field>

      <Field label="Look">
        <Segmented label={`${title} style`} value={button.variant} options={variantOptions} onChange={(variant) => patch({ variant }, "variant")} />
      </Field>
      <Field label="Size">
        <Segmented label={`${title} size`} value={button.size} options={sizeOptions} onChange={(size) => patch({ size }, "size")} />
      </Field>

      <Disclosure label={say("Colours, corners & icon")}>
        {button.variant === "solid" ? (
          <Field label={say("Button colour")}>
            <ColorInput label={say`${title} colour`} value={button.background} onChange={(background) => patch({ background }, "background")} />
          </Field>
        ) : null}
        <Field label={say("Text colour")}>
          <ColorInput label={say`${title} text colour`} value={button.color} onChange={(color) => patch({ color }, "color")} />
        </Field>
        {button.variant !== "text" ? (
          <>
            <Field label={say("Border colour")}>
              <ColorInput label={say`${title} border colour`} value={button.borderColor} allowTransparent onChange={(borderColor) => patch({ borderColor }, "borderColor")} />
            </Field>
            <Field label="Border thickness">
              <Slider label={`${title} border thickness`} value={button.borderWidth} min={0} max={8} unit="px" onChange={(borderWidth) => patch({ borderWidth }, "borderWidth")} />
            </Field>
            <Field label="Corners">
              <Segmented label={`${title} corners`} value={String(button.radius)} options={radiusOptions} onChange={(value) => patch({ radius: Number(value) }, "radius")} />
            </Field>
          </>
        ) : null}
        <Field label="Icon">
          <SelectInput value={button.icon} options={iconOptions} onChange={(icon) => patch({ icon }, "icon")} />
        </Field>
        {button.icon !== "none" ? (
          <Field label="Icon position">
            <Segmented
              label={`${title} icon position`}
              value={button.iconPosition}
              onChange={(iconPosition) => patch({ iconPosition }, "iconPosition")}
              options={[
                { value: "left", label: "Before text" },
                { value: "right", label: "After text" }
              ]}
            />
          </Field>
        ) : null}
        <Field label="When hovered or focused">
          <Segmented label={`${title} hover effect`} value={button.hover} options={hoverOptions} onChange={(hover) => patch({ hover }, "hover")} />
        </Field>
        <SwitchRow label="Open in a new tab" checked={button.newTab} onChange={(newTab) => patch({ newTab }, "newTab")} />
      </Disclosure>
    </div>
  );
}

/** The buttons of one words panel. */
export function ButtonsGroup({ panel, number }: { panel: SplitWordsPanel; number: number }) {
  const { config, updatePanelById } = useSplit();
  const path = `panels.${config.panels.indexOf(panel)}`;
  const { buttons } = panel;
  const count = Number(panel.responsive.base.showPrimaryButton) + Number(panel.responsive.base.showSecondaryButton);
  const title = wordsPanels(config).length > 1 ? `Buttons ${number}` : "Buttons";

  const setButtons = (change: (candidate: SplitWordsPanel) => void, key: string) =>
    updatePanelById(
      panel.id,
      (candidate) => {
        if (candidate.kind === "words") change(candidate);
      },
      `${panel.id}.buttons.${key}`
    );

  return (
    <Group title={title} icon={MousePointerClick} summary={count ? `${count} button${count === 1 ? "" : "s"} · ${buttons.primary.label}` : "No buttons"} defaultOpen>
      <Disclosure label="Main button" defaultOpen>
        <ButtonEditor panel={panel} which="primary" />
      </Disclosure>
      <Disclosure label="Second button" defaultOpen={panel.responsive.base.showSecondaryButton}>
        <ButtonEditor panel={panel} which="secondary" />
      </Disclosure>

      <WordsField panel={panel} label="Button arrangement" valueKey="buttonsLayout">
        {(value, setValue) => (
          <Segmented
            label="Button arrangement"
            value={value}
            onChange={setValue}
            options={[
              { value: "inline", label: "Side by side" },
              { value: "stacked", label: "One above the other" }
            ]}
          />
        )}
      </WordsField>
      <WordsField panel={panel} label="Full-width buttons" valueKey="buttonsFullWidth" help="Stretch each button across the text block — handy on a phone.">
        {(value, setValue) => <ShowOnDevice checked={value} onChange={setValue} label="Full-width buttons" />}
      </WordsField>

      <Field label="Space between buttons" path={`${path}.buttons.gap`}>
        <Slider label="Space between buttons" value={buttons.gap} min={0} max={40} unit="px" onChange={(value) => setButtons((candidate) => (candidate.buttons.gap = value), "gap")} />
      </Field>
      <Field label="Button alignment" path={`${path}.buttons.align`} help="“Match text” lines the buttons up with the text.">
        <Segmented
          label="Button alignment"
          value={buttons.align}
          onChange={(value) => setButtons((candidate) => (candidate.buttons.align = value), "align")}
          options={[
            { value: "auto", label: "Match text" },
            { value: "left", label: "Left" },
            { value: "center", label: say("Centre") },
            { value: "right", label: "Right" }
          ]}
        />
      </Field>
    </Group>
  );
}
