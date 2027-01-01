"use client";

import type { HeroButton, HeroButtonHover, HeroButtonIcon, HeroButtonSize, HeroButtonVariant } from "@shoppilot/shared";
import { say } from "@shoppilot/shared";
import { MousePointerClick } from "lucide-react";
import { LinkPicker } from "./LinkPicker";
import { ColorInput, CopyField, DeviceField, Disclosure, Field, Group, Segmented, SelectInput, Slider, Switch, SwitchRow, TextInput, useEditor } from "./ui";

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

function ButtonEditor({ which }: { which: "primary" | "secondary" }) {
  const editor = useEditor();
  const { config, update } = editor;
  const button = config.buttons[which];
  const showKey = which === "primary" ? "showPrimaryButton" : "showSecondaryButton";
  const title = which === "primary" ? "Main button" : "Second button";
  const path = `buttons.${which}`;

  const patch = (change: Partial<HeroButton>, key: string) =>
    update((draft) => {
      draft.buttons[which] = { ...draft.buttons[which], ...change };
    }, `${path}.${key}`);

  return (
    <div className="space-y-3.5">
      <DeviceField label={`Show the ${title.toLowerCase()}`} valueKey={showKey}>
        {(value, setValue) => (
          <div className="flex items-center justify-between rounded-md bg-zinc-900/60 px-2.5 py-1.5">
            <span className="text-[11px] text-zinc-400">Show on {editor.device}</span>
            <Switch checked={value} onChange={setValue} label={`${title} on ${editor.device}`} />
          </div>
        )}
      </DeviceField>

      <CopyField label="Button text" copyKey={which === "primary" ? "primaryLabel" : "secondaryLabel"} help="Short and action-led works best: “Shop now”, “See the edit”.">
        {(value, setValue, inherited) => (
          <TextInput
            value={value}
            onChange={setValue}
            maxLength={40}
            placeholder={inherited || "Shop now"}
            invalid={editor.device === "desktop" && !button.label.trim() && config.responsive.base[showKey]}
          />
        )}
      </CopyField>

      <Field label="Where it goes">
        <LinkPicker link={button.link} required={config.responsive.base[showKey]} onChange={(link) => patch({ link }, "link")} />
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

export function ButtonsPanel() {
  const { config, set } = useEditor();
  const { buttons } = config;
  const count = Number(config.responsive.base.showPrimaryButton) + Number(config.responsive.base.showSecondaryButton);

  return (
    <Group title="Buttons" icon={MousePointerClick} summary={count ? `${count} button${count === 1 ? "" : "s"} · ${buttons.primary.label}` : "No buttons"} defaultOpen>
      <Disclosure label="Main button" defaultOpen>
        <ButtonEditor which="primary" />
      </Disclosure>
      <Disclosure label="Second button" defaultOpen={config.responsive.base.showSecondaryButton}>
        <ButtonEditor which="secondary" />
      </Disclosure>

      <Field label="Space between buttons" path="buttons.gap">
        <Slider label="Space between buttons" value={buttons.gap} min={0} max={40} unit="px" onChange={(value) => set("buttons.gap", value)} />
      </Field>
      <Field label="Button alignment" path="buttons.align" help="“Match text” lines the buttons up with the text.">
        <Segmented
          label="Button alignment"
          value={buttons.align}
          onChange={(value) => set("buttons.align", value)}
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
