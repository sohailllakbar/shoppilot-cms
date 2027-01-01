"use client";

import { photoPanels, wordsPanels, say } from "@shoppilot/shared";
import { Palette } from "lucide-react";
import { ColorInput, Group, Slider } from "../../../../../hero-kit/controls";
import { Field, useSplit } from "./fields";

/** Colour, rounded corners and spacing — the parts of the look the three dead controls of the old Split promised. */
export function LookGroup() {
  const { config, updatePanelById, set } = useSplit();
  const photos = photoPanels(config);
  const texts = wordsPanels(config);
  const pathOf = (id: string) => `panels.${config.panels.findIndex((panel) => panel.id === id)}`;

  return (
    <Group title="Look" icon={Palette} summary={say("Panel colour, rounded corners, spacing")} defaultOpen>
      {texts.map((panel, index) => (
        <Field key={`${panel.id}-colour`} label={texts.length > 1 ? say`Text panel ${index + 1} colour` : say("Text panel colour")} path={`${pathOf(panel.id)}.background.color`} help={say("The colour behind the text.")}>
          <ColorInput
            label={say("Text panel colour")}
            value={panel.background.color}
            onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "words" && (candidate.background.color = value), `${panel.id}.background`)}
          />
        </Field>
      ))}

      {photos.map((panel, index) => (
        <Field key={`${panel.id}-radius`} label={photos.length > 1 ? `Photo ${index + 1} corners` : "Photo corners"} path={`${pathOf(panel.id)}.radius`}>
          <Slider
            label="Photo corners"
            value={panel.radius}
            min={0}
            max={64}
            unit="px"
            onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.radius = value), `${panel.id}.radius`)}
          />
        </Field>
      ))}

      {texts.map((panel, index) => (
        <Field key={`${panel.id}-radius`} label={texts.length > 1 ? `Text panel ${index + 1} corners` : "Text panel corners"} path={`${pathOf(panel.id)}.radius`}>
          <Slider
            label="Text panel corners"
            value={panel.radius}
            min={0}
            max={64}
            unit="px"
            onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "words" && (candidate.radius = value), `${panel.id}.radius`)}
          />
        </Field>
      ))}

      <Field label="Space between the panels" path="row.gap" help="A gap shows the page behind the hero. 0 makes the panels touch.">
        <Slider label="Space between the panels" value={config.row.gap} min={0} max={80} unit="px" onChange={(value) => set("row.gap", value)} />
      </Field>
      <Field label="Space above the hero" path="row.frame.marginTop">
        <Slider label="Space above the hero" value={config.row.frame.marginTop} min={0} max={200} unit="px" onChange={(value) => set("row.frame.marginTop", value)} />
      </Field>
      <Field label="Space below the hero" path="row.frame.marginBottom">
        <Slider label="Space below the hero" value={config.row.frame.marginBottom} min={0} max={200} unit="px" onChange={(value) => set("row.frame.marginBottom", value)} />
      </Field>
    </Group>
  );
}
