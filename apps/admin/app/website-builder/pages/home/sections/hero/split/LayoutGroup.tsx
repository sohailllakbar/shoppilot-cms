"use client";

import { photoPanels, photoSide, rowValues, splitColumns, wordsPanels, type HeroHeightPreset, type SplitConfig, type SplitRatio } from "@shoppilot/shared";
import { LayoutTemplate } from "lucide-react";
import { Group, Notice, Segmented, SelectInput, Slider } from "../../../../../hero-kit/controls";
import { Field, RowField, useSplit } from "./fields";

const heightOptions: Array<{ value: HeroHeightPreset; label: string; title: string }> = [
  { value: "compact", label: "Compact", title: "A slim hero" },
  { value: "medium", label: "Medium", title: "A balanced height" },
  { value: "large", label: "Large", title: "A tall, immersive hero" },
  { value: "screen", label: "Full screen", title: "As tall as the window" },
  { value: "image", label: "Match photo", title: "Exactly the photo's shape — nothing is cropped" },
  { value: "custom", label: "Custom", title: "Choose an exact height" }
];

/** "Photo 60% · Text 40%", in the order the panels sit. */
const ratioLabel = (ratio: SplitRatio, config: SplitConfig) => {
  const names = config.panels.map((panel) => (panel.kind === "photo" ? "Photo" : "Text"));
  const shares = splitColumns(ratio, config.panels.length);
  const total = shares.reduce((sum, share) => sum + share, 0);
  const parts = names.map((name, index) => `${name} ${Math.round(((shares[index] ?? 0) / total) * 100)}%`);
  return ratio === "50_50" ? `Equal halves (${parts.join(" · ")})` : parts.join(" · ");
};

/** The shape of the row: which side the photo is on, how the panels sit, how wide and how tall. */
export function LayoutGroup() {
  const editor = useSplit();
  const { config, device, set, swapSides } = editor;
  const values = rowValues(config, device);
  const side = photoSide(config);
  const canSwap = config.panels.length === 2 && photoPanels(config).length === 1 && wordsPanels(config).length === 1;
  const stacked = values.arrangement === "stacked";
  const twoPanels = config.panels.length === 2;
  const { frame } = config.row;

  return (
    <Group title="Layout" icon={LayoutTemplate} summary={`${stacked ? "Stacked" : "Side by side"} · ${side ? `photo ${side}` : "no photo"}`} defaultOpen>
      {canSwap && side ? (
        <Field label="Photo side" help="Which side the photo is on when the two sit side by side. On a phone, “Order when stacked” below decides instead.">
          <Segmented
            label="Photo side"
            value={side}
            onChange={(next) => next !== side && swapSides()}
            options={[
              { value: "left", label: "Photo on the left" },
              { value: "right", label: "Photo on the right" }
            ]}
          />
        </Field>
      ) : null}

      <RowField label="How the panels sit" valueKey="arrangement" help="“Stacked” puts the panels one above the other — the usual choice for a phone.">
        {(value, setValue) => (
          <Segmented
            label="Panel arrangement"
            value={value}
            onChange={setValue}
            options={[
              { value: "side_by_side", label: "Side by side" },
              { value: "stacked", label: "Stacked" }
            ]}
          />
        )}
      </RowField>

      {stacked ? (
        <RowField label="Order when stacked" valueKey="stackOrder" help="Which comes first when the panels are one above the other.">
          {(value, setValue) => (
            <Segmented
              label="Order when stacked"
              value={value}
              onChange={setValue}
              options={[
                { value: "photo_first", label: "Photo first" },
                { value: "words_first", label: "Text first" }
              ]}
            />
          )}
        </RowField>
      ) : twoPanels ? (
        <RowField label="Photo and text widths" valueKey="ratio" help="How the row's width is shared between the two panels.">
          {(value, setValue) => (
            <SelectInput
              value={value === "equal" ? "50_50" : value}
              onChange={setValue}
              options={(["50_50", "60_40", "40_60", "70_30", "30_70", "33_67", "67_33"] as const).map((ratio) => ({ value: ratio, label: ratioLabel(ratio, config) }))}
            />
          )}
        </RowField>
      ) : (
        <Notice tone="info">The panels share the row equally.</Notice>
      )}

      <RowField label={stacked ? "Photo height" : "Height"} valueKey="height" help={stacked ? "When stacked this is the height of each photo." : "The height of the whole row."}>
        {(value, setValue) => (
          <div className="space-y-2.5">
            <Segmented label="Height" columns={3} value={value.preset} options={heightOptions} onChange={(preset) => setValue({ ...value, preset })} />
            {value.preset === "custom" ? <Slider label="Custom height" value={value.custom} min={200} max={1600} step={10} unit="px" onChange={(custom) => setValue({ ...value, custom })} /> : null}
          </div>
        )}
      </RowField>

      <Field label="Width" path="row.frame.width">
        <Segmented
          label="Hero width"
          value={frame.width}
          onChange={(value) => set("row.frame.width", value)}
          options={[
            { value: "full", label: "Full width", title: "Edge to edge" },
            { value: "contained", label: "Contained", title: "Inside the page margins" },
            { value: "custom", label: "Custom", title: "Choose an exact width" }
          ]}
        />
        {frame.width === "custom" ? (
          <div className="pt-2">
            <Slider label="Custom hero width" value={frame.customWidth} min={320} max={2400} step={10} unit="px" onChange={(value) => set("row.frame.customWidth", value)} />
          </div>
        ) : null}
      </Field>
    </Group>
  );
}
