"use client";

import { say } from "@shoppilot/shared";
import type { HeroHeightPreset } from "@shoppilot/shared";
import { AlignCenter, AlignLeft, AlignRight, LayoutTemplate } from "lucide-react";
import { DeviceField, Disclosure, Field, Group, PositionGrid, Segmented, Slider, useEditor } from "./ui";

const heightOptions: Array<{ value: HeroHeightPreset; label: string; title: string }> = [
  { value: "compact", label: "Compact", title: "A slim banner" },
  { value: "medium", label: "Medium", title: "A balanced height" },
  { value: "large", label: "Large", title: "A tall, immersive hero" },
  { value: "screen", label: "Full screen", title: "As tall as the window" },
  { value: "image", label: "Match photo", title: "Exactly the photo's shape — nothing is cropped" },
  { value: "custom", label: "Custom", title: "Choose an exact height" }
];

export function LayoutPanel() {
  const { config, set } = useEditor();
  const { frame } = config;

  return (
    <Group title="Layout & Position" icon={LayoutTemplate} summary="Size, text position and spacing" defaultOpen>
      <DeviceField label="Hero height" valueKey="height">
        {(value, setValue) => (
          <div className="space-y-2.5">
            <Segmented label="Hero height" columns={3} value={value.preset} options={heightOptions} onChange={(preset) => setValue({ ...value, preset })} />
            {value.preset === "custom" ? (
              <Slider label="Custom hero height" value={value.custom} min={200} max={1600} step={10} unit="px" onChange={(custom) => setValue({ ...value, custom })} />
            ) : null}
          </div>
        )}
      </DeviceField>

      <Field label="Hero width" path="frame.width">
        <Segmented
          label="Hero width"
          value={frame.width}
          onChange={(value) => set("frame.width", value)}
          options={[
            { value: "full", label: "Full width", title: "Edge to edge" },
            { value: "contained", label: "Contained", title: "Inside the page margins" },
            { value: "custom", label: "Custom", title: "Choose an exact width" }
          ]}
        />
        {frame.width === "custom" ? (
          <div className="pt-2">
            <Slider label="Custom hero width" value={frame.customWidth} min={320} max={2400} step={10} unit="px" onChange={(value) => set("frame.customWidth", value)} />
          </div>
        ) : null}
      </Field>

      <DeviceField label="Where the text sits" valueKey="contentPosition" help="Moves the text only — the photo stays put.">
        {(value, setValue) => <PositionGrid label="Text position" value={value} onChange={setValue} />}
      </DeviceField>

      <DeviceField label="Text alignment" valueKey="textAlign">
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
      </DeviceField>

      <Disclosure label="Spacing, corners & fine position">
        <DeviceField label="Side padding" valueKey="paddingX" help="Space between the text and the left/right edges.">
          {(value, setValue) => <Slider label="Side padding" value={value} min={0} max={240} unit="px" onChange={setValue} />}
        </DeviceField>
        <DeviceField label="Top & bottom padding" valueKey="paddingY">
          {(value, setValue) => <Slider label="Top and bottom padding" value={value} min={0} max={320} unit="px" onChange={setValue} />}
        </DeviceField>
        <Field label="Space above the hero" path="frame.marginTop">
          <Slider label="Space above the hero" value={frame.marginTop} min={0} max={200} unit="px" onChange={(value) => set("frame.marginTop", value)} />
        </Field>
        <Field label="Space below the hero" path="frame.marginBottom">
          <Slider label="Space below the hero" value={frame.marginBottom} min={0} max={200} unit="px" onChange={(value) => set("frame.marginBottom", value)} />
        </Field>
        <Field label="Rounded corners" path="frame.radius">
          <Slider label="Rounded corners" value={frame.radius} min={0} max={64} unit="px" onChange={(value) => set("frame.radius", value)} />
        </Field>
        <Field label="Nudge text sideways" path="frame.contentOffsetX" help="Fine adjustment from the chosen position.">
          <Slider label="Nudge text sideways" value={frame.contentOffsetX} min={-120} max={120} unit="px" onChange={(value) => set("frame.contentOffsetX", value)} />
        </Field>
        <Field label="Nudge text up or down" path="frame.contentOffsetY">
          <Slider label="Nudge text up or down" value={frame.contentOffsetY} min={-120} max={120} unit="px" onChange={(value) => set("frame.contentOffsetY", value)} />
        </Field>
      </Disclosure>
    </Group>
  );
}
