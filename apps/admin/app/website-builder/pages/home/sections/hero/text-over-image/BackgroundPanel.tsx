"use client";

import {
  coverCropPercent,
  heroPhotoFilterLabels,
  heroPhotoFilters,
  heroPreviewViewport,
  heroPresetHeights,
  heroScreenMinHeight,
  imageForDevice,
  isVideoUrl,
  resolveDeviceValues,
  type HeroImage, say
} from "@shoppilot/shared";
import { Image as ImageIcon } from "lucide-react";
import { FocalControls } from "../../../../../hero-kit/FocalPicker";
import { ImagePicker } from "./ImagePicker";
import { ColorInput, DeviceField, Disclosure, Field, Group, Notice, Segmented, SelectInput, Slider, SwitchRow, TextInput, useEditor } from "./ui";

/** How much of the photo the current height would trim on the device being edited. */
function useCropHint() {
  const { config, device } = useEditor();
  const image = imageForDevice(config, device);
  const values = resolveDeviceValues(config, device);
  if (!image || !image.width || !image.height || config.background.fit !== "cover" || values.height.preset === "image") return null;

  const viewport = heroPreviewViewport[device];
  const { preset, custom } = values.height;
  const frameHeight =
    preset === "custom" ? custom : preset === "screen" ? Math.max(heroScreenMinHeight[device], viewport.height - 88) : heroPresetHeights[device][preset];
  const percent = coverCropPercent({ width: viewport.width, height: frameHeight }, image);
  return percent >= 25 ? percent : null;
}

export function BackgroundPanel({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const editor = useEditor();
  const { config, device, update, set } = editor;
  const cropPercent = useCropHint();
  const currentImage = imageForDevice(config, device);
  const images = config.background.images;
  const deviceName = { desktop: "desktop", tablet: "tablet", mobile: "mobile" }[device];

  const setImage = (slot: "desktop" | "tablet" | "mobile") => (image: HeroImage | null) =>
    update((draft) => {
      draft.background.images[slot] = image;
    });

  return (
    <Group title="Background Image" icon={ImageIcon} summary={images.desktop ? "Photo added" : "No photo yet"} defaultOpen>
      <ImagePicker label="Background photo" value={images.desktop} onChange={setImage("desktop")} onBusyChange={onBusyChange} recommendedWidth={1600} helper="Drop a photo here, or upload one. A wide photo around 1920px works best." />

      <Disclosure label="Different photos for tablet & mobile" defaultOpen={Boolean(images.tablet || images.mobile)}>
        <p className="text-[11px] leading-4 text-zinc-500">Tablets and phones use the main photo unless you add a better-cropped one here.</p>
        <ImagePicker label="Tablet photo" value={images.tablet} onChange={setImage("tablet")} onBusyChange={onBusyChange} optional fallbackName="main photo" recommendedWidth={1000} />
        <ImagePicker label="Mobile photo" value={images.mobile} onChange={setImage("mobile")} onBusyChange={onBusyChange} optional fallbackName="main photo" recommendedWidth={800} helper="A tall photo (for example 900 × 1200) fills a phone best." />
      </Disclosure>

      <Field label="Photo description" path="background.altText" help={config.background.altText ? "Read aloud by screen readers." : "Describe the photo for people using screen readers. Leave empty only if it is purely decorative."}>
        <TextInput value={config.background.altText} onChange={(value) => set("background.altText", value)} maxLength={200} placeholder="A model wearing a linen summer dress" />
      </Field>

      <DeviceField label={`Focus area${device === "desktop" ? "" : ` (${deviceName})`}`} valueKey="imageFocal" help="The part of the photo that should always stay in view when the hero is cropped.">
        {(value, setValue) => (
          <FocalControls image={currentImage} value={value} onChange={setValue} />
        )}
      </DeviceField>

      {cropPercent !== null ? (
        <Notice tone="warn">
          About {cropPercent}% of this photo is cropped on {deviceName}.{" "}
          <button type="button" className="font-semibold underline underline-offset-2" onClick={() => editor.setForDevice("height", { preset: "image", custom: resolveDeviceValues(config, device).height.custom })}>
            Match the photo's shape
          </button>{" "}
          to show all of it, or move the focus area to keep what matters in view.
        </Notice>
      ) : null}

      <DeviceField label="Zoom" valueKey="imageZoom" help="Zoom in around the focus area.">
        {(value, setValue) => <Slider label="Photo zoom" value={value} min={100} max={200} unit="%" onChange={setValue} />}
      </DeviceField>

      <Field label="How the photo fills the hero" path="background.fit">
        <Segmented
          label="Photo fit"
          value={config.background.fit}
          onChange={(value) => set("background.fit", value)}
          options={[
            { value: "cover", label: "Fill", title: "Fill the hero, cropping the edges if needed" },
            { value: "contain", label: "Fit inside", title: "Show the whole photo, with empty space if the shapes differ" },
            { value: "original", label: "Original size", title: "Show the photo at its own size" }
          ]}
        />
      </Field>

      <Field label="Photo look" path="background.filter" help={say("A colour treatment for the whole photo. Handy when your photos come from different shoots.")}>
        <SelectInput
          value={config.background.filter}
          options={heroPhotoFilters.map((value) => ({ value, label: heroPhotoFilterLabels[value] }))}
          onChange={(value) => set("background.filter", value)}
        />
      </Field>
      <SwitchRow label="Slow zoom on the photo" help="A gentle, continuous zoom that gives the picture life. Off for visitors who prefer reduced motion." checked={config.background.kenBurns} onChange={(value) => set("background.kenBurns", value)} />

      <Field label="Background video (optional)" path="background.video" help="A silent, looping video that plays behind your words. Use an .mp4 or .webm link (about 5–10 seconds, under 8 MB, no sound). Your photo shows first and stays for anyone who prefers reduced motion.">
        <TextInput
          value={config.background.video?.url ?? ""}
          onChange={(value) => set("background.video", value.trim() ? { url: value.trim(), mobile: config.background.video?.mobile ?? "photo" } : null)}
          placeholder="https://…/hero.mp4"
          maxLength={500}
        />
        {config.background.video && !isVideoUrl(config.background.video.url) ? <Notice tone="error">This doesn't look like a video link. It must start with https:// and end in .mp4 or .webm.</Notice> : null}
      </Field>
      {config.background.video ? (
        <SwitchRow
          label="Play the video on phones"
          help="Off keeps phones on the photo, which saves your visitors' mobile data and keeps the page fast."
          checked={config.background.video.mobile === "video"}
          onChange={(value) => set("background.video.mobile", value ? "video" : "photo")}
        />
      ) : null}

      <Field label={say("Background colour")} path="background.fallbackColor" help="Shown behind the photo while it loads, or if it can't load.">
        <ColorInput label={say("Background colour")} value={config.background.fallbackColor} onChange={(value) => set("background.fallbackColor", value)} />
      </Field>
    </Group>
  );
}
