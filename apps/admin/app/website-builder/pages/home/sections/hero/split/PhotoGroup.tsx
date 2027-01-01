"use client";

import { heroPhotoFilterLabels, heroPhotoFilters, photoPanels, pickImageForDevice, type HeroImage, type SplitPhotoPanel, say } from "@shoppilot/shared";
import { Image as ImageIcon } from "lucide-react";
import { ColorInput, Disclosure, Group, Segmented, SelectInput, Slider, Switch, TextInput } from "../../../../../hero-kit/controls";
import { FocalControls } from "../../../../../hero-kit/FocalPicker";
import { ImagePicker } from "../../../../../hero-kit/ImagePicker";
import { Field, PhotoField, useSplit } from "./fields";

/** One photo panel: the photos (with optional tablet/mobile versions), what to keep in view, and how it fills its space. */
export function PhotoGroup({ panel, number, onBusyChange }: { panel: SplitPhotoPanel; number: number; onBusyChange: (busy: boolean) => void }) {
  const { config, device, updatePanelById } = useSplit();
  const path = `panels.${config.panels.indexOf(panel)}`;
  const title = photoPanels(config).length > 1 ? `Photo ${number}` : "Photo";
  const deviceName = device === "desktop" ? "" : ` (${device})`;
  const shown = pickImageForDevice(panel.images, device);

  const setImage = (slot: "desktop" | "tablet" | "mobile") => (image: HeroImage | null) =>
    updatePanelById(panel.id, (candidate) => {
      if (candidate.kind === "photo") candidate.images[slot] = image;
    });

  return (
    <Group title={title} icon={ImageIcon} summary={panel.images.desktop ? "Photo added" : "No photo yet"} defaultOpen>
      <ImagePicker
        label="Photo"
        value={panel.images.desktop}
        onChange={setImage("desktop")}
        onBusyChange={onBusyChange}
        recommendedWidth={1200}
        helper="Drop a photo here, or upload one. A tall or square photo around 1200px works best next to text."
      />

      <Disclosure label="Different photos for tablet & mobile" defaultOpen={Boolean(panel.images.tablet || panel.images.mobile)}>
        <p className="text-[11px] leading-4 text-zinc-500">Tablets and phones use the main photo unless you add a better-cropped one here.</p>
        <ImagePicker label="Tablet photo" value={panel.images.tablet} onChange={setImage("tablet")} onBusyChange={onBusyChange} optional fallbackName="main photo" recommendedWidth={900} />
        <ImagePicker
          label="Mobile photo"
          value={panel.images.mobile}
          onChange={setImage("mobile")}
          onBusyChange={onBusyChange}
          optional
          fallbackName="main photo"
          recommendedWidth={800}
          helper="A wide or square photo suits a phone, where the photo sits above the text."
        />
      </Disclosure>

      <Field label="Photo description" path={`${path}.altText`} help={panel.altText ? "Read aloud by screen readers." : "Describe the photo for people using screen readers. Leave empty only if it is purely decorative."}>
        <TextInput value={panel.altText} onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.altText = value), `${panel.id}.altText`)} maxLength={200} placeholder="A model wearing a linen summer dress" />
      </Field>

      <PhotoField panel={panel} label={`Focus area${deviceName}`} valueKey="focal" help="The part of the photo that should always stay in view when it is cropped.">
        {(value, setValue) => <FocalControls image={shown} value={value} onChange={setValue} />}
      </PhotoField>

      <PhotoField panel={panel} label="Zoom" valueKey="zoom" help="Zoom in around the focus area.">
        {(value, setValue) => <Slider label="Photo zoom" value={value} min={100} max={200} unit="%" onChange={setValue} />}
      </PhotoField>

      <Field label="How the photo fills its space" path={`${path}.fit`}>
        <Segmented
          label="Photo fit"
          value={panel.fit}
          onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.fit = value))}
          options={[
            { value: "cover", label: "Fill", title: "Fill the space, cropping the edges if needed" },
            { value: "contain", label: "Fit inside", title: "Show the whole photo, with empty space if the shapes differ" }
          ]}
        />
      </Field>

      <Field label="Photo look" path={`${path}.look.filter`} help={say("A colour treatment for the photo. Subtle looks keep your garment colours true.")}>
        <SelectInput
          value={panel.look.filter}
          options={heroPhotoFilters.map((value) => ({ value, label: heroPhotoFilterLabels[value] }))}
          onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.look.filter = value), `${panel.id}.look.filter`)}
        />
      </Field>
      <Field label="Slow zoom on the photo" path={`${path}.look.kenBurns`} help="A gentle, continuous zoom that gives the picture life. Off for visitors who prefer reduced motion.">
        <Switch label="Slow zoom on the photo" checked={panel.look.kenBurns} onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.look.kenBurns = value), `${panel.id}.look.kenBurns`)} />
      </Field>

      <Field label={say("Colour behind the photo")} path={`${path}.fallbackColor`} help="Shown while the photo loads, and around it when “Fit inside” is chosen.">
        <ColorInput label={say("Colour behind the photo")} value={panel.fallbackColor} onChange={(value) => updatePanelById(panel.id, (candidate) => candidate.kind === "photo" && (candidate.fallbackColor = value), `${panel.id}.fallbackColor`)} />
      </Field>
    </Group>
  );
}
